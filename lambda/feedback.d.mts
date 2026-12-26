export type Difficulty = "easy" | "right" | "hard";

export type Answer = {
  difficulty: Difficulty | null;
  liked: boolean | null;
  comment: string;
  // How many, or only whether there were any.
  hints: number | boolean | null;
  seconds: number | null;
  updatedAt: string;
};

export type FeedbackStore = {
  // Replaces an answer. False if there isn't one.
  replace(date: string, id: string, answer: Answer): Promise<boolean>;
  create(date: string, id: string, answer: Answer): Promise<void>;
  // Counts a new answer from a network. False once it has had max that day.
  countNew(
    day: string,
    network: string,
    max: number,
    expiresMs: number,
  ): Promise<boolean>;
  list(date: string): Promise<(Answer & { id: string })[]>;
  remove(date: string, id: string): Promise<void>;
};

export type FeedbackSummary = {
  date: string;
  count: number;
  difficulty: Record<Difficulty, number>;
  liked: { yes: number; no: number };
  hints: number | null;
  seconds: number | null;
  comments: (Answer & { id: string })[];
};

type Reply = { status: number; body: unknown };
type LambdaReply = {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
};

export const DIFFICULTIES: Difficulty[];
export const MAX_COMMENT: number;
export function networkOf(address: string): string;
export function createFeedbackHandler(deps: {
  store: FeedbackStore;
  limitKey: string;
  maxNew?: number;
  now?: () => Date;
}): (event: unknown) => Promise<LambdaReply>;
export function summarise(
  date: string,
  rows: (Answer & { id: string })[],
): FeedbackSummary;
export function createFeedbackEditor(
  store: FeedbackStore,
): (request: {
  method: string;
  path: string;
  query?: Record<string, string | undefined>;
}) => Promise<Reply>;
