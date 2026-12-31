import type { Quiz, QuizQuestion } from "../content/types";

/**
 * One question from every lesson, the last of its quiz, which is the one that
 * applies the idea. The lesson goes into the id, because every quiz numbers
 * its own questions from one.
 */
export function finalQuestions(quizzes: readonly Quiz[]): QuizQuestion[] {
	return quizzes.flatMap((quiz) => {
		const question = quiz.questions.at(-1);
		return question
			? [{ ...question, id: `${quiz.lessonId}-${question.id}` }]
			: [];
	});
}
