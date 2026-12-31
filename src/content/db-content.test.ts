import { describe, expect, it } from "vitest";
import { LOCALES } from "../i18n";
import { SCAMS_FOR_BADGE } from "../lib/badges";
import { estimatePace } from "../lib/pacing";
import { MIN_CLUES } from "../lib/scam-challenge";
import {
	endingFor,
	nextScene,
	openChoices,
	type StoryStep,
	storyState,
} from "../lib/story";
import { TRACKS } from "../lib/tracks";
import { realContent } from "../test/real-content";
import type { Localized, QuizQuestion, Story } from "./types";

// Checks the real lessons and quizzes in db.json, so a typo in the content
// fails here instead of on someone's screen.
const db = realContent;

function isPrice(value: unknown) {
	return Number.isInteger(value) && (value as number) >= 0;
}

function isFilledIn(value: Localized | undefined) {
	return LOCALES.every((locale) => (value?.[locale] ?? "").trim().length > 0);
}

describe("content in db.json", () => {
	it("has every track", () => {
		expect(db.tracks.map((track) => track.id).sort()).toEqual(
			[...TRACKS].sort(),
		);
	});

	it("points every module at lessons that exist and belong to it", () => {
		for (const track of db.tracks) {
			for (const module of track.modules) {
				for (const lessonId of module.lessonIds) {
					const lesson = db.lessons.find((item) => item.id === lessonId);
					expect(lesson, lessonId).toBeDefined();
					expect(lesson?.trackId).toBe(track.id);
					expect(lesson?.moduleId).toBe(module.id);
				}
			}
		}
	});

	it("keeps the first module of every track free and prices every other one", () => {
		for (const track of db.tracks) {
			expect(track.modules[0]?.price, track.id).toBe(0);
			for (const module of track.modules.slice(1)) {
				expect(isPrice(module.price) && module.price > 0, module.id).toBe(true);
			}
		}
	});

	it("points every one-off at a lesson outside any track, with a price", () => {
		for (const oneOff of db.oneOffs) {
			const lesson = db.lessons.find((item) => item.id === oneOff.lessonId);
			expect(lesson, oneOff.id).toBeDefined();
			expect(lesson?.trackId, oneOff.id).toBeNull();
			expect(lesson?.moduleId, oneOff.id).toBeNull();
			expect(isPrice(oneOff.price), oneOff.id).toBe(true);
		}
	});

	it("places every lesson in exactly one module or one-off", () => {
		const placed = [
			...db.tracks.flatMap((track) =>
				track.modules.flatMap((module) => module.lessonIds),
			),
			...db.oneOffs.map((oneOff) => oneOff.lessonId),
		];
		expect([...placed].sort()).toEqual(
			db.lessons.map((lesson) => lesson.id).sort(),
		);
	});

	it("gives every lesson one quiz of five questions", () => {
		for (const lesson of db.lessons) {
			const quiz = db.quizzes.filter((item) => item.lessonId === lesson.id);
			expect(quiz, lesson.id).toHaveLength(1);
			expect(quiz[0].questions, lesson.id).toHaveLength(5);
		}
	});

	it("ties every question to a section of its lesson and to one of its options", () => {
		for (const quiz of db.quizzes) {
			const lesson = db.lessons.find((item) => item.id === quiz.lessonId);
			const sectionIds = lesson?.sections.map((section) => section.id) ?? [];
			for (const question of quiz.questions) {
				const where = `${quiz.lessonId} ${question.id}`;
				expect(sectionIds, where).toContain(question.sectionId);
				expect(
					question.options.map((option) => option.id),
					where,
				).toContain(question.correctOptionId);
			}
		}
	});

	it("has every text in both Portuguese and English", () => {
		for (const track of db.tracks) {
			for (const module of track.modules) {
				expect(
					isFilledIn(module.title) && isFilledIn(module.summary),
					module.id,
				).toBe(true);
			}
		}
		for (const lesson of db.lessons) {
			const texts = [lesson.title, lesson.summary];
			for (const section of lesson.sections) {
				texts.push(section.title, section.body);
				if (section.example) texts.push(section.example);
			}
			expect(texts.every(isFilledIn), lesson.id).toBe(true);
		}
		for (const quiz of db.quizzes) {
			for (const question of quiz.questions) {
				const texts = [
					question.prompt,
					question.explanation,
					...question.options.map((option) => option.text),
				];
				expect(texts.every(isFilledIn), `${quiz.lessonId} ${question.id}`).toBe(
					true,
				);
			}
		}
	});

	it("closes every module with one practical case, named after the module", () => {
		for (const track of db.tracks) {
			for (const module of track.modules) {
				const cases = db.cases.filter((item) => item.moduleId === module.id);
				expect(cases, module.id).toHaveLength(1);
				expect(cases[0].id).toBe(`${module.id}-case`);
				expect(cases[0].trackId, module.id).toBe(track.id);
			}
		}
	});

	it("fills in every practical case and gives each question a right answer", () => {
		for (const item of db.cases) {
			expect(isFilledIn(item.title), item.id).toBe(true);
			expect(isFilledIn(item.situation), item.id).toBe(true);
			for (const question of item.questions) {
				const where = `${item.id} ${question.id}`;
				const texts = [
					question.prompt,
					question.explanation,
					...question.options.map((option) => option.text),
				];
				expect(texts.every(isFilledIn), where).toBe(true);
				expect(
					question.options.map((option) => option.id),
					where,
				).toContain(question.correctOptionId);
			}
		}
	});

	// A right answer that is always the longest, or the shortest, can be picked
	// without reading the question.
	it.each(
		LOCALES,
	)("does not give right answers away by length in %s", (locale) => {
		const questions = db.quizzes.flatMap((quiz) => quiz.questions);
		const lengths = ({ options, correctOptionId }: QuizQuestion) => ({
			right: options
				.filter(({ id }) => id === correctOptionId)
				.map(({ text }) => text[locale].length)[0],
			wrong: options
				.filter(({ id }) => id !== correctOptionId)
				.map(({ text }) => text[locale].length),
		});
		const share = (isTell: (question: QuizQuestion) => boolean) =>
			questions.filter(isTell).length / questions.length;

		expect(
			share((question) => {
				const { right, wrong } = lengths(question);
				return right > Math.max(...wrong);
			}),
		).toBeLessThan(0.45);
		expect(
			share((question) => {
				const { right, wrong } = lengths(question);
				return right < Math.min(...wrong);
			}),
		).toBeLessThan(0.45);
	});

	it("never repeats a quiz question in a practical case", () => {
		const quizPrompts = db.quizzes.flatMap((quiz) =>
			quiz.questions.map((question) => question.prompt["pt-PT"]),
		);
		for (const question of db.cases.flatMap((item) => item.questions)) {
			expect(quizPrompts).not.toContain(question.prompt["pt-PT"]);
		}
	});

	it("gives every scam challenge enough clues that agree with the answer", () => {
		for (const scam of db.scamCases) {
			expect(scam.clues.length, scam.id).toBeGreaterThanOrEqual(MIN_CLUES);
			for (const clue of scam.clues) {
				expect(clue.suspicious, `${scam.id} ${clue.id}`).toBe(
					scam.verdict === "scam",
				);
				expect(isFilledIn(clue.label) && isFilledIn(clue.finding)).toBe(true);
			}
			const texts = [scam.channel, scam.sender, scam.message, scam.explanation];
			expect(texts.every(isFilledIn), scam.id).toBe(true);
		}
	});

	it("has enough scam challenges for the badge, and some that are genuine", () => {
		expect(db.scamCases.length).toBeGreaterThanOrEqual(SCAMS_FOR_BADGE);
		expect(db.scamCases.some((scam) => scam.verdict === "legit")).toBe(true);
	});

	it.each([
		["foundation", 3],
		["strategist", 3],
		["arena", 3],
	] as const)("reaches 200 XP in %s within %i lessons", (trackId, lessons) => {
		const track = db.tracks.find((item) => item.id === trackId);
		const order = track?.modules.flatMap((module) => module.lessonIds) ?? [];
		const pace = estimatePace(
			200,
			order.flatMap((id) => db.lessons.filter((lesson) => lesson.id === id)),
		);

		expect(pace.lessons).toBe(lessons);
		expect(pace.fewestSessions).toBeLessThanOrEqual(pace.mostSessions);
	});
});

