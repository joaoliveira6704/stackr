import { describe, expect, it } from "vitest";
import type { Story, StoryChoice } from "../content/types";
import { both } from "../test/content-fixtures";
import {
	endingFor,
	nextScene,
	openChoices,
	type StoryStep,
	storyState,
} from "./story";

function choice(id: string, changes: Partial<StoryChoice> = {}): StoryChoice {
	return {
		id,
		label: both(id),
		outcome: both(id),
		money: 0,
		savings: 0,
		calm: 0,
		...changes,
	};
}

const story: Story = {
	id: "test",
	title: both("Test"),
	intro: both("Intro"),
	startMoney: 100,
	startCalm: 5,
	scenes: [
		{
			id: "first",
			day: 1,
			title: both("First"),
			text: both("First"),
			choices: [
				choice("save", { money: -30, savings: 30 }),
				choice("borrow", { money: 50, calm: -9, flag: "debt" }),
			],
		},
		{
			id: "payBack",
			day: 5,
			title: both("Pay back"),
			text: both("Pay back"),
			onlyIf: "debt",
			choices: [choice("pay", { money: -200 })],
		},
		{
			id: "last",
			day: 9,
			title: both("Last"),
			text: both("Last"),
			choices: [
				choice("useSavings", { savings: -20, needsSavings: 20 }),
				choice("rest", { calm: 20 }),
			],
		},
	],
	endings: [
		{
			id: "broke",
			tone: "bad",
			title: both("Broke"),
			text: both("Broke"),
			when: { maxLeft: -0.01 },
		},
		{
			id: "inDebt",
			tone: "mixed",
			title: both("Debt"),
			text: both("Debt"),
			when: { anyFlag: ["debt"] },
		},
		{
			id: "tired",
			tone: "mixed",
			title: both("Tired"),
			text: both("Tired"),
			when: { maxCalm: 2 },
		},
		{
			id: "fine",
			tone: "good",
			title: both("Fine"),
			text: both("Fine"),
			when: {},
		},
	],
};

const [first, payBack, last] = story.scenes;
const saved: StoryStep = { scene: first, choice: first.choices[0] };
const borrowed: StoryStep = { scene: first, choice: first.choices[1] };

describe("storyState", () => {
	it("starts with the money and calm of the story", () => {
		expect(storyState(story, [])).toEqual({
			money: 100,
			savings: 0,
			calm: 5,
			flags: [],
		});
	});

	it("moves money to savings and remembers flags", () => {
		expect(storyState(story, [saved])).toMatchObject({
			money: 70,
			savings: 30,
		});
		expect(storyState(story, [borrowed]).flags).toEqual(["debt"]);
	});

	it("keeps calm between 0 and 10 and lets money go below zero", () => {
		const paid = { scene: payBack, choice: payBack.choices[0] };
		const rested = { scene: last, choice: last.choices[1] };

		expect(storyState(story, [borrowed]).calm).toBe(0);
		expect(storyState(story, [borrowed, rested]).calm).toBe(10);
		expect(storyState(story, [borrowed, paid]).money).toBe(-50);
	});

	it("adds cents without rounding errors", () => {
		const cents = { scene: first, choice: choice("c", { money: 0.1 }) };
		const small = { ...story, startMoney: 0.2 };

		expect(storyState(small, [cents]).money).toBe(0.3);
	});
});

describe("nextScene", () => {
	it("skips a scene whose cause never happened", () => {
		expect(nextScene(story, [])?.id).toBe("first");
		expect(nextScene(story, [saved])?.id).toBe("last");
		expect(nextScene(story, [borrowed])?.id).toBe("payBack");
	});

	// The page keeps its steps in a reactive copy, so the scene in a step is
	// not the same object as the one in the story.
	it("finds its place by id, also with copies of the scenes", () => {
		expect(nextScene(story, [structuredClone(saved)])?.id).toBe("last");
	});

	it("ends after the last scene", () => {
		expect(
			nextScene(story, [saved, { scene: last, choice: last.choices[1] }]),
		).toBeNull();
	});
});

describe("openChoices", () => {
	it("hides a choice that needs savings the user does not have", () => {
		const ids = (steps: StoryStep[]) =>
			openChoices(last, storyState(story, steps)).map(({ id }) => id);

		expect(ids([saved])).toEqual(["useSavings", "rest"]);
		expect(ids([borrowed])).toEqual(["rest"]);
	});
});

describe("endingFor", () => {
	const state = { money: 50, savings: 0, calm: 5, flags: [] as string[] };

	it.each([
		[
			"counts savings before calling someone broke",
			{ money: -10, savings: 20 },
			"fine",
		],
		["knows when everything is gone", { money: -10 }, "broke"],
		["is not broke at exactly zero", { money: 0 }, "fine"],
		["remembers a loan", { flags: ["debt"] }, "inDebt"],
		["sees who got there worn out", { calm: 2 }, "tired"],
		[
			"picks the first ending that fits",
			{ money: -10, flags: ["debt"] },
			"broke",
		],
	])("%s", (_, changes, id) => {
		expect(endingFor(story, { ...state, ...changes }).id).toBe(id);
	});
});
