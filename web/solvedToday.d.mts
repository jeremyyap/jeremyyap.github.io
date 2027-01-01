export type DailyGame = "xword" | "cryptic";
export function markSolvedToday(game: DailyGame, date: string): void;
export function clearSolvedToday(game: DailyGame): void;
export function isSolvedToday(game: DailyGame): boolean;
export function onSolvedTodayChange(listener: () => void): () => void;
