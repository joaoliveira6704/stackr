import { describe, expect, it } from "vitest";
import { quizzes } from "../test/content-fixtures";
import { finalQuestions } from "./final-challenge";

describe("finalQuestions", () => {
	it("takes one question from every lesson, each with its own id", () => {
		const questions = finalQuestions(quizzes);

		expect(questions).toHaveLength(quizzes.length);
		expect(new Set(questions.map((question) => question.id)).size).toBe(
			quizzes.length,
		);
	});

	it("skips a lesson with no questions", () => {
		expect(finalQuestions([{ id: "x", lessonId: "x", questions: [] }])).toEqual(
			[],
		);
	});
});
