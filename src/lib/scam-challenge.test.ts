import { describe, expect, it } from "vitest";
import { scamCase } from "../test/content-fixtures";
import { dailyScam, scamStatus, solvedScams } from "./scam-challenge";

const TODAY = "2026-12-30";
const missed = (answeredOn: string) => ({
	firstTryRight: false,
	solved: false,
	answeredOn,
});
const solved = { firstTryRight: true, solved: true, answeredOn: TODAY };

describe("scam challenges", () => {
	it("bring a missed one back the next day", () => {
		expect(scamStatus(missed(TODAY), TODAY)).toBe("tomorrow");
		expect(scamStatus(missed("2026-12-29"), TODAY)).toBe("open");
	});

	it("offer the first one still open as the daily challenge", () => {
		const cases = [scamCase("a"), scamCase("b"), scamCase("c")];
		const results = { a: solved, b: missed(TODAY) };

		expect(dailyScam(cases, results, TODAY)?.id).toBe("c");
	});

	it("have no daily challenge once all are answered", () => {
		expect(dailyScam([scamCase("a")], { a: solved }, TODAY)).toBeNull();
	});

	it("count only the solved ones", () => {
		expect(solvedScams({ a: solved, b: missed(TODAY) })).toBe(1);
	});
});
