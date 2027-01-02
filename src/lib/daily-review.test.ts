import { describe, expect, it } from "vitest";
import { quizzes } from "../test/content-fixtures";
import {
	canReview,
	lessonsForReview,
	reviewQuestions,
	withReviewed,
} from "./daily-review";

describe("canReview", () => {
	it("opens with the third finished lesson", () => {
		expect(canReview(["a", "b"])).toBe(false);
		expect(canReview(["a", "b", "c"])).toBe(true);
	});
});

describe("lessonsForReview", () => {
	it("starts with the oldest lessons when nothing was reviewed", () => {
		expect(lessonsForReview(["a", "b", "c", "d"], {})).toEqual(["a", "b", "c"]);
	});

	it("puts missed lessons first, then new ones, then the oldest reviews", () => {
		const log = {
			a: { on: "2026-12-09", right: true, times: 1 },
			b: { on: "2026-12-01", right: true, times: 1 },
			c: { on: "2026-12-09", right: false, times: 1 },
		};

		expect(lessonsForReview(["a", "b", "c", "d"], log)).toEqual([
			"c",
			"d",
			"b",
		]);
	});

	it("does not change the list it was given", () => {
		const finished = ["a", "b"];
		lessonsForReview(finished, {
			a: { on: "2026-12-09", right: true, times: 1 },
		});

		expect(finished).toEqual(["a", "b"]);
	});
});

describe("reviewQuestions", () => {
	const [quiz] = quizzes;

	it("asks a different question each time and goes round at the end", () => {
		const askedAfter = (times: number) =>
			reviewQuestions([quiz], {
				[quiz.lessonId]: { on: "2026-12-09", right: true, times },
			})[0].id;

		expect(askedAfter(0)).toBe(`${quiz.lessonId}-q1`);
		expect(askedAfter(1)).toBe(`${quiz.lessonId}-q2`);
		expect(askedAfter(5)).toBe(`${quiz.lessonId}-q1`);
	});

	it("skips a quiz without questions", () => {
		expect(reviewQuestions([{ ...quiz, questions: [] }], {})).toEqual([]);
	});
});

describe("withReviewed", () => {
	it("keeps the last answer and counts the times", () => {
		const first = withReviewed(
			{},
			[{ lessonId: "a", right: false }],
			"2026-12-09",
		);
		const second = withReviewed(
			first,
			[{ lessonId: "a", right: true }],
			"2026-12-10",
		);

		expect(second.a).toEqual({ on: "2026-12-10", right: true, times: 2 });
		expect(first.a.times).toBe(1);
	});
});
