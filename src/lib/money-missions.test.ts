import { describe, expect, it } from "vitest";
import { en } from "../i18n/en";
import { realContent } from "../test/real-content";
import {
	type Budget,
	type BudgetCategory,
	emptyBudget,
	planMonth,
} from "./budget";
import { MISSIONS, missionForLesson, missionRows } from "./money-missions";
import { emptyPortfolio, type SavingsEntry } from "./portfolio";

function category(
	id: string,
	group: BudgetCategory["group"],
	planned: number,
): BudgetCategory {
	return {
		id,
		name: id,
		description: "",
		group,
		planned,
		recurrence: "monthly",
		dueDate: "2026-12-01",
	};
}

const goal = {
	id: "g",
	name: "Trip",
	icon: null,
	target: 100,
	saved: 0,
	monthly: 0,
};

function statusOf(
	id: string,
	budget: Partial<Budget> = {},
	savings: SavingsEntry[] = [],
) {
	const full = { ...emptyBudget(), ...budget };
	const facts = {
		budget: full,
		plan: planMonth(full, "2026-12"),
		portfolio: { ...emptyPortfolio(), savings },
	};
	return missionRows(facts, []).find((row) => row.id === id)?.status;
}

describe("missionRows", () => {
	it("has everything to do on an empty budget", () => {
		for (const { id } of MISSIONS) expect(statusOf(id), id).toBe("todo");
	});

	it("sees the salary, the expenses and the goals", () => {
		expect(statusOf("income", { salary: 0.01 })).toBe("ready");
		const two = [category("a", "needs", 1), category("b", "wants", 1)];
		expect(statusOf("expenses", { categories: two })).toBe("todo");
		expect(
			statusOf("expenses", { categories: [...two, category("c", "wants", 1)] }),
		).toBe("ready");
		expect(statusOf("goal", { goals: [goal] })).toBe("ready");
		expect(statusOf("firstDeposit", { goals: [goal] })).toBe("todo");
		expect(statusOf("firstDeposit", { goals: [{ ...goal, saved: 5 }] })).toBe(
			"ready",
		);
	});

	it("sees the first savings in the register", () => {
		expect(statusOf("fund", {}, [{} as SavingsEntry])).toBe("ready");
	});

	it("only accepts the 50/30/20 rule when all three groups fit", () => {
		const fits = [
			category("a", "needs", 500),
			category("b", "wants", 300),
			category("c", "savings", 200),
		];
		expect(statusOf("rule", { salary: 1000, categories: fits })).toBe("ready");
		expect(
			statusOf("rule", {
				salary: 1000,
				categories: [...fits, category("d", "needs", 100)],
			}),
		).toBe("todo");
	});

	it("stays done after the budget changes", () => {
		const budget = emptyBudget();
		const rows = missionRows(
			{
				budget,
				plan: planMonth(budget, "2026-12"),
				portfolio: emptyPortfolio(),
			},
			["income"],
		);

		expect(rows[0]).toEqual({ id: "income", status: "done" });
	});
});

describe("missionForLesson", () => {
	it("suggests the next mission of the lesson until none is left", () => {
		const lesson = "foundation-budget-1";

		expect(missionForLesson(lesson, [])).toBe("income");
		expect(missionForLesson(lesson, ["income"])).toBe("expenses");
		expect(missionForLesson(lesson, ["income", "expenses"])).toBeNull();
		expect(missionForLesson("arena-risk-1", [])).toBeNull();
	});

	it("belongs to lessons that exist and has a text for each one", () => {
		const lessonIds = realContent.lessons.map(({ id }) => id);
		for (const { id, lessonId } of MISSIONS) {
			expect(lessonIds).toContain(lessonId);
			expect(en.missions.items[id].name).toBeTruthy();
		}
	});
});
