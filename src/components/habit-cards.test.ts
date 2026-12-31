import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Component } from "vue";
import type { Locale } from "../i18n";
import { todayKey } from "../lib/calendar";
import { AppError } from "../lib/errors";
import * as shareImages from "../lib/share-image";
import { useProgressStore } from "../stores/progress";
import { mountAt } from "../test/mount";
import DailyGoalCard from "./DailyGoalCard.vue";
import DailyReviewCard from "./DailyReviewCard.vue";
import DiagnosticComparison from "./DiagnosticComparison.vue";
import MascotSays from "./MascotSays.vue";
import MascotSettings from "./MascotSettings.vue";
import ShareButton from "./ShareButton.vue";
import StoryCard from "./StoryCard.vue";

afterEach(() => {
	vi.restoreAllMocks();
});

async function show(
	component: Component,
	props: Record<string, unknown> = {},
	locale: Locale = "en",
) {
	const { wrapper } = await mountAt("/", component, locale, props);
	return { wrapper, progress: useProgressStore() };
}

describe("MascotSays", () => {
	it("changes its words with the voice the user picked", async () => {
		const { wrapper, progress } = await show(MascotSays, {
			moment: "quizFailed",
		});
		expect(wrapper.text()).toContain("It happens to everyone.");

		progress.setMascotVoice("teasing");
		await flushPromises();

		expect(wrapper.text()).toContain("The quiz won this one.");
	});

	it("says how long the streak is", async () => {
		const { wrapper, progress } = await show(
			MascotSays,
			{ moment: "keepStreak" },
			"pt-PT",
		);
		progress.streak = 12;
		await flushPromises();

		expect(wrapper.text()).toContain("12");
		expect(wrapper.text()).toContain("Tostão");
	});

	it("leaves the screen when the user asks for quiet", async () => {
		const { wrapper, progress } = await show(MascotSays, { moment: "welcome" });
		progress.setMascotVoice("quiet");
		await flushPromises();

		expect(wrapper.find("[data-mascot]").exists()).toBe(false);
	});
});

describe("MascotSettings", () => {
	it("saves the voice and shows what is picked", async () => {
		const { wrapper, progress } = await show(MascotSettings);
		const quiet = wrapper.findAll("button")[2];

		await quiet.trigger("click");

		expect(progress.mascotVoice).toBe("quiet");
		expect(quiet.attributes("aria-pressed")).toBe("true");
		expect(wrapper.text()).toContain("stays off the other screens");
	});
});

describe("DailyGoalCard", () => {
	it("shows the minutes of today against the goal", async () => {
		const { wrapper, progress } = await show(DailyGoalCard);
		progress.logStudy(3.5);
		await flushPromises();

		expect(wrapper.text()).toContain("3.5 of 5 minutes");
		expect(wrapper.text()).not.toContain("Done for today");

		progress.logStudy(2);
		await flushPromises();
		expect(wrapper.text()).toContain("Done for today");
	});

	it("lets the user aim for more", async () => {
		const { wrapper, progress } = await show(DailyGoalCard, {}, "pt-PT");

		await wrapper.findAll("button")[1].trigger("click");

		expect(progress.dailyGoal).toBe(10);
		expect(wrapper.text()).toContain("0 de 10 minutos");
	});

	it("counts the saved days, also with none left", async () => {
		const { wrapper, progress } = await show(DailyGoalCard);
		expect(wrapper.text()).toContain("1 day off saved");

		progress.savedDays = 0;
		await flushPromises();

		expect(wrapper.text()).toContain("No days off saved");
	});
});

describe("DailyReviewCard", () => {
	it("opens after three lessons and closes for the day when done", async () => {
		const { wrapper, progress } = await show(DailyReviewCard);
		expect(wrapper.find('a[href="/review"]').exists()).toBe(false);

		for (const id of ["a", "b", "c"]) progress.completeLesson(id);
		await flushPromises();
		expect(wrapper.find('a[href="/review"]').exists()).toBe(true);

		progress.reviewedOn = todayKey();
		await flushPromises();
		expect(wrapper.find('a[href="/review"]').exists()).toBe(false);
		expect(wrapper.text()).toContain("Three more tomorrow");
	});
});

describe("DiagnosticComparison", () => {
	it.each([
		[40, 90, "You went up 50 percentage points."],
		[90, 90, "You already knew a lot"],
		[40, 30, "No change yet."],
	])("compares %i with %i", async (before, after, text) => {
		const { wrapper } = await show(DiagnosticComparison, {
			result: { before, after },
		});

		expect(wrapper.text()).toContain(text);
	});

	it.each([
		undefined,
		{ before: 40, after: null },
	])("draws nothing until both scores exist", async (result) => {
		const { wrapper } = await show(DiagnosticComparison, { result });

		expect(wrapper.find("[data-comparison]").exists()).toBe(false);
	});
});

describe("StoryCard", () => {
	it("counts the endings already seen", async () => {
		const { wrapper, progress } = await show(StoryCard);
		expect(wrapper.text()).toContain("Start the month");

		progress.finishStory("month", "good");
		await flushPromises();

		expect(wrapper.text()).toContain("You have seen 1 ending.");
		expect(wrapper.text()).toContain("Live the month again");
	});
});

describe("ShareButton", () => {
	const props = {
		card: { label: "Novo badge", title: "Fundo Sólido", detail: "Detalhe" },
		fileName: "badge.png",
		label: "Partilhar",
	};

	it("draws the card in the language of the user and shares it", async () => {
		const image = new Blob();
		const create = vi
			.spyOn(shareImages, "createShareImage")
			.mockResolvedValue(image);
		const share = vi.spyOn(shareImages, "shareImage").mockResolvedValue();
		const { wrapper } = await show(ShareButton, props, "pt-PT");

		await wrapper.get("button").trigger("click");
		await flushPromises();

		expect(create.mock.calls[0][0]).toMatchObject(props.card);
		expect(create.mock.calls[0][0].tagline).toContain("dinheiro");
		expect(share).toHaveBeenCalledWith(image, "badge.png");
	});

	it("says so when the picture fails, and can be tried again", async () => {
		vi.spyOn(shareImages, "createShareImage").mockRejectedValue(
			new AppError("imageNotCreated"),
		);
		const { wrapper } = await show(ShareButton, props);

		await wrapper.get("button").trigger("click");
		await flushPromises();

		expect(wrapper.get('[role="alert"]').text()).not.toBe("");
		expect(wrapper.get("button").attributes("disabled")).toBeUndefined();
	});
});