/** Every ending that some mix of choices leads to. */
function reachableEndings(story: Story): Set<string> {
	const found = new Set<string>();
	const play = (steps: StoryStep[]) => {
		const scene = nextScene(story, steps);
		const state = storyState(story, steps);
		if (!scene) {
			found.add(endingFor(story, state).id);
			return;
		}
		const choices = openChoices(scene, state);
		expect(choices.length, scene.id).toBeGreaterThanOrEqual(2);
		for (const choice of choices) play([...steps, { scene, choice }]);
	};
	play([]);
	return found;
}

describe.each(db.stories)("story $id", (story) => {
	it("has every text in both languages", () => {
		const texts = [
			story.title,
			story.intro,
			...[...story.scenes, ...story.endings].flatMap(({ title, text }) => [
				title,
				text,
			]),
			...story.scenes.flatMap(({ choices }) =>
				choices.flatMap(({ label, outcome }) => [label, outcome]),
			),
		];

		expect(texts.every(isFilledIn)).toBe(true);
	});

	it("keeps the days in order and only uses flags an earlier choice leaves", () => {
		const flags = new Set<string>();
		let day = 0;
		for (const scene of story.scenes) {
			expect(scene.day, scene.id).toBeGreaterThanOrEqual(day);
			day = scene.day;
			if (scene.onlyIf) expect(flags, scene.id).toContain(scene.onlyIf);
			for (const { flag } of scene.choices) if (flag) flags.add(flag);
		}
		for (const { when } of story.endings) {
			for (const flag of when.anyFlag ?? []) expect(flags).toContain(flag);
		}
	});

	it("can reach every ending, always with a real choice to make", () => {
		expect([...reachableEndings(story)].sort()).toEqual(
			story.endings.map(({ id }) => id).sort(),
		);
	});
});
