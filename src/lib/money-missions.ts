import { type Budget, checkRule, type MonthlyPlan } from "./budget";
import type { Portfolio } from "./portfolio";

/** Everything a mission can look at. */
export interface MissionFacts {
	budget: Budget;
	plan: MonthlyPlan;
	portfolio: Portfolio;
}

interface Mission {
	/** Also the translation key under "missions.items". */
	id: string;
	/** The lesson whose idea the mission puts to work. */
	lessonId: string;
	isReady: (facts: MissionFacts) => boolean;
}

/** How many expenses make the budget say something about the month. */
export const EXPENSES_FOR_MISSION = 3;

// Every mission is a real step with the user's own money, in the order the
// lessons teach the ideas.
export const MISSIONS = [
	{
		id: "income",
		lessonId: "foundation-budget-1",
		isReady: ({ budget }) => budget.salary > 0,
	},
	{
		id: "expenses",
		lessonId: "foundation-budget-1",
		isReady: ({ budget }) => budget.categories.length >= EXPENSES_FOR_MISSION,
	},
	{
		id: "rule",
		lessonId: "foundation-budget-2",
		isReady: ({ plan }) =>
			checkRule(plan)?.every((check) => check.onTrack) ?? false,
	},
	{
		id: "fund",
		lessonId: "foundation-budget-3",
		isReady: ({ portfolio }) => portfolio.savings.length > 0,
	},
	{
		id: "goal",
		lessonId: "foundation-goals-1",
		isReady: ({ budget }) => budget.goals.length > 0,
	},
	{
		id: "firstDeposit",
		lessonId: "foundation-goals-3",
		isReady: ({ budget }) => budget.goals.some((goal) => goal.saved > 0),
	},
] as const satisfies readonly Mission[];

export type MissionId = (typeof MISSIONS)[number]["id"];
/** "ready" means done but not collected yet. */
export type MissionStatus = "todo" | "ready" | "done";

export interface MissionRow {
	id: MissionId;
	status: MissionStatus;
}

export function missionRows(
	facts: MissionFacts,
	completed: readonly string[],
): MissionRow[] {
	return MISSIONS.map((mission) => {
		if (completed.includes(mission.id))
			return { id: mission.id, status: "done" };
		return {
			id: mission.id,
			status: mission.isReady(facts) ? "ready" : "todo",
		};
	});
}

/** The mission to suggest after passing a lesson, null when none is left. */
export function missionForLesson(
	lessonId: string,
	completed: readonly string[],
): MissionId | null {
	const mission = MISSIONS.find(
		(item) => item.lessonId === lessonId && !completed.includes(item.id),
	);
	return mission?.id ?? null;
}
