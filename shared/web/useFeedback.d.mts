import type { Feedback, FeedbackStatus, Solve } from "./feedback.mjs";

export function useFeedback(
  date: string,
  solve: Solve,
  isLive?: boolean,
): {
  feedback: Feedback;
  status: FeedbackStatus;
  update: (change: Partial<Omit<Feedback, "id">>) => void;
};
