import { describe, expect, it } from "vitest";
import { en } from "../i18n/en";
import { pt } from "../i18n/pt";
import {
	type DashboardFacts,
	dashboardMoment,
	isMascotVoice,
	MASCOT_MOODS,
	quizMoment,
} from "./mascot";

const facts: DashboardFacts = {
	finishedLessons: 5,
	lessonsToReview: 0,
	streak: 3,
	protectedToday: false,
	goalDone: false,
	reviewReady: false,
};

describe("dashboardMoment", () => {
	it.each([
		["welcomes a new user", { finishedLessons: 0, streak: 0 }, "welcome"],
		[
			"says the streak was saved before anything else",
			{ protectedToday: true, lessonsToReview: 2 },
			"protectedDay",
		],
		[
			"celebrates the goal even on a saved day",
			{ protectedToday: true, goalDone: true },
			"goalDone",
		],
		[
			"points at a lesson to reread before the review",
			{ lessonsToReview: 1, reviewReady: true },
			"needsReview",
		],
		["points at the daily review", { reviewReady: true }, "reviewReady"],
		["cheers a running streak", {}, "keepStreak"],
		["welcomes back someone without a streak", { streak: 0 }, "backAgain"],
	] as const)("%s", (_, changes, moment) => {
		expect(dashboardMoment({ ...facts, ...changes })).toBe(moment);
	});
});

describe("quizMoment", () => {
	it("tells a perfect quiz, a pass and a fail apart", () => {
		expect(quizMoment({ passed: true, percent: 100 })).toBe("quizPerfect");
		expect(quizMoment({ passed: true, percent: 80 })).toBe("quizPassed");
		expect(quizMoment({ passed: false, percent: 60 })).toBe("quizFailed");
	});
});

describe("what it says", () => {
	it.each([
		["Portuguese", pt],
		["English", en],
	])("has a line for every moment in both voices in %s", (_, messages) => {
		const moments = Object.keys(MASCOT_MOODS).sort();
		for (const voice of ["kind", "teasing"] as const) {
			const lines = messages.mascot.lines[voice];
			expect(Object.keys(lines).sort()).toEqual(moments);
			expect(Object.values(lines).every((line) => line.length <= 90)).toBe(
				true,
			);
		}
	});

	it("knows its own voices", () => {
		expect(isMascotVoice("quiet")).toBe(true);
		expect(isMascotVoice("rude")).toBe(false);
	});
});
