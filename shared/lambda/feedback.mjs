// Players' feedback on a puzzle: how hard it was, whether they liked it and
// an optional comment. Players send it without logging in, and only a site's
// editors can read it.
//
//   PUT /api/feedback/DATE  <- { id, difficulty?, liked?, comment?, hints?, seconds? }
//
// The id is a random UUID made in the player's browser for this one puzzle.
// Sending it again replaces the first answer, so players can change their
// minds, and answers to different puzzles can't be linked.
//
// This module has no AWS dependencies, so it can be tested with fakes; see
// feedbackStore.mjs for the real storage.

import { createHmac } from "node:crypto";
import {
  MAX_COMMENT,
  MAX_DAYS,
  MAX_DIFFICULTY,
  readDifficulty,
} from "../web/feedback.mjs";

const MAX_BODY_BYTES = 2 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;
const FEEDBACK_PATH = /^\/api\/feedback\/(\d{4}-\d{2}-\d{2})$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const isoDay = (date) => date.toISOString().slice(0, 10);

const isRealDate = (text) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text ?? "")) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !isNaN(date) && isoDay(date) === text;
};

const isWhole = (value, max) =>
  Number.isInteger(value) && value >= 0 && value <= max;

const isDifficulty = (value) => value !== 0 && isWhole(value, MAX_DIFFICULTY);

// The request's answer without its id, or null if anything in it is wrong.
function readAnswer(body) {
  const { liked = null, comment = "", hints = null, seconds = null } = body;
  const difficulty = readDifficulty(body.difficulty ?? null);
  const isValid =
    (difficulty === null || isDifficulty(difficulty)) &&
    (liked === null || typeof liked === "boolean") &&
    typeof comment === "string" &&
    comment.length <= MAX_COMMENT &&
    // How many hints, or only whether there were any.
    (hints === null || typeof hints === "boolean" || isWhole(hints, 99)) &&
    (seconds === null || isWhole(seconds, 1e7));
  return isValid
    ? { difficulty, liked, comment: comment.trim(), hints, seconds }
    : null;
}

const isEmpty = ({ difficulty, liked, comment }) =>
  difficulty === null && liked === null && comment === "";

function readJson(event) {
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body ?? "", "base64").toString("utf8")
    : (event.body ?? "");
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return null;
  try {
    const body = JSON.parse(raw);
    return typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

// One household can have a whole /64 of IPv6 addresses, so those count as one.
export function networkOf(address) {
  if (!address.includes(":")) return address;
  const [start, end] = address.split("::");
  const groups = start.split(":").filter(Boolean);
  if (end !== undefined) {
    const after = end.split(":").filter(Boolean).length;
    while (groups.length + after < 8) groups.push("0");
  }
  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, "").toLowerCase())
    .join(":");
}

const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

/**
 * The public endpoint.
 *
 * It needs the visitor's address in X-Viewer-Address, set by a CloudFront
 * function so that visitors can't choose it. The address isn't stored: only a
 * keyed hash that changes every day, to count each network's new answers.
 *
 * @param {object} deps
 * @param {import("./feedback.d.mts").FeedbackStore} deps.store
 * @param {string} deps.limitKey  secret for the hash
 * @param {number} [deps.maxNew]  new answers a day from one network, which
 *   can be a whole office or mobile operator
 * @param {() => Date} [deps.now]
 */
