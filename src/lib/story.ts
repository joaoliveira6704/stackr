import type {
	Story,
	StoryChoice,
	StoryEnding,
	StoryScene,
} from "../content/types";
import { roundCents } from "./money";

export const MAX_CALM = 10;

/** A decision already made, with the scene it belongs to. */
export interface StoryStep {
	scene: StoryScene;
	choice: StoryChoice;
}

export interface StoryState {
	money: number;
	savings: number;
	calm: number;
	flags: string[];
}

function clampCalm(calm: number): number {
	return Math.min(Math.max(calm, 0), MAX_CALM);
}

/** Where the user stands after the decisions made so far. */
export function storyState(
	story: Story,
	steps: readonly StoryStep[],
): StoryState {
	return steps.reduce<StoryState>(
		(state, { choice }) => ({
			money: roundCents(state.money + choice.money),
			savings: roundCents(state.savings + choice.savings),
			calm: clampCalm(state.calm + choice.calm),
			flags: choice.flag ? [...state.flags, choice.flag] : state.flags,
		}),
		{ money: story.startMoney, savings: 0, calm: story.startCalm, flags: [] },
	);
}

/** The next scene that earlier decisions let happen, null at the end. */
export function nextScene(
	story: Story,
	steps: readonly StoryStep[],
): StoryScene | null {
	const { flags } = storyState(story, steps);
	const lastId = steps.at(-1)?.scene.id;
	const position = story.scenes.findIndex(({ id }) => id === lastId) + 1;
	return (
		story.scenes
			.slice(position)
			.find((scene) => !scene.onlyIf || flags.includes(scene.onlyIf)) ?? null
	);
}

/** Choices that need savings only show up for who put enough aside. */
export function openChoices(
	scene: StoryScene,
	state: StoryState,
): StoryChoice[] {
	return scene.choices.filter(
		(choice) => state.savings >= (choice.needsSavings ?? 0),
	);
}

function fits({ when }: StoryEnding, state: StoryState): boolean {
	const left = roundCents(state.money + state.savings);
	return (
		left >= (when.minLeft ?? Number.NEGATIVE_INFINITY) &&
		left <= (when.maxLeft ?? Number.POSITIVE_INFINITY) &&
		state.calm <= (when.maxCalm ?? MAX_CALM) &&
		(!when.anyFlag || when.anyFlag.some((flag) => state.flags.includes(flag)))
	);
}

export function endingFor(story: Story, state: StoryState): StoryEnding {
	return (
		story.endings.find((ending) => fits(ending, state)) ??
		story.endings[story.endings.length - 1]
	);
}
