import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import {
  clearSolvedToday,
  isSolvedToday,
  markSolvedToday,
  onSolvedTodayChange,
} from "../web/solvedToday.mjs";

let written;

// A document with just enough of a cookie jar: no expiry, and the last
// cookie written is kept as it was.
function visit(hostname, protocol = "https:") {
  const jar = new Map();
  globalThis.window = Object.assign(new EventTarget(), {
    location: { hostname, protocol },
  });
  globalThis.document = Object.defineProperty(new EventTarget(), "cookie", {
    get: () => [...jar].map(([name, value]) => `${name}=${value}`).join("; "),
    set: (text) => {
      written = text;
      const [name, value] = text.split("; ")[0].split("=");
      jar.set(name, value);
    },
  });
}

beforeEach(() => {
  written = undefined;
  // 7:59am on 2 January in Singapore, so still 1 January's puzzle.
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-01-01T23:59Z") });
  visit("xword.jeremyy.dev");
});
afterEach(() => {
  mock.timers.reset();
  delete globalThis.window;
  delete globalThis.document;
});

test("marks today's puzzle on jeremyy.dev until the next one", () => {
  markSolvedToday("xword", "2027-01-01");
  assert.equal(
    written,
    "solved.xword=2027-01-01; path=/; expires=Sat, 02 Jan 2027 00:00:00 GMT; samesite=lax; domain=jeremyy.dev; secure",
  );
  assert.equal(isSolvedToday("xword"), true);
  assert.equal(isSolvedToday("cryptic"), false);
});

test("doesn't count past puzzles", () => {
  markSolvedToday("xword", "2026-12-31");
  assert.equal(written, undefined);
});

test("starts again at 8am in Singapore", () => {
  markSolvedToday("xword", "2027-01-01");
  mock.timers.setTime(Date.parse("2027-01-02T00:00Z"));
  assert.equal(isSolvedToday("xword"), false);
});

test("keeps the cookie to the site itself in development", () => {
  visit("localhost", "http:");
  markSolvedToday("cryptic", "2027-01-01");
  assert.doesNotMatch(written, /domain|secure/);
  assert.equal(isSolvedToday("cryptic"), true);
});

test("clears the mark, and tells listeners until they stop", () => {
  let calls = 0;
  const stop = onSolvedTodayChange(() => calls++);
  markSolvedToday("cryptic", "2027-01-01");
  clearSolvedToday("cryptic");
  assert.equal(isSolvedToday("cryptic"), false);
  window.dispatchEvent(new Event("pageshow"));
  assert.equal(calls, 3);
  stop();
  markSolvedToday("cryptic", "2027-01-01");
  window.dispatchEvent(new Event("pageshow"));
  assert.equal(calls, 3);
});
