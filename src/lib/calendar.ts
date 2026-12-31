import { dateFromKey, dateKey } from "./budget";

/** Today as YYYY-MM-DD on the user's own clock. */
export function todayKey(): string {
	return dateKey(new Date());
}

function moveDays(key: string, days: number): string {
	const date = dateFromKey(key);
	date.setDate(date.getDate() + days);
	return dateKey(date);
}

export function dayBefore(key: string): string {
	return moveDays(key, -1);
}

/** The Monday of the week a day belongs to, which names that week. */
export function weekStartOf(key: string): string {
	const daysSinceMonday = (dateFromKey(key).getDay() + 6) % 7;
	return moveDays(key, -daysSinceMonday);
}
