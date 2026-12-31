import { describe, expect, it } from "vitest";
import { compoundGrowth } from "./compound";

const plan = { monthly: 100, years: 10, annualPercent: 5 };

describe("compoundGrowth", () => {
	it("only adds up the deposits when there is no growth", () => {
		expect(compoundGrowth({ ...plan, annualPercent: 0 })).toEqual({
			deposited: 12000,
			growth: 0,
			total: 12000,
		});
	});

	it("matches the formula for monthly deposits", () => {
		const rate = 1.05 ** (1 / 12) - 1;
		const expected = (100 * (1.05 ** 10 - 1)) / rate;

		expect(compoundGrowth(plan).total).toBeCloseTo(expected, 2);
	});

	it("shows a loss when the return is negative", () => {
		expect(compoundGrowth({ ...plan, annualPercent: -5 }).growth).toBeLessThan(
			0,
		);
	});

	it("gives nothing for deposits of zero", () => {
		expect(compoundGrowth({ ...plan, monthly: 0 }).total).toBe(0);
	});

	it("keeps large values in whole cents", () => {
		const { total } = compoundGrowth({
			monthly: 1_000_000,
			years: 50,
			annualPercent: 7,
		});

		expect(Number(total.toFixed(2))).toBe(total);
	});

	it.each([
		[{ monthly: -1 }, "invalidAmount"],
		[{ monthly: Number.NaN }, "invalidAmount"],
		[{ years: 0 }, "invalidYears"],
		[{ years: 1.5 }, "invalidYears"],
		[{ annualPercent: -100 }, "invalidReturn"],
	])("rejects %o", (change, code) => {
		expect(() => compoundGrowth({ ...plan, ...change })).toThrow(
			expect.objectContaining({ code }),
		);
	});
});
