import { dayBefore, daysBetween } from "./calendar";

/** Everyone starts with one saved day, so the first slip is forgiven. */
export const FIRST_SAVED_DAYS = 1;
export const MAX_SAVED_DAYS = 2;
/** Days in a row that earn another saved day. */
export const DAYS_FOR_SAVED_DAY = 7;

export interface StreakState {
	streak: number;
	lastActivity: string | null;
	savedDays: number;
}

export interface StreakCheck extends StreakState {
	/** Days covered by saved days in this check, zero when none was needed. */
	covered: number;
}

/**
 * Brings the streak up to date with the calendar. Days without activity are
 * covered by saved days when there are enough of them. When there are not,
 * the streak goes back to zero and the saved days are kept for the next one.
 */
export function checkStreak(state: StreakState, today: string): StreakCheck {
	const { streak, lastActivity, savedDays } = state;
	if (!lastActivity || streak === 0) return { ...state, streak: 0, covered: 0 };
	const missed = Math.max(daysBetween(lastActivity, today) - 1, 0);
	if (missed === 0) return { ...state, covered: 0 };
	if (missed > savedDays) return { ...state, streak: 0, covered: 0 };
	return {
		streak,
		// The covered days now count as looked after, so they are never paid twice.
		lastActivity: dayBefore(today),
		savedDays: savedDays - missed,
		covered: missed,
	};
}

/** Every seventh day in a row earns a saved day, up to the most allowed. */
export function savedDaysAfter(streak: number, savedDays: number): number {
	const earnsOne = streak > 0 && streak % DAYS_FOR_SAVED_DAY === 0;
	return Math.min(savedDays + (earnsOne ? 1 : 0), MAX_SAVED_DAYS);
}
