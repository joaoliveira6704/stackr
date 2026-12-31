import { describe, expect, it } from "vitest";
import { firstTryRate, passedWithinTwo } from "./learning-evidence";

describe("learning evidence", () => {
	it("has no percentage before anything was answered", () => {
		expect(passedWithinTwo({})).toEqual({ right: 0, total: 0, percent: null });
	});

	it("counts quizzes passed on the first or second attempt", () => {
		expect(passedWithinTwo({ a: 1, b: 2, c: 3 })).toEqual({
			right: 2,
			total: 3,
			percent: 66,
		});
	});

	it("leaves out a case that was only solved later", () => {
		const results = {
			a: { firstTryRight: true },
			b: { firstTryRight: false },
		};

		expect(firstTryRate(results).percent).toBe(50);
	});
});
