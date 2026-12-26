// React hook for a feedback form: what the player has said, and saving it.

import { useState } from "react";
import {
  createFeedbackSender,
  keepFeedback,
  loadFeedback,
} from "./feedback.mjs";

// solve is how the solve went. Give the form a key of the date, as the hook
// only reads the date once. With isLive false (in development, where /api can
// be the live site) nothing is sent.
export function useFeedback(date, solve, isLive = true) {
  const [feedback, setFeedback] = useState(() => loadFeedback(date));
  const [status, setStatus] = useState("idle");
  const [send] = useState(() =>
    isLive
      ? createFeedbackSender(date, setStatus)
      : async () => setStatus("saved"),
  );

  const update = (change) => {
    const next = { ...feedback, ...change };
    setFeedback(next);
    keepFeedback(date, next);
    send({ ...next, ...solve });
  };

  return { feedback, status, update };
}
