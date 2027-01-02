import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Component } from "vue";
import type { Locale } from "../i18n";
import type { Track } from "../lib/tracks";
import { useAuth } from "../lib/use-auth";
import { useProgressStore } from "../stores/progress";
import { fixtureContent } from "../test/content-fixtures";
import { DEMO_PASSWORD, demoUser, fakeApi } from "../test/fake-api";
import { mountAt } from "../test/mount";
import { realContent } from "../test/real-content";
import DailyReviewView from "./DailyReviewView.vue";
import DashboardView from "./DashboardView.vue";
import DiagnosticView from "./DiagnosticView.vue";
import FinalView from "./FinalView.vue";
import QuizView from "./QuizView.vue";
import StoryView from "./StoryView.vue";

type Wrapper = Awaited<ReturnType<typeof mountAt>>["wrapper"];
type Content = Parameters<typeof fakeApi>[0];

afterEach(() => {
	useAuth().signOut();
	localStorage.clear();
	vi.unstubAllGlobals();
});

async function open(
	path: string,
	view: Component,
	options: {
		content?: Content;
		track?: Track;
		locale?: Locale;
		props?: Record<string, unknown>;
		setUp?: (progress: ReturnType<typeof useProgressStore>) => void;
	} = {},
) {
	const { track = "foundation", locale = "en" } = options;
	fakeApi({
		...(options.content ?? fixtureContent),
		users: [{ ...demoUser, track }],
	} as Content);
	await useAuth().signIn(demoUser.email, DEMO_PASSWORD);
	const { wrapper } = await mountAt(path, view, locale, options.props);
	const progress = useProgressStore();
	progress.setTrack(track);
	options.setUp?.(progress);
	await flushPromises();
	return { wrapper, progress };
}

async function press(wrapper: Wrapper, label: string) {
	const button = wrapper
		.findAll("button")
		.find((item) => item.text().includes(label));
	if (!button) throw new Error(`No button "${label}" in: ${wrapper.text()}`);
	await button.trigger("click");
	await flushPromises();
}

async function pick(wrapper: Wrapper, option: number) {
	await wrapper.findAll('input[type="radio"]')[option].setValue();
}

describe("DailyReviewView", () => {
	const threeLessons = (progress: ReturnType<typeof useProgressStore>) => {
		for (const id of ["budget-1", "budget-2", "fund-1"]) {
			progress.completeLesson(id);
		}
	};

	async function review(wrapper: Wrapper, picks: number[]) {
		for (const [index, option] of picks.entries()) {
			await pick(wrapper, option);
			await press(wrapper, "Check");
			await press(wrapper, index === picks.length - 1 ? "See result" : "Next");
		}
	}

	it("asks for more lessons first", async () => {
		const { wrapper } = await open("/review", DailyReviewView);

		expect(wrapper.find('input[type="radio"]').exists()).toBe(false);
		expect(wrapper.text()).toContain("Daily review");
	});

	it("pays for right answers and links the lesson that was missed", async () => {
		const { wrapper, progress } = await open("/review", DailyReviewView, {
			setUp: threeLessons,
		});

		await review(wrapper, [0, 1, 0]);

		expect(wrapper.text()).toContain("You got 2 of 3.");
		expect(wrapper.text()).toContain("+10 XP");
		expect(wrapper.find('a[href="/learn/budget-2"]').exists()).toBe(true);
		expect(wrapper.find('a[href="/learn/budget-1"]').exists()).toBe(false);
		expect(progress.studied?.minutes).toBe(1.5);
		expect(progress.streak).toBe(1);
	});

	it("is over for the day once done", async () => {
		const { wrapper } = await open("/review", DailyReviewView, {
			locale: "pt-PT",
			setUp: (progress) => {
				threeLessons(progress);
				progress.submitReview([]);
			},
		});

		expect(wrapper.find('input[type="radio"]').exists()).toBe(false);
		expect(wrapper.text()).toContain("Revisão do dia");
	});
});

describe("StoryView", () => {
	const story = realContent.stories[0];
	const content = { ...fixtureContent, stories: [story] } as Content;

	async function playFirstChoices(wrapper: Wrapper, goOn: string) {
		for (let turn = 0; turn < story.scenes.length; turn++) {
			if (wrapper.find("[data-ending]").exists()) return;
			await wrapper.get("[data-choice]").trigger("click");
			await press(wrapper, goOn);
		}
	}

	it("shows what a choice did before going on", async () => {
		const { wrapper } = await open("/story", StoryView, { content });
		await press(wrapper, "Start the month");
		const [scene] = story.scenes;

		await wrapper
			.get(`[data-choice="${scene.choices[0].id}"]`)
			.trigger("click");

		expect(wrapper.text()).toContain(scene.choices[0].outcome.en);
		expect(wrapper.text()).toContain("€535.00");
		expect(wrapper.find("[data-choice]").exists()).toBe(false);
	});

	it("moves on to the next scene and gets to an ending that pays", async () => {
		const { wrapper, progress } = await open("/story", StoryView, {
			content,
			locale: "pt-PT",
		});
		await press(wrapper, "Começar o mês");

		await playFirstChoices(wrapper, "Continuar");

		expect(wrapper.get("[data-ending]").text()).toContain("+40 XP");
		expect(progress.storyEndings[story.id]).toHaveLength(1);
		expect(progress.studied?.minutes).toBe(5);
	});

	it("starts clean when played again, and does not pay twice", async () => {
		const { wrapper, progress } = await open("/story", StoryView, { content });
		await press(wrapper, "Start the month");
		await playFirstChoices(wrapper, "Continue");
		const { xp } = progress;

		await press(wrapper, "Live the month again");
		expect(wrapper.text()).toContain("€1,000.00");
		await playFirstChoices(wrapper, "Continue");

		expect(wrapper.get("[data-ending]").text()).not.toContain("+40 XP");
		expect(progress.xp).toBe(xp);
	});

	it("shows an error when there is no story", async () => {
		const { wrapper } = await open("/story", StoryView);

		expect(wrapper.find('[role="alert"]').exists()).toBe(true);
	});
});

