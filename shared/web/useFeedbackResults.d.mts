import type { FeedbackSummary } from "../lambda/feedback.mjs";

export type FeedbackResults = {
  byDate: Map<string, FeedbackSummary>;
  error: string;
  // null when there's nothing earlier.
  loadEarlier: (() => void) | null;
  remove: (date: string, id: string) => Promise<void>;
};

export function useFeedbackResults(
  api: {
    feedback(
      from: string,
      to: string,
    ): Promise<{ feedback: FeedbackSummary[] }>;
    removeFeedback(date: string, id: string): Promise<unknown>;
  },
  published: string[] | undefined,
): FeedbackResults;
