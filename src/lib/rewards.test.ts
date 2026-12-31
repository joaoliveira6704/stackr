import { describe, expect, it } from "vitest";
import {
	assertWholeAmount,
	LESSON_REWARDS,
	levelForXp,
	levelProgress,
	MODULE_REWARD,
	ONE_OFF_STACKS_PROFIT,
	rewardForPassedLesson,
	rewardForPassedOneOff,
	streakBonusPercent,
	streakBonusXp,
	xpLinesForLesson,
} from "./rewards";

describe("levelForXp", () => {
	it("starts a new user at level 1 with zero XP", () => {
		expect(levelForXp(0)).toMatchObject({ level: 1, id: "beginner" });
	});

	it("keeps the user on the current level one point before the next threshold", () => {
		expect(levelForXp(199).level).toBe(1);
		expect(levelForXp(499).level).toBe(2);
	});

	it("moves the user up exactly at each threshold", () => {
		expect(levelForXp(200).id).toBe("apprentice");
		expect(levelForXp(500).id).toBe("saver");
		expect(levelForXp(900).id).toBe("investor");
		expect(levelForXp(1400).id).toBe("stackrMaster");
	});

	it("caps the user at level 5 for very large XP", () => {
		expect(levelForXp(1_000_000_000).level).toBe(5);
	});

	it("falls back to level 1 for negative XP", () => {
		expect(levelForXp(-50).level).toBe(1);
	});
});

describe("levelProgress", () => {
	it("starts at zero percent with the full first level still to go", () => {
		expect(levelProgress(0)).toMatchObject({
			remainingXp: 200,
			percent: 0,
		});
		expect(levelProgress(0).nextLevel?.id).toBe("apprentice");
	});

	it("measures progress inside the current level only", () => {
		const progress = levelProgress(440);

		expect(progress.level.id).toBe("apprentice");
		expect(progress.remainingXp).toBe(60);
		expect(progress.percent).toBe(80);
	});

	it("rounds the percent down so the bar never looks full too early", () => {
		expect(levelProgress(499).percent).toBe(99);
	});

	it("is full with nothing left at the top level, even for huge XP", () => {
		expect(levelProgress(1_000_000)).toMatchObject({
			nextLevel: null,
			remainingXp: 0,
			percent: 100,
		});
	});

	it("treats negative XP like zero", () => {
		expect(levelProgress(-30)).toMatchObject({ remainingXp: 200, percent: 0 });
	});
});

describe("assertWholeAmount", () => {
	it("accepts zero and positive whole numbers", () => {
		expect(() => assertWholeAmount(0, "XP")).not.toThrow();
		expect(() => assertWholeAmount(30, "XP")).not.toThrow();
		expect(() =>
			assertWholeAmount(Number.MAX_SAFE_INTEGER, "XP"),
		).not.toThrow();
	});

	it("rejects negative amounts with a clear message", () => {
		expect(() => assertWholeAmount(-5, "Stacks")).toThrow(
			"Stacks must be a whole number of zero or more.",
		);
	});

	it("rejects fractions so rounding never sneaks into the balance", () => {
		expect(() => assertWholeAmount(10.5, "XP")).toThrow("XP must be");
	});

	it("rejects NaN and Infinity", () => {
		expect(() => assertWholeAmount(Number.NaN, "XP")).toThrow();
		expect(() => assertWholeAmount(Number.POSITIVE_INFINITY, "XP")).toThrow();
	});
});

