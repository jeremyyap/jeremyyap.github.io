// Links between the daily games, with a tick on each one solved today. Their
// look is in DailySwitch.css. Showing them loads the other games ahead.

import { createElement as h, useEffect, useSyncExternalStore } from "react";
import { preloadGame } from "./preloadGame.mjs";
import { isSolvedToday, onSolvedTodayChange } from "./solvedToday.mjs";

const GAMES = [
  { id: "xword", name: "Xword", url: "https://xword.jeremyy.dev" },
  { id: "cryptic", name: "Cryptic", url: "https://cryptic.jeremyy.dev" },
];

function GameLink({ game: { id, name, url }, isCurrent }) {
  const isSolved = useSyncExternalStore(onSolvedTodayChange, () =>
    isSolvedToday(id),
  );
  return h(
    "a",
    { href: url, "aria-current": isCurrent ? "page" : undefined },
    name,
    isSolved &&
      h(
        "svg",
        { viewBox: "0 0 16 16", role: "img", "aria-label": "solved today" },
        h("path", { d: "M3 8.5 6.5 12 13 4.5" }),
      ),
  );
}

// current is the game that this site is.
export function DailySwitch({ current }) {
  useEffect(() => {
    for (const { id, url } of GAMES) {
      if (id !== current) {
        void preloadGame(`${url}/`);
      }
    }
  }, [current]);

  return h(
    "nav",
    { className: "daily-switch", "aria-label": "Daily games" },
    GAMES.map((game) =>
      h(GameLink, { key: game.id, game, isCurrent: game.id === current }),
    ),
  );
}
