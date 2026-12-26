// React hook for editors: players' feedback on the published puzzles, a month
// at a time from the newest.

import { useCallback, useEffect, useState } from "react";
import { MAX_DAYS } from "./feedback.mjs";

function daysFrom(date, days) {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

// api must keep its identity between renders. published is the puzzles'
// dates in order, or undefined until they've loaded.
export function useFeedbackResults(api, published) {
  const [byDate, setByDate] = useState(() => new Map());
  const [error, setError] = useState("");
  // The first date asked for so far.
  const [from, setFrom] = useState(null);
  const first = published?.[0];
  const last = published?.at(-1);

  const load = useCallback(
    async (from, to) => {
      try {
        const { feedback } = await api.feedback(from, to);
        setByDate((old) => {
          const next = new Map(
            [...old].filter(([date]) => date < from || date > to),
          );
          for (const summary of feedback) next.set(summary.date, summary);
          return next;
        });
        setFrom((old) => (old && old < from ? old : from));
        setError("");
      } catch {
        setError("Players' feedback can't be loaded.");
      }
    },
    [api],
  );

  useEffect(() => {
    if (last) load(daysFrom(last, 1 - MAX_DAYS), last);
  }, [last, load]);

  return {
    byDate,
    error,
    loadEarlier:
      from && first < from
        ? () => load(daysFrom(from, -MAX_DAYS), daysFrom(from, -1))
        : null,
    remove: async (date, id) => {
      try {
        await api.removeFeedback(date, id);
      } catch {
        setError("That feedback couldn't be removed. Try again.");
        return;
      }
      await load(date, date);
    },
  };
}
