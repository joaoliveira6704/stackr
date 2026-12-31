import { describe, expect, it } from "vitest";
import {
	allBadges,
	type BadgeFacts,
	badgesEarnedBy,
	badgesForScreen,
	SCAMS_FOR_BADGE,
	STREAK_FOR_BADGE,
} from "./badges";

describe("badgesForScreen", () => {
	it("lists the budgeting lessons on the budget", () => {
		expect(badgesForScreen("budget", []).map((badge) => badge.id)).toEqual([
			"budgetOnTrack",
			"budgetRule",
			"solidFund",
		]);
	});

	it("lists the investing lessons on the simulator", () => {
		expect(badgesForScreen("simulator", []).map((badge) => badge.id)).toEqual([
			"compoundInterest",
			"inflation",
			"diversification",
			"prudentInvestor",
		]);
	});

	it("marks only the badges the user has earned", () => {
		const badges = badgesForScreen("budget", ["budgetRule", "unstoppable"]);
		expect(
			badges.filter((badge) => badge.earned).map((badge) => badge.id),
		).toEqual(["budgetRule"]);
	});
});

describe("badgesEarnedBy", () => {
	const earned = (changes: Partial<BadgeFacts> = {}) =>
		badgesEarnedBy({
			completedLessons: [],
			completedModules: [],
			quizResults: {},
			finishedTracks: [],
			solvedScams: 0,
			streak: 0,
			...changes,
		});

	it("gives nothing to a new user", () => {
		expect(earned()).toEqual([]);
	});

	it("asks for a perfect quiz for the solid fund", () => {
		expect(earned({ quizResults: { "foundation-budget-3": 80 } })).toEqual([]);
		expect(earned({ quizResults: { "foundation-budget-3": 100 } })).toEqual([
			"solidFund",
		]);
	});

	it("gives the scam and streak badges exactly at their goal", () => {
		expect(earned({ solvedScams: SCAMS_FOR_BADGE - 1 })).toEqual([]);
		expect(earned({ solvedScams: SCAMS_FOR_BADGE })).toEqual(["scamDetector"]);
		expect(earned({ streak: STREAK_FOR_BADGE - 1 })).toEqual([]);
		expect(earned({ streak: STREAK_FOR_BADGE })).toEqual(["unstoppable"]);
	});
});

describe("allBadges", () => {
	it("marks the earned ones", () => {
		const badges = allBadges(["unstoppable"]);

		expect(badges).toHaveLength(9);
		expect(badges.filter((badge) => badge.earned)).toHaveLength(1);
	});
});