export function createFeedbackHandler({
  store,
  limitKey,
  maxNew = 100,
  now = () => new Date(),
}) {
  if (!limitKey) throw new Error("createFeedbackHandler needs a limitKey");

  const isWithinLimit = (event, time) => {
    const address = event.headers?.["x-viewer-address"] ?? "unknown";
    const day = isoDay(time);
    const network = createHmac("sha256", limitKey)
      .update(`${day} ${networkOf(address)}`)
      .digest("hex");
    return store.countNew(day, network, maxNew, +time + 2 * DAY_MS);
  };

  return async function handler(event) {
    const [, date] = FEEDBACK_PATH.exec(event.rawPath ?? "") ?? [];
    if (!date) return json(404, { error: "Not found." });
    if (event.requestContext?.http?.method !== "PUT") {
      return json(405, { error: "Method not allowed." });
    }
    const time = now();
    // Puzzles come out at 8am in Singapore, which is midnight UTC.
    if (!isRealDate(date) || date > isoDay(time)) {
      return json(404, { error: "There's no puzzle for that date yet." });
    }
    const body = readJson(event);
    const answer = body && readAnswer(body);
    if (!answer || typeof body.id !== "string" || !UUID.test(body.id)) {
      return json(400, { error: "That feedback can't be read." });
    }

    const saved = { ...answer, updatedAt: time.toISOString() };
    try {
      if (!(await store.replace(date, body.id, saved))) {
        if (isEmpty(answer)) {
          return json(400, { error: "There's no feedback to save." });
        }
        if (!(await isWithinLimit(event, time))) {
          return json(429, { error: "Too much feedback today." });
        }
        await store.create(date, body.id, saved);
      }
      return json(200, { ok: true });
    } catch (err) {
      console.error("feedback error:", err.name, err.message);
      const isBusy = /Throttl|ThroughputExceeded/.test(err.name);
      return isBusy
        ? json(503, { error: "Busy. Try again." })
        : json(500, { error: "Something went wrong. Try again." });
    }
  };
}

const mean = (numbers) =>
  numbers.length === 0
    ? null
    : numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

const median = (numbers) => {
  const sorted = numbers.toSorted((a, b) => a - b);
  const middle = sorted.length / 2;
  return sorted.length === 0
    ? null
    : Math.round(
        (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2,
      );
};

// The totals and comments for one puzzle.
export function summarise(date, rows) {
  const answers = rows.filter((row) => !isEmpty(row));
  const count = (test) => answers.filter(test).length;
  const known = (key) => answers.map((a) => a[key]).filter((v) => v !== null);
  return {
    date,
    count: answers.length,
    difficulty: {
      average: mean(known("difficulty")),
      // How many chose 1, 2 and so on.
      counts: Array.from({ length: MAX_DIFFICULTY }, (_, i) =>
        count((a) => a.difficulty === i + 1),
      ),
    },
    liked: {
      yes: count((a) => a.liked === true),
      no: count((a) => a.liked === false),
    },
    // The average, or the share of players who had any if that's all we know.
    hints: mean(known("hints").map(Number)),
    // The median, as some players leave the page open.
    seconds: median(known("seconds")),
    comments: answers
      .filter((a) => a.comment !== "")
      .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  };
}

/**
 * The editors' side, for a site's own API to call once it has checked that
 * the account is an editor. path is what follows ".../feedback":
 *
 *   GET    ?from=DATE&to=DATE  -> { feedback: [summary] }, up to 31 days
 *   DELETE /DATE/ID            -> { ok: true }
 *
 * Dates with no feedback are left out.
 */
export const createFeedbackEditor = (store) =>
  async function feedbackEditor({ method, path, query = {} }) {
    if (path === "" && method === "GET") {
      const { from, to } = query;
      const days =
        isRealDate(from) && isRealDate(to)
          ? (new Date(to) - new Date(from)) / DAY_MS + 1
          : 0;
      if (days < 1 || days > MAX_DAYS) {
        return {
          status: 400,
          body: { error: `Expected from and to, up to ${MAX_DAYS} days.` },
        };
      }
      const dates = Array.from({ length: days }, (_, i) =>
        isoDay(new Date(+new Date(from) + i * DAY_MS)),
      );
      const feedback = await Promise.all(
        dates.map(async (date) => summarise(date, await store.list(date))),
      );
      return {
        status: 200,
        body: { feedback: feedback.filter(({ count }) => count > 0) },
      };
    }

    const [, date, id] = /^\/([^/]+)\/([^/]+)$/.exec(path) ?? [];
    if (!isRealDate(date) || !UUID.test(id)) {
      return { status: 404, body: { error: "Not found." } };
    }
    if (method !== "DELETE") {
      return { status: 405, body: { error: "Method not allowed." } };
    }
    await store.remove(date, id);
    return { status: 200, body: { ok: true } };
  };
