import { describe, expect, it } from "vitest";
import {
	checkStreak,
	DAYS_FOR_SAVED_DAY,
	MAX_SAVED_DAYS,
	savedDaysAfter,
} from "./streak";

const today = "2026-12-10";

describe("checkStreak", () => {
	it.each([
		"2026-12-10",
		"2026-12-09",
	])("changes nothing when the last activity was on %s", (lastActivity) => {
		const state = { streak: 4, lastActivity, savedDays: 1 };

		expect(checkStreak(state, today)).toEqual({ ...state, covered: 0 });
	});

	it("spends one saved day on one missed day", () => {
		expect(
			checkStreak(
				{ streak: 4, lastActivity: "2026-12-08", savedDays: 1 },
				today,
			),
		).toEqual({
			streak: 4,
			lastActivity: "2026-12-09",
			savedDays: 0,
			covered: 1,
		});
	});

	it("does not spend a second saved day on the same missed day", () => {
		const first = checkStreak(
			{ streak: 4, lastActivity: "2026-12-08", savedDays: 2 },
			today,
		);

		expect(checkStreak(first, today)).toMatchObject({
			streak: 4,
			savedDays: 1,
			covered: 0,
		});
	});

	it("ends the streak and keeps the saved days when there are too few", () => {
		expect(
			checkStreak(
				{ streak: 9, lastActivity: "2026-12-06", savedDays: 2 },
				today,
			),
		).toMatchObject({ streak: 0, savedDays: 2, covered: 0 });
	});

	it("spends nothing when there is no streak to protect", () => {
		expect(
			checkStreak(
				{ streak: 0, lastActivity: "2026-12-08", savedDays: 1 },
				today,
			),
		).toMatchObject({ savedDays: 1, covered: 0 });
		expect(
			checkStreak({ streak: 0, lastActivity: null, savedDays: 1 }, today)
				.covered,
		).toBe(0);
	});
});

describe("savedDaysAfter", () => {
	it("adds a saved day every seventh day in a row", () => {
		expect(savedDaysAfter(DAYS_FOR_SAVED_DAY - 1, 0)).toBe(0);
		expect(savedDaysAfter(DAYS_FOR_SAVED_DAY, 0)).toBe(1);
		expect(savedDaysAfter(DAYS_FOR_SAVED_DAY * 2, 1)).toBe(2);
	});

	it("never goes past the most allowed, and gives none for no streak", () => {
		expect(savedDaysAfter(DAYS_FOR_SAVED_DAY, MAX_SAVED_DAYS)).toBe(
			MAX_SAVED_DAYS,
		);
		expect(savedDaysAfter(0, 0)).toBe(0);
	});
});
