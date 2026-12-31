import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { pt } from "./pt";

const SOURCE = resolve(process.cwd(), "src");
/** Whole keys, such as t("quiz.next"). Keys built from data are left out. */
const KEY = /\bt\(\s*["']([\w.]+)["']/g;

function textFor(key: string): unknown {
	return key
		.split(".")
		.reduce<unknown>(
			(messages, part) => (messages as Record<string, unknown>)?.[part],
			pt,
		);
}

// The type check does not read the keys, so a wrong one would only show up as
// "quiz.next" on someone's screen.
describe("keys used in the code", () => {
	it("all have a text", () => {
		const missing = readdirSync(SOURCE, { recursive: true, encoding: "utf8" })
			.filter((file) => /\.(vue|ts)$/.test(file) && !file.endsWith(".test.ts"))
			.flatMap((file) =>
				[...readFileSync(resolve(SOURCE, file), "utf8").matchAll(KEY)]
					.filter(([, key]) => typeof textFor(key) !== "string")
					.map(([, key]) => `${file}: ${key}`),
			);

		expect(missing).toEqual([]);
	});
});
