import { AppError } from "./errors";
import { roundCents } from "./money";
import { parseRecordIcon, type RecordIcon } from "./portfolio";
import { isRecord, numberOr } from "./user-data";

export const MAX_GOALS = 6;
/** Beyond this the date says more about the plan than about the calendar. */
const MAX_MONTHS_AHEAD = 600;

/** Something the user is saving for, such as a driving licence. */
export interface SavingsGoal {
	id: string;
	name: string;
	/** The user's own picture, null for the default one. */
	icon: RecordIcon | null;
	/** What it costs, in euros. */
	target: number;
	/** What is already put aside, in euros. */
	saved: number;
	/** What the user plans to add each month, zero when they have not said. */
	monthly: number;
}
export type NewGoal = Omit<SavingsGoal, "id">;

/** Checks a goal before it is added or changed, and tidies its values. */
export function checkedGoal(goal: NewGoal): NewGoal {
	const name = goal.name.trim();
	if (!name) throw new AppError("goalNameMissing");
	const target = roundCents(goal.target);
	if (!Number.isFinite(target) || target <= 0) {
		throw new AppError("invalidGoalTarget");
	}
	for (const amount of [goal.saved, goal.monthly]) {
		if (!Number.isFinite(amount) || amount < 0) {
			throw new AppError("invalidGoalAmount");
		}
	}
	return {
		name,
		icon: goal.icon,
		target,
		saved: roundCents(goal.saved),
		monthly: roundCents(goal.monthly),
	};
}

export function withGoalDeposit(
	goal: SavingsGoal,
	amount: number,
): SavingsGoal {
	const deposit = roundCents(amount);
	if (!Number.isFinite(deposit) || deposit <= 0) {
		throw new AppError("invalidDeposit");
	}
	return { ...goal, saved: roundCents(goal.saved + deposit) };
}

export interface GoalProgress {
	/** Euros still to save, zero once the goal is reached. */
	remaining: number;
	/** Whole percent, rounded down so 99.9% never reads as done. */
	percent: number;
	reached: boolean;
	/** Months left at the planned pace, null without one. */
	months: number | null;
}

export function goalProgress(goal: SavingsGoal): GoalProgress {
	const remaining = Math.max(roundCents(goal.target - goal.saved), 0);
	const reached = remaining === 0;
	const months =
		reached || goal.monthly <= 0 ? null : Math.ceil(remaining / goal.monthly);
	return {
		remaining,
		percent: reached ? 100 : Math.floor((goal.saved / goal.target) * 100),
		reached,
		months: months !== null && months <= MAX_MONTHS_AHEAD ? months : null,
	};
}

/** The first day of the month a number of months from now. */
export function monthFromNow(months: number, now: Date): Date {
	return new Date(now.getFullYear(), now.getMonth() + months, 1);
}

function parseGoal(value: unknown): SavingsGoal | null {
	if (!isRecord(value)) return null;
	const { id, name, icon } = value;
	const target = numberOr(value.target, 0);
	if (typeof id !== "string" || typeof name !== "string" || target <= 0) {
		return null;
	}
	return {
		id,
		name,
		icon: parseRecordIcon(icon),
		target,
		saved: Math.max(numberOr(value.saved, 0), 0),
		monthly: Math.max(numberOr(value.monthly, 0), 0),
	};
}

/** Reads saved goals, dropping broken entries. */
export function parseGoals(value: unknown): SavingsGoal[] {
	if (!Array.isArray(value)) return [];
	return value.flatMap((entry) => parseGoal(entry) ?? []).slice(0, MAX_GOALS);
}
