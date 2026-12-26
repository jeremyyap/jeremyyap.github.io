import type { Difficulty } from "../lambda/feedback.mjs";

export type Feedback = {
  id: string;
  difficulty: Difficulty | null;
  liked: boolean | null;
  comment: string;
};
// How the solve went, sent along with the feedback.
export type Solve = { hints?: number | boolean; seconds?: number | null };
export type FeedbackStatus = "idle" | "saving" | "saved" | "failed";

export const MAX_COMMENT: number;
export const MAX_DAYS: number;
export function loadFeedback(date: string): Feedback;
export function keepFeedback(date: string, feedback: Feedback): void;
export function createFeedbackSender(
  date: string,
  onStatus: (status: FeedbackStatus) => void,
  delays?: number[],
): (feedback: Feedback & Solve) => Promise<void>;
