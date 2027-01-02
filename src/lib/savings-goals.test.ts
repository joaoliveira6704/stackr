import { describe, expect, it } from "vitest";
import {
	checkedGoal,
	goalProgress,
	MAX_GOALS,
	monthFromNow,
	parseGoals,
	type SavingsGoal,
	withGoalDeposit,
} from "./savings-goals";

function goal(changes: Partial<SavingsGoal> = {}): SavingsGoal {
	return {
		id: "g1",
		name: "Driving licence",
		icon: null,
		target: 800,
		saved: 200,
		monthly: 50,
		...changes,
	};
}

describe("checkedGoal", () => {
	it("trims the name and rounds the amounts to cents", () => {
		expect(
			checkedGoal(goal({ name: "  Trip ", target: 99.999, saved: 0.105 })),
		).toMatchObject({ name: "Trip", target: 100, saved: 0.11 });
	});

	it.each([
		["goalNameMissing", { name: "   " }],
		["invalidGoalTarget", { target: 0 }],
		["invalidGoalTarget", { target: -10 }],
		["invalidGoalTarget", { target: Number.NaN }],
		["invalidGoalTarget", { target: 0.001 }],
		["invalidGoalAmount", { saved: -1 }],
		["invalidGoalAmount", { monthly: -1 }],
		["invalidGoalAmount", { saved: Number.NaN }],
	])("refuses with %s for %o", (code, changes) => {
		expect(() => checkedGoal(goal(changes))).toThrow(
			expect.objectContaining({ code }),
		);
	});
});

describe("withGoalDeposit", () => {
	it("adds cents without losing any", () => {
		expect(withGoalDeposit(goal({ saved: 0.1 }), 0.2).saved).toBe(0.3);
	});

	it("handles large amounts", () => {
		expect(withGoalDeposit(goal({ saved: 999_999.99 }), 0.01).saved).toBe(
			1_000_000,
		);
	});

	it.each([0, -5, Number.NaN, 0.001])("refuses a deposit of %s", (amount) => {
		expect(() => withGoalDeposit(goal(), amount)).toThrow(
			expect.objectContaining({ code: "invalidDeposit" }),
		);
	});
});

describe("goalProgress", () => {
	it("says how much is missing and how long it takes", () => {
		expect(goalProgress(goal())).toEqual({
			remaining: 600,
			percent: 25,
			reached: false,
			months: 12,
		});
	});

	it("rounds a part of a month up to a whole one", () => {
		expect(goalProgress(goal({ monthly: 599 })).months).toBe(2);
	});

	it("never reads as done one cent before the end", () => {
		expect(goalProgress(goal({ saved: 799.99 }))).toMatchObject({
			percent: 99,
			reached: false,
			remaining: 0.01,
		});
	});

	it("stays at 100 when more than the target was saved", () => {
		expect(goalProgress(goal({ saved: 900 }))).toEqual({
			remaining: 0,
			percent: 100,
			reached: true,
			months: null,
		});
	});

	it("gives no date without a monthly amount or for one too far away", () => {
		expect(goalProgress(goal({ monthly: 0 })).months).toBeNull();
		expect(goalProgress(goal({ monthly: 0.01 })).months).toBeNull();
	});
});

describe("monthFromNow", () => {
	it("goes over the end of the year, also from the last day of a month", () => {
		expect(monthFromNow(2, new Date(2026, 11, 31))).toEqual(
			new Date(2027, 1, 1),
		);
	});
});

describe("parseGoals", () => {
	it("reads well formed goals as they are", () => {
		expect(parseGoals([goal()])).toEqual([goal()]);
	});

	it("drops broken goals and repairs broken amounts", () => {
		expect(
			parseGoals([null, { id: "x" }, goal({ target: 0 }), goal({ saved: -5 })]),
		).toEqual([goal({ saved: 0 })]);
	});

	it("gives none for a budget from before goals existed", () => {
		expect(parseGoals(undefined)).toEqual([]);
	});

	it("keeps only as many as the app allows", () => {
		const many = Array.from({ length: MAX_GOALS + 2 }, (_, index) =>
			goal({ id: String(index) }),
		);

		expect(parseGoals(many)).toHaveLength(MAX_GOALS);
	});
});
