import type { Lesson } from "../content/types";
import { LESSON_REWARDS } from "./rewards";

/** The GDD plans sessions of five to ten minutes. */
export const SHORT_SESSION_MINUTES = 5;
export const LONG_SESSION_MINUTES = 10;

/** Half a minute for each of the five questions, with its explanation. */
export const QUIZ_MINUTES = 2.5;

/** What the other activities add to the daily goal, in minutes. */
export const CASE_MINUTES = 2;
export const SCAM_MINUTES = 2;
export const REVIEW_MINUTES = 1.5;
export const STORY_MINUTES = 5;
export const MINUTES_PER_QUESTION = 0.5;

/** What a typical pass is worth: four right answers out of five, first try. */
const TYPICAL_LESSON_XP =
	LESSON_REWARDS.xpForLesson +
	4 * LESSON_REWARDS.xpPerCorrectAnswer +
	LESSON_REWARDS.xpFirstTryBonus;

export interface PaceEstimate {
	lessons: number;
	minutes: number;
	/** Sessions of ten minutes, the fewest a user would need. */
	fewestSessions: number;
	/** Sessions of five minutes, the most a user would need. */
	mostSessions: number;
}

/** How long it takes to earn some XP with the given lessons, in order. */
export function estimatePace(
	xpNeeded: number,
	lessons: readonly Pick<Lesson, "minutes">[],
	xpPerLesson = TYPICAL_LESSON_XP,
): PaceEstimate {
	const count = Math.min(
		Math.ceil(Math.max(xpNeeded, 0) / xpPerLesson),
		lessons.length,
	);
	const minutes = lessons
		.slice(0, count)
		.reduce((sum, lesson) => sum + lesson.minutes + QUIZ_MINUTES, 0);
	return {
		lessons: count,
		minutes,
		fewestSessions: Math.ceil(minutes / LONG_SESSION_MINUTES),
		mostSessions: Math.ceil(minutes / SHORT_SESSION_MINUTES),
	};
}
