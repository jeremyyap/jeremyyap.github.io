import assert from "node:assert/strict";
import { test } from "node:test";
import { preloadGame } from "../web/preloadGame.mjs";

test("asks once for a page, and for the scripts and fonts in it", async () => {
  const rules = [];
  const fetched = [];
  globalThis.document = {
    createElement: () => ({}),
    head: { append: (script) => rules.push(JSON.parse(script.textContent)) },
  };
  globalThis.fetch = async (url) => {
    fetched.push(url);
    return {
      text: async () =>
        '<link href="/favicon.svg"><link href="/assets/a.woff2"><script src="/assets/b.js">',
    };
  };

  await preloadGame("https://game.test/");
  await preloadGame("https://game.test/");

  assert.deepEqual(rules, [
    { prerender: [{ source: "list", urls: ["https://game.test/"] }] },
  ]);
  assert.deepEqual(fetched, [
    "https://game.test/",
    "https://game.test/assets/a.woff2",
    "https://game.test/assets/b.js",
  ]);
});

test("a game that can't be reached is no problem", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await preloadGame("https://offline.test/");
});
