// The player's feedback on a puzzle, kept in the browser and sent to the
// site's /api/feedback (lambda/feedback.mjs). No login needed.

import { sha256Hex } from "./request.mjs";

export const MAX_COMMENT = 300;
// Difficulty goes from 1, the easiest, to this.
export const MAX_DIFFICULTY = 5;
// The most that editors can ask for at once.
export const MAX_DAYS = 31;
const RETRY_DELAYS_MS = [2_000, 8_000, 30_000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Before version 2, difficulty was one of three words.
const OLD_DIFFICULTIES = { easy: 1, right: 3, hard: 5 };
export const readDifficulty = (value) => OLD_DIFFICULTIES[value] ?? value;

const storageKey = (date) => `feedback:${date}`;

// The id is new for each puzzle, so a player's answers can't be linked.
const newFeedback = () => ({
  id: crypto.randomUUID(),
  difficulty: null,
  liked: null,
  comment: "",
});

export function loadFeedback(date) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(date)));
    if (saved?.id) {
      return {
        ...newFeedback(),
        ...saved,
        difficulty: readDifficulty(saved.difficulty ?? null),
      };
    }
  } catch {
    // Storage disabled: feedback can still be sent.
  }
  return newFeedback();
}

export function keepFeedback(date, feedback) {
  try {
    localStorage.setItem(storageKey(date), JSON.stringify(feedback));
  } catch {
    // As above.
  }
}

// One try: "saved", "refused" (trying again won't help) or "failed".
async function put(date, feedback) {
  const body = JSON.stringify(feedback);
  try {
    const response = await fetch(`/api/feedback/${date}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        // CloudFront signs requests to the function URL and needs the hash.
        "x-amz-content-sha256": await sha256Hex(body),
      },
      body,
      // Still sent if the player closes the page.
      keepalive: true,
    });
    if (response.ok) return "saved";
    return response.status < 500 ? "refused" : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Returns send(feedback) for one puzzle. It sends one request at a time, so
 * they arrive in order, and skips to the newest feedback. onStatus hears
 * "saving", then "saved" or "failed".
 */
export function createFeedbackSender(date, onStatus, delays = RETRY_DELAYS_MS) {
  let next = null;
  let isSending = false;

  return async function send(feedback) {
    next = feedback;
    onStatus("saving");
    if (isSending) return;
    isSending = true;
    let result = "saved";
    for (let tries = 0; next;) {
      const current = next;
      result = await put(date, current);
      if (next !== current) {
        tries = 0;
      } else if (result === "failed" && tries < delays.length) {
        await wait(delays[tries++]);
      } else {
        next = null;
      }
    }
    isSending = false;
    onStatus(result === "saved" ? "saved" : "failed");
  };
}
