import type { Quiz, QuizQuestion } from "../content/types";

export const REVIEW_QUESTIONS = 3;

/** What happened the last time a lesson came up in the daily review. */
export interface ReviewEntry {
	/** The day it came up, as YYYY-MM-DD. */
	on: string;
	right: boolean;
	/** How many times it came up, which picks the next question. */
	times: number;
}
export type ReviewLog = Record<string, ReviewEntry>;

/** The review needs something to look back on. */
export function canReview(completedLessons: readonly string[]): boolean {
	return completedLessons.length >= REVIEW_QUESTIONS;
}

/**
 * The lessons to look back on today: the ones missed last time first, then
 * the ones never reviewed, then those left alone the longest. Finished
 * lessons are in the order they were finished, so ties go to the oldest.
 */
export function lessonsForReview(
	completedLessons: readonly string[],
	log: ReviewLog,
): string[] {
	const urgency = (lessonId: string) => {
		const entry = log[lessonId];
		if (!entry) return 1;
		return entry.right ? 2 : 0;
	};
	return [...completedLessons]
		.sort(
			(a, b) =>
				urgency(a) - urgency(b) ||
				(log[a]?.on ?? "").localeCompare(log[b]?.on ?? ""),
		)
		.slice(0, REVIEW_QUESTIONS);
}

/** A review question knows its lesson, so the answer can be logged on it. */
export interface ReviewQuestion extends QuizQuestion {
	lessonId: string;
}

/** One question of each lesson, a different one every time it comes up. */
export function reviewQuestions(
	quizzes: readonly Quiz[],
	log: ReviewLog,
): ReviewQuestion[] {
	return quizzes.flatMap(({ lessonId, questions }) => {
		const question = questions[(log[lessonId]?.times ?? 0) % questions.length];
		return question
			? [{ ...question, id: `${lessonId}-${question.id}`, lessonId }]
			: [];
	});
}

export function withReviewed(
	log: ReviewLog,
	answers: readonly { lessonId: string; right: boolean }[],
	today: string,
): ReviewLog {
	const updated = { ...log };
	for (const { lessonId, right } of answers) {
		const times = (log[lessonId]?.times ?? 0) + 1;
		updated[lessonId] = { on: today, right, times };
	}
	return updated;
}
