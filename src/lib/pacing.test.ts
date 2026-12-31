import { describe, expect, it } from "vitest";
import { estimatePace } from "./pacing";

const lessons = [{ minutes: 2 }, { minutes: 3 }, { minutes: 2 }];

describe("estimatePace", () => {
	it("turns 200 XP into lessons, minutes and sessions", () => {
		// 90 XP a lesson, so three lessons: 7 minutes to read and 7.5 of quizzes.
		expect(estimatePace(200, lessons)).toEqual({
			lessons: 3,
			minutes: 14.5,
			fewestSessions: 2,
			mostSessions: 3,
		});
	});

	it("needs nothing when the XP is already there", () => {
		expect(estimatePace(0, lessons).lessons).toBe(0);
		expect(estimatePace(-20, lessons).mostSessions).toBe(0);
	});

	it("never counts more lessons than there are left", () => {
		expect(estimatePace(5000, lessons).lessons).toBe(3);
	});
});