describe("the Strategist diagnostic", () => {
	const strategist = {
		content: realContent as unknown as Content,
		track: "strategist" as const,
	};

	it("corrects nothing, takes not knowing and saves the score", async () => {
		const { wrapper, progress } = await open(
			"/diagnostic",
			DiagnosticView,
			strategist,
		);
		await press(wrapper, "Start the diagnostic");
		const total = 10;
		for (let index = 0; index < total; index++) {
			expect(wrapper.text()).not.toContain("Correct");
			await press(wrapper, "I don't know yet");
		}

		expect(progress.diagnostics.strategist).toEqual({ before: 0, after: null });
		expect(wrapper.text()).toContain("+10 XP");
		expect(progress.studied?.minutes).toBe(5);
	});

	it("is closed after the first lesson and on other tracks", async () => {
		const started = await open("/diagnostic", DiagnosticView, {
			...strategist,
			setUp: (progress) => progress.completeLesson("strategist-growth-1"),
		});
		expect(started.wrapper.text()).toContain("before the first lesson");
		useAuth().signOut();

		const { wrapper } = await open("/diagnostic", DiagnosticView);
		expect(wrapper.text()).toContain("before the first lesson");
	});

	it("is offered on the dashboard only until it is done", async () => {
		const { wrapper, progress } = await open("/dashboard", DashboardView, {
			...strategist,
			locale: "pt-PT",
		});
		expect(wrapper.find('a[href="/diagnostic"]').exists()).toBe(true);

		progress.submitDiagnostic("strategist", 50);
		await flushPromises();

		expect(wrapper.find('a[href="/diagnostic"]').exists()).toBe(false);
	});

	it("is compared with the first final challenge, even a failed one", async () => {
		const track = realContent.tracks.find(({ id }) => id === "strategist");
		const lessonIds =
			track?.modules.flatMap((module) => module.lessonIds) ?? [];
		const { wrapper, progress } = await open("/final", FinalView, {
			...strategist,
			setUp: (store) => {
				store.addXp(5000);
				store.submitDiagnostic("strategist", 30);
				for (const id of lessonIds) store.completeLesson(id);
				for (const { id, trackId } of realContent.cases) {
					if (trackId === "strategist") store.submitCase(id, true);
				}
			},
		});
		await press(wrapper, "Start the challenge");
		for (let index = 0; index < lessonIds.length; index++) {
			await pick(wrapper, 0);
			await press(wrapper, "Check");
			await press(
				wrapper,
				index === lessonIds.length - 1 ? "See result" : "Next",
			);
		}

		expect(progress.diagnostics.strategist?.after).toEqual(expect.any(Number));
		expect(wrapper.find("[data-comparison]").exists()).toBe(true);
	});
});

describe("the mission after a quiz", () => {
	const lessonId = "foundation-budget-1";

	async function pass(done: string[] = []) {
		const { wrapper } = await open(`/learn/${lessonId}/quiz`, QuizView, {
			content: realContent as unknown as Content,
			props: { lessonId },
			setUp: (progress) => {
				progress.markLessonRead(lessonId);
				for (const id of done) progress.completeMission(id);
			},
		});
		const quiz = realContent.quizzes.find((item) => item.lessonId === lessonId);
		const questions = quiz?.questions ?? [];
		for (const [index, question] of questions.entries()) {
			const right = question.options.findIndex(
				({ id }) => id === question.correctOptionId,
			);
			await pick(wrapper, right);
			await press(wrapper, "Check");
			await press(
				wrapper,
				index === questions.length - 1 ? "See result" : "Next",
			);
		}
		return wrapper;
	}

	it("points at a step with the user's own money", async () => {
		const wrapper = await pass();

		expect(
			wrapper.get("[data-mission]").find('a[href="/budget"]').exists(),
		).toBe(true);
		expect(wrapper.find("[data-mascot]").exists()).toBe(true);
	});

	it("is gone once the missions of the lesson are done", async () => {
		const wrapper = await pass(["income", "expenses"]);

		expect(wrapper.find("[data-mission]").exists()).toBe(false);
	});
});
