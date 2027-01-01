// Which of the daily games the player has solved today. The games are on
// separate sites, which can't see each other's progress, so each one leaves a
// cookie on jeremyy.dev that the others can read.

const COOKIE_DOMAIN = "jeremyy.dev";

// Each day's puzzles come out at 8am in Singapore, which is midnight UTC.
const today = () => new Date().toISOString().slice(0, 10);

const listeners = new Set();
const tellListeners = () => listeners.forEach((listener) => listener());

function setCookie(game, value, expires) {
  const { hostname, protocol } = window.location;
  const isLive = hostname.endsWith(`.${COOKIE_DOMAIN}`);
  document.cookie = [
    `solved.${game}=${value}`,
    "path=/",
    `expires=${expires.toUTCString()}`,
    "samesite=lax",
    isLive && `domain=${COOKIE_DOMAIN}`,
    protocol === "https:" && "secure",
  ]
    .filter(Boolean)
    .join("; ");
  tellListeners();
}

// Call when a puzzle is solved, or opened again once solved. date is the
// puzzle's, as yyyy-MM-dd: past ones don't count.
export function markSolvedToday(game, date) {
  if (date === today()) {
    const nextPuzzle = new Date(`${date}T00:00:00Z`);
    nextPuzzle.setUTCDate(nextPuzzle.getUTCDate() + 1);
    setCookie(game, date, nextPuzzle);
  }
}

// For a site that clears the player's progress when they log out.
export const clearSolvedToday = (game) => setCookie(game, "", new Date(0));

export const isSolvedToday = (game) =>
  document.cookie.split("; ").includes(`solved.${game}=${today()}`);

// Calls listener when the answer may have changed, such as on coming back from
// another game. Returns a function that stops it.
export function onSolvedTodayChange(listener) {
  listeners.add(listener);
  window.addEventListener("pageshow", listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("pageshow", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}
