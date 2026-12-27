import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import {
  createFeedbackEditor,
  createFeedbackHandler,
  networkOf,
} from "../lambda/feedback.mjs";
import { createFeedbackStore } from "../lambda/feedbackStore.mjs";
import { createFeedbackSender } from "../web/feedback.mjs";
import { sha256Hex } from "../web/request.mjs";

afterEach(() => mock.restoreAll());

const ID = "0b5c1a52-7f0e-4c55-9a53-5f7a4a0f1c11";
const otherId = (n) => ID.slice(0, -2) + String(n).padStart(2, "0");

function fakeStore() {
  const answers = new Map();
  const counts = new Map();
  const key = (date, id) => `${date} ${id}`;
  return {
    answers,
    counts,
    async replace(date, id, answer) {
      if (!answers.has(key(date, id))) return false;
      answers.set(key(date, id), { id, ...answer });
      return true;
    },
    async create(date, id, answer) {
      answers.set(key(date, id), { id, ...answer });
    },
    async countNew(day, network, max) {
      const count = counts.get(`${day} ${network}`) ?? 0;
      if (count >= max) return false;
      counts.set(`${day} ${network}`, count + 1);
      return true;
    },
    list: async (date) =>
      [...answers].filter(([k]) => k.startsWith(date)).map(([, a]) => a),
    remove: async (date, id) => void answers.delete(key(date, id)),
  };
}

const NOW = new Date("2026-12-26T03:00:00Z");
const setUp = (options) => {
  const store = fakeStore();
  const handler = createFeedbackHandler({
    store,
    limitKey: "k",
    now: () => NOW,
    ...options,
  });
  const put = async (body, date = "2026-12-26", address = "1.2.3.4") =>
    (
      await handler({
        rawPath: `/api/feedback/${date}`,
        requestContext: { http: { method: "PUT" } },
        headers: { "x-viewer-address": address },
        body: typeof body === "string" ? body : JSON.stringify(body),
      })
    ).statusCode;
  return { store, handler, put };
};

test("saves an answer, then changes it", async () => {
  const { store, put } = setUp();
  assert.equal(await put({ id: ID, difficulty: 5, hints: 2 }), 200);
  assert.equal(await put({ id: ID, liked: true, comment: " Shiok " }), 200);
  assert.deepEqual(
    [...store.answers.values()],
    [
      {
        id: ID,
        difficulty: null,
        liked: true,
        comment: "Shiok",
        hints: null,
        seconds: null,
        updatedAt: NOW.toISOString(),
      },
    ],
  );
  assert.deepEqual([...store.counts.values()], [1]);
});

test("refuses bad answers", async () => {
  const { store, put } = setUp();
  for (const body of [
    "{",
    "null",
    { difficulty: 5 },
    { id: "me", difficulty: 5 },
    { id: ID },
    { id: ID, comment: "  " },
    { id: ID, difficulty: "impossible" },
    { id: ID, difficulty: 0 },
    { id: ID, difficulty: 6 },
    { id: ID, difficulty: 2.5 },
    { id: ID, difficulty: "3" },
    { id: ID, liked: "yes" },
    { id: ID, comment: "x".repeat(301) },
    { id: ID, liked: true, hints: -1 },
    { id: ID, liked: true, seconds: 1.5 },
    { id: ID, liked: true, padding: "x".repeat(3000) },
  ]) {
    assert.equal(await put(body), 400, JSON.stringify(body));
  }
  assert.equal(store.answers.size, 0);
});

test("only takes feedback on dates that are out", async () => {
  const { put } = setUp();
  const answer = { id: ID, liked: true };
  assert.equal(await put(answer, "2026-12-27"), 404);
  assert.equal(await put(answer, "2026-02-30"), 404);
  assert.equal(await put(answer, "latest"), 404);
  assert.equal(await put(answer, "2026-12-01"), 200);
});

test("only answers PUT, so nobody can read feedback here", async () => {
  const { handler } = setUp();
  const { statusCode } = await handler({
    rawPath: "/api/feedback/2026-12-26",
    requestContext: { http: { method: "GET" } },
  });
  assert.equal(statusCode, 405);
});

test("limits new answers from one network, but not changes", async () => {
  const { store, put } = setUp({ maxNew: 2 });
  assert.equal(await put({ id: otherId(1), liked: true }), 200);
  assert.equal(await put({ id: otherId(2), liked: true }), 200);
  assert.equal(await put({ id: otherId(3), liked: true }), 429);
  assert.equal(await put({ id: otherId(1), liked: false }), 200);
  assert.equal(
    await put({ id: otherId(3), liked: true }, "2026-12-26", "5.6.7.8"),
    200,
  );
  assert.ok(![...store.counts.keys()].join().includes("1.2.3.4"));
});

test("says when the table is busy", async () => {
  mock.method(console, "error", () => {});
  const { store, put } = setUp();
  store.replace = async () => {
    throw Object.assign(new Error("slow down"), {
      name: "ThrottlingException",
    });
  };
  assert.equal(await put({ id: ID, liked: true }), 503);
});

test("an IPv6 network is its first four groups", () => {
  assert.equal(networkOf("1.2.3.4"), "1.2.3.4");
  assert.equal(networkOf("2001:DB8:0:1:aa:bb:cc:dd"), "2001:db8:0:1");
  assert.equal(networkOf("2001:0db8::1"), "2001:db8:0:0");
  assert.equal(networkOf("::1"), "0:0:0:0");
});

