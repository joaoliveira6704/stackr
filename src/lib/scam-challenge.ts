import type { ScamCase } from "../content/types";

/** Clues to open before the answer can be confirmed. */
export const MIN_CLUES = 2;
/** The countdown in the message. It belongs to the sender, not to the game. */
export const PRESSURE_SECONDS = 60;

export interface ScamResult {
	firstTryRight: boolean;
	solved: boolean;
	/** The last day the user answered it, as YYYY-MM-DD. */
	answeredOn: string;
}

export type ScamResults = Record<string, ScamResult>;
export type ScamStatus = "open" | "tomorrow" | "solved";

/** A wrong answer comes back the next day, after some time to think. */
export function scamStatus(
	result: ScamResult | undefined,
	today: string,
): ScamStatus {
	if (!result) return "open";
	if (result.solved) return "solved";
	return result.answeredOn === today ? "tomorrow" : "open";
}

/** The challenge that pays XP today: the first one still open. */
export function dailyScam(
	cases: readonly ScamCase[],
	results: ScamResults,
	today: string,
): ScamCase | null {
	return (
		cases.find((item) => scamStatus(results[item.id], today) === "open") ?? null
	);
}

export function solvedScams(results: ScamResults): number {
	return Object.values(results).filter((result) => result.solved).length;
}
