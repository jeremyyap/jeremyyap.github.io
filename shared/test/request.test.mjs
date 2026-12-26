import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { ApiError, createRequest, sha256Hex } from "../web/request.mjs";

afterEach(() => mock.restoreAll());

const answer = (status, body) =>
  mock.method(globalThis, "fetch", async () => new Response(body, { status }));

test("sends the token and the hash of the body", async () => {
  const fetch = answer(200, '{"ok":true}');
  const request = createRequest("/api/editor", async () => "t");
  assert.deepEqual(await request("PUT", "/clues/1", { a: 1 }), { ok: true });
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, "/api/editor/clues/1");
  assert.equal(options.body, '{"a":1}');
  assert.equal(options.headers["X-Auth-Token"], "t");
  assert.equal(
    options.headers["x-amz-content-sha256"],
    await sha256Hex('{"a":1}'),
  );
});

test("hashes as SHA-256 in hex", async () => {
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

test("without a token, nothing is sent", async () => {
  const fetch = answer(200, "{}");
  const request = createRequest("/api", async () => undefined);
  await assert.rejects(request("GET", "/me"), { status: 401 });
  assert.equal(fetch.mock.callCount(), 0);
});

test("errors carry the API's message, or a plain one", async () => {
  const request = createRequest("/api", async () => "t");
  answer(422, '{"error":"Not ready.","errors":["No clue"]}');
  await assert.rejects(request("GET", "/x"), (e) => {
    assert.ok(e instanceof ApiError);
    assert.deepEqual([e.status, e.message, e.errors], [
      422,
      "Not ready.",
      ["No clue"],
    ]);
    return true;
  });
  mock.restoreAll();
  answer(502, "<html>");
  await assert.rejects(request("GET", "/x"), {
    message: "The request failed (502).",
  });
});
