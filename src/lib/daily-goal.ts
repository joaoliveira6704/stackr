/** Minutes a day the user can aim for, the session length from the GDD. */
export const DAILY_GOALS = [5, 10] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];
export const DEFAULT_DAILY_GOAL: DailyGoal = 5;

/** The study time of one day, from the length of what the user finished. */
export interface StudiedTime {
	day: string;
	minutes: number;
}

export function minutesOn(studied: StudiedTime | null, day: string): number {
	return studied?.day === day ? studied.minutes : 0;
}

export function withMinutes(
	studied: StudiedTime | null,
	minutes: number,
	day: string,
): StudiedTime {
	return { day, minutes: minutesOn(studied, day) + Math.max(minutes, 0) };
}

export function isDailyGoal(value: unknown): value is DailyGoal {
	return DAILY_GOALS.includes(value as DailyGoal);
}
