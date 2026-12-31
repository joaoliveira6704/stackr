import { describe, expect, it } from "vitest";
import { dayBefore, weekStartOf } from "./calendar";

describe("weekStartOf", () => {
	it("names a week by its Monday", () => {
		expect(weekStartOf("2026-12-30")).toBe("2026-12-28");
		expect(weekStartOf("2026-12-28")).toBe("2026-12-28");
	});

	it("puts Sunday in the week that is ending", () => {
		expect(weekStartOf("2027-01-03")).toBe("2026-12-28");
	});
});

describe("dayBefore", () => {
	it("crosses months, years and leap days", () => {
		expect(dayBefore("2027-01-01")).toBe("2026-12-31");
		expect(dayBefore("2028-03-01")).toBe("2028-02-29");
	});
});
