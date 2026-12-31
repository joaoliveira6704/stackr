// The id is a translation key under "levels", the name itself lives in i18n.
export const LEVELS = [
	{ level: 1, id: "beginner", minXp: 0 },
	{ level: 2, id: "apprentice", minXp: 200 },
	{ level: 3, id: "saver", minXp: 500 },
	{ level: 4, id: "investor", minXp: 900 },
	{ level: 5, id: "stackrMaster", minXp: 1400 },
] as const;

export type Level = (typeof LEVELS)[number];

export function levelForXp(xp: number): Level {
	return [...LEVELS].reverse().find((entry) => xp >= entry.minXp) ?? LEVELS[0];
}

export interface LevelProgress {
	level: Level;
	nextLevel: Level | null;
	/** XP still needed to reach the next level, zero at the top level. */
	remainingXp: number;
	/** Share of the way from this level to the next, from 0 to 100. */
	percent: number;
}

export function levelProgress(xp: number): LevelProgress {
	const level = levelForXp(xp);
	const nextLevel = LEVELS.find((entry) => entry.level === level.level + 1);
	if (!nextLevel) {
		return { level, nextLevel: null, remainingXp: 0, percent: 100 };
	}
	const span = nextLevel.minXp - level.minXp;
	const gained = Math.max(xp - level.minXp, 0);
	return {
		level,
		nextLevel,
		remainingXp: nextLevel.minXp - Math.max(xp, level.minXp),
		percent: Math.floor((gained / span) * 100),
	};
}

// Amounts from the GDD, section 7.1.
export const LESSON_REWARDS = {
	xpPerCorrectAnswer: 10,
	xpForLesson: 30,
	xpFirstTryBonus: 20,
	xpAfterReview: 15,
	stacksForLesson: 10,
	stacksForPass: 5,
	stacksFirstTryBonus: 10,
} as const;

export interface Reward {
	xp: number;
	stacks: number;
}

export const NO_REWARD: Reward = { xp: 0, stacks: 0 };

export interface PassedLesson {
	correctAnswers: number;
	/** 1 for the first try, 2 for the second and so on. */
	attempt: number;
	/** The user went back to the lesson after failing before passing. */
	afterReview: boolean;
}

export type XpLineKind = "lesson" | "answers" | "firstTry" | "afterReview";

export interface XpLine {
	kind: XpLineKind;
	xp: number;
}

/**
 * Where the XP of a passed lesson comes from, so the screen can show the sum.
 * The two bonuses never meet: the first try bonus needs attempt one, and a
 * review only happens after a failed attempt.
 */
export function xpLinesForLesson(result: PassedLesson): XpLine[] {
	const lines: XpLine[] = [
		{ kind: "lesson", xp: LESSON_REWARDS.xpForLesson },
		{
			kind: "answers",
			xp: result.correctAnswers * LESSON_REWARDS.xpPerCorrectAnswer,
		},
	];
	if (result.attempt === 1) {
		lines.push({ kind: "firstTry", xp: LESSON_REWARDS.xpFirstTryBonus });
	} else if (result.afterReview) {
		lines.push({ kind: "afterReview", xp: LESSON_REWARDS.xpAfterReview });
	}
	return lines;
}

// Rewards are only paid the first time a lesson is passed. Failing gives
// nothing and retaking a finished lesson gives nothing, so nobody can farm
// XP by answering the same quiz again and again.
export function rewardForPassedLesson(result: PassedLesson): Reward {
	const xp = xpLinesForLesson(result).reduce((sum, line) => sum + line.xp, 0);
	const stacks =
		LESSON_REWARDS.stacksForLesson +
		LESSON_REWARDS.stacksForPass +
		(result.attempt === 1 ? LESSON_REWARDS.stacksFirstTryBonus : 0);
	return { xp, stacks };
}

/** Paid once a day, on the first lesson, quiz, case or challenge of the day. */
export const STREAK_DAY_REWARD: Reward = { xp: 5, stacks: 5 };
const STREAK_BONUS_PER_DAY = 5;
const MAX_STREAK_BONUS = 25;

/** 0% on the first day, then 5% more for each day in a row, up to 25%. */
export function streakBonusPercent(streak: number): number {
	const daysAfterFirst = Math.max(streak - 1, 0);
	return Math.min(daysAfterFirst * STREAK_BONUS_PER_DAY, MAX_STREAK_BONUS);
}

/** Extra XP on a passed lesson, rounded down to whole points. */
export function streakBonusXp(xp: number, streak: number): number {
	return Math.floor((xp * streakBonusPercent(streak)) / 100);
}

/** A case solved on the first try pays more, so guessing does not pay off. */
export const CASE_REWARDS = {
	firstTry: { xp: 25, stacks: 10 },
	later: { xp: 10, stacks: 5 },
} as const satisfies Record<string, Reward>;

/**
 * The daily scam challenge pays for being right and for checking every clue.
 * Speed is never part of it.
 */
export const CHALLENGE_REWARDS = { xpForRight: 10, xpForAllClues: 5 } as const;

/** The daily review pays for each right answer, and only XP. */
export const REVIEW_XP_PER_RIGHT = 5;

/** Paid once for each money mission, so it never pays to repeat one. */
export const MISSION_REWARD: Reward = { xp: 15, stacks: 10 };

/**
 * Taking the diagnostic pays the same whatever the score, so nobody has a
 * reason to guess.
 */
export const DIAGNOSTIC_REWARD: Reward = { xp: 10, stacks: 0 };

/** The month story pays when it is finished, then a little per new ending. */
export const STORY_REWARDS = {
	first: { xp: 40, stacks: 15 },
	newEnding: { xp: 10, stacks: 0 },
} as const satisfies Record<string, Reward>;

export const FINAL_REWARD: Reward = { xp: 100, stacks: 50 };

/** Paid once, on top of the lesson reward, when a whole module is finished. */
export const MODULE_REWARD: Reward = { xp: 50, stacks: 20 };

// A one-off pays back its price and a little more, so buying one is a way to
// save up Stacks and never a loss.
export const ONE_OFF_STACKS_PROFIT = 15;

export function rewardForPassedOneOff(
	result: PassedLesson,
	price: number,
): Reward {
	assertWholeAmount(price, "Price");
	return {
		xp: rewardForPassedLesson(result).xp,
		stacks: price + ONE_OFF_STACKS_PROFIT,
	};
}

// XP and Stacks only ever move in whole points, so a fraction or a negative
// value is always a bug in the caller and should fail loudly.
export function assertWholeAmount(amount: number, label: string): void {
	if (!Number.isInteger(amount) || amount < 0) {
		throw new Error(`${label} must be a whole number of zero or more.`);
	}
}
