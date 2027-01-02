import { describe, expect, it } from "vitest";
import { isDailyGoal, minutesOn, withMinutes } from "./daily-goal";

describe("daily goal", () => {
	it("adds up what was finished on the same day", () => {
		const morning = withMinutes(null, 2, "2026-12-10");
		const evening = withMinutes(morning, 1.5, "2026-12-10");

		expect(minutesOn(evening, "2026-12-10")).toBe(3.5);
	});

	it("starts again on a new day", () => {
		const yesterday = { day: "2026-12-09", minutes: 8 };

		expect(minutesOn(yesterday, "2026-12-10")).toBe(0);
		expect(withMinutes(yesterday, 2, "2026-12-10").minutes).toBe(2);
	});

	it("never counts negative time", () => {
		expect(withMinutes(null, -3, "2026-12-10").minutes).toBe(0);
	});

	it("only accepts the goals on offer", () => {
		expect(isDailyGoal(10)).toBe(true);
		expect(isDailyGoal(7)).toBe(false);
		expect(isDailyGoal("5")).toBe(false);
	});
});