test("editors get totals and comments, and can remove an answer", async () => {
  const { store, put } = setUp();
  await put({ id: otherId(1), difficulty: 4, hints: 3, seconds: 100 });
  await put({
    id: otherId(2),
    difficulty: 5,
    liked: true,
    hints: 0,
    seconds: 300,
  });
  await put({ id: otherId(3), liked: false, comment: "Eh?", seconds: 900 });
  // Taken back: it no longer counts.
  await put({ id: otherId(4), liked: true });
  await put({ id: otherId(4) });
  const editor = createFeedbackEditor(store);
  const query = { from: "2026-12-01", to: "2026-12-31" };

  const { status, body } = await editor({ method: "GET", path: "", query });
  assert.equal(status, 200);
  const [{ comments, ...totals }, ...others] = body.feedback;
  assert.deepEqual(others, []);
  assert.deepEqual(totals, {
    date: "2026-12-26",
    count: 3,
    difficulty: { average: 4.5, counts: [0, 0, 0, 1, 1] },
    liked: { yes: 1, no: 1 },
    hints: 1.5,
    seconds: 300,
  });
  assert.deepEqual(
    comments.map(({ id, comment }) => [id, comment]),
    [[otherId(3), "Eh?"]],
  );

  const path = `/2026-12-26/${otherId(3)}`;
  assert.equal((await editor({ method: "DELETE", path })).status, 200);
  assert.equal(store.answers.size, 3);
});

test("editors can't ask for more than 31 days, or bad paths", async () => {
  const editor = createFeedbackEditor(fakeStore());
  for (const query of [
    {},
    { from: "2026-12-01", to: "2027-01-01" },
    { from: "2026-12-02", to: "2026-12-01" },
    { from: "x", to: "2026-12-01" },
  ]) {
    const { status } = await editor({ method: "GET", path: "", query });
    assert.equal(status, 400);
  }
  const path = "/2026-12-26/limit";
  assert.equal((await editor({ method: "DELETE", path })).status, 404);
});

test("the DynamoDB store keeps an answer as it was", async () => {
  const sent = [];
  const db = {
    async send(command) {
      sent.push(command.input);
      return { Items: sent.filter((s) => s.Item).map((s) => s.Item) };
    },
  };
  const store = createFeedbackStore(db, "t");
  const answers = [
    { difficulty: 2, liked: false, comment: "Hi", hints: 0, seconds: 61 },
    { difficulty: null, liked: null, comment: "", hints: true, seconds: null },
  ].map((answer) => ({ ...answer, updatedAt: NOW.toISOString() }));
  await store.create("2026-12-26", "a", answers[0]);
  await store.create("2026-12-26", "b", answers[1]);
  assert.deepEqual(await store.list("2026-12-26"), [
    { id: "a", ...answers[0] },
    { id: "b", ...answers[1] },
  ]);
});

test("answers in the old words still count", async () => {
  const { store, put } = setUp();
  await put({ id: ID, difficulty: "easy" });
  assert.equal([...store.answers.values()][0].difficulty, 1);

  const db = {
    send: async () => ({
      Items: ["easy", "right", "hard"].map((word) => ({
        id: { S: word },
        difficulty: { S: word },
        updatedAt: { S: NOW.toISOString() },
      })),
    }),
  };
  const rows = await createFeedbackStore(db, "t").list("2026-12-26");
  assert.deepEqual(
    rows.map((row) => row.difficulty),
    [1, 3, 5],
  );
});

test("the DynamoDB store tells a failed condition from an error", async () => {
  let name = "ConditionalCheckFailedException";
  const db = {
    async send() {
      throw Object.assign(new Error(), { name });
    },
  };
  const store = createFeedbackStore(db, "t");
  assert.equal(await store.countNew("2026-12-26", "n", 1, 0), false);
  name = "ThrottlingException";
  await assert.rejects(store.countNew("2026-12-26", "n", 1, 0), { name });
});

const replies = (...statuses) =>
  mock.method(
    globalThis,
    "fetch",
    async () => new Response("{}", { status: statuses.shift() }),
  );

test("the browser retries when the site is busy, but not when refused", async () => {
  const heard = [];
  const send = createFeedbackSender("2026-12-26", (s) => heard.push(s), [0, 0]);
  let fetch = replies(503, 200);
  await send({ id: ID, liked: true });
  assert.equal(fetch.mock.callCount(), 2);
  const [url, options] = fetch.mock.calls[1].arguments;
  assert.equal(url, "/api/feedback/2026-12-26");
  assert.equal(
    options.headers["x-amz-content-sha256"],
    await sha256Hex(options.body),
  );
  mock.restoreAll();

  fetch = replies(429, 200);
  await send({ id: ID, liked: true });
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(heard, ["saving", "saved", "saving", "failed"]);
});

test("quick changes go one at a time, ending with the last", async () => {
  const bodies = [];
  let active = 0;
  mock.method(globalThis, "fetch", async (_, { body }) => {
    assert.equal(++active, 1);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
    bodies.push(JSON.parse(body).comment);
    return new Response("{}");
  });
  const heard = [];
  const send = createFeedbackSender("2026-12-26", (s) => heard.push(s));
  const first = send({ comment: "a" });
  await new Promise((resolve) => setTimeout(resolve, 2));
  send({ comment: "b" });
  send({ comment: "c" });
  await first;
  assert.deepEqual(bodies, ["a", "c"]);
  assert.equal(heard.at(-1), "saved");
});