describe("rewardForPassedLesson", () => {
	it("pays the full first try reward for a perfect quiz", () => {
		expect(
			rewardForPassedLesson({
				correctAnswers: 5,
				attempt: 1,
				afterReview: false,
			}),
		).toEqual({ xp: 50 + 30 + 20, stacks: 10 + 5 + 10 });
	});

	it("drops the first try bonus on a later attempt", () => {
		expect(
			rewardForPassedLesson({
				correctAnswers: 4,
				attempt: 2,
				afterReview: false,
			}),
		).toEqual({ xp: 40 + 30, stacks: 10 + 5 });
	});

	it("adds the review bonus when the user passes after going back to the lesson", () => {
		expect(
			rewardForPassedLesson({
				correctAnswers: 5,
				attempt: 2,
				afterReview: true,
			}),
		).toEqual({ xp: 50 + 30 + 15, stacks: 15 });
	});

	it("still pays the lesson reward with zero correct answers", () => {
		expect(
			rewardForPassedLesson({
				correctAnswers: 0,
				attempt: 3,
				afterReview: false,
			}),
		).toEqual({ xp: LESSON_REWARDS.xpForLesson, stacks: 15 });
	});

	it("scales with large quizzes and always gives whole numbers", () => {
		const reward = rewardForPassedLesson({
			correctAnswers: 1000,
			attempt: 1,
			afterReview: false,
		});

		expect(reward.xp).toBe(10_000 + 30 + 20);
		expect(Number.isInteger(reward.xp)).toBe(true);
		expect(Number.isInteger(reward.stacks)).toBe(true);
	});
});

describe("MODULE_REWARD", () => {
	it("pays both XP and Stacks in whole points", () => {
		expect(MODULE_REWARD.xp).toBeGreaterThan(0);
		expect(MODULE_REWARD.stacks).toBeGreaterThan(0);
		expect(Number.isInteger(MODULE_REWARD.xp)).toBe(true);
		expect(Number.isInteger(MODULE_REWARD.stacks)).toBe(true);
	});
});

describe("rewardForPassedOneOff", () => {
	const firstTry = { correctAnswers: 5, attempt: 1, afterReview: false };

	it("pays the price back plus a profit, and the usual lesson XP", () => {
		expect(rewardForPassedOneOff(firstTry, 50)).toEqual({
			xp: rewardForPassedLesson(firstTry).xp,
			stacks: 50 + ONE_OFF_STACKS_PROFIT,
		});
	});

	it("still pays the profit for a free one-off", () => {
		expect(rewardForPassedOneOff(firstTry, 0).stacks).toBe(
			ONE_OFF_STACKS_PROFIT,
		);
	});

	it("handles very large prices without losing precision", () => {
		expect(rewardForPassedOneOff(firstTry, 1_000_000_000).stacks).toBe(
			1_000_000_000 + ONE_OFF_STACKS_PROFIT,
		);
	});

	it("refuses a negative or fractional price", () => {
		expect(() => rewardForPassedOneOff(firstTry, -10)).toThrow("Price must be");
		expect(() => rewardForPassedOneOff(firstTry, 12.5)).toThrow(
			"Price must be",
		);
	});
});

describe("xpLinesForLesson", () => {
	const total = (correctAnswers: number, attempt: number) =>
		rewardForPassedLesson({
			correctAnswers,
			attempt,
			afterReview: attempt > 1,
		}).xp;

	it("adds 20 XP on the first try and 15 after a review, as in the rules", () => {
		expect(total(5, 1)).toBe(30 + 50 + 20);
		expect(total(4, 1)).toBe(30 + 40 + 20);
		expect(total(5, 2)).toBe(30 + 50 + 15);
	});

	it("never gives both bonuses for the same lesson", () => {
		const kinds = xpLinesForLesson({
			correctAnswers: 5,
			attempt: 1,
			afterReview: true,
		}).map((line) => line.kind);

		expect(kinds).toEqual(["lesson", "answers", "firstTry"]);
	});
});

describe("streak bonus", () => {
	it("starts at zero, grows 5% a day and stops at 25%", () => {
		expect([0, 1, 2, 5, 6, 30].map(streakBonusPercent)).toEqual([
			0, 0, 5, 20, 25, 25,
		]);
	});

	it("rounds down to whole XP", () => {
		expect(streakBonusXp(90, 2)).toBe(4);
		expect(streakBonusXp(0, 7)).toBe(0);
	});
});
