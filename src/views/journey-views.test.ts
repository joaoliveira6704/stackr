import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Component } from "vue";
import ProgressNotices from "../components/ProgressNotices.vue";
import type { Locale } from "../i18n";
import { todayKey, weekStartOf } from "../lib/calendar";
import { PRESSURE_SECONDS } from "../lib/scam-challenge";
import type { Track } from "../lib/tracks";
import { useAuth } from "../lib/use-auth";
import { useProgressStore } from "../stores/progress";
import {
	arenaTrack,
	budgetCase,
	fixtureContent,
	foundationTrack,
	scamCase,
} from "../test/content-fixtures";
import { DEMO_PASSWORD, demoUser, fakeApi } from "../test/fake-api";
import { mountAt } from "../test/mount";
import CaseView from "./CaseView.vue";
import ChallengesView from "./ChallengesView.vue";
import DashboardView from "./DashboardView.vue";
import FinalView from "./FinalView.vue";
import LearnView from "./LearnView.vue";
import ProfileView from "./ProfileView.vue";

type Wrapper = Awaited<ReturnType<typeof mountAt>>["wrapper"];

const strategistTrack = { id: "strategist" as const, modules: [] };
const content = {
	...fixtureContent,
	tracks: [foundationTrack, arenaTrack, strategistTrack],
	scamCases: [scamCase("one"), scamCase("two", "legit")],
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
});

afterEach(() => {
	useAuth().signOut();
	localStorage.clear();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

async function open(
	path: string,
	view: Component,
	options: {
		track?: Track;
		locale?: Locale;
		props?: Record<string, unknown>;
		setUp?: (progress: ReturnType<typeof useProgressStore>) => void;
		otherUsers?: unknown[];
	} = {},
) {
	const { track = "foundation", locale = "en", props, setUp } = options;
	const users = [{ ...demoUser, track }, ...(options.otherUsers ?? [])];
	fakeApi({ ...content, users } as Parameters<typeof fakeApi>[0]);
	await useAuth().signIn(demoUser.email, DEMO_PASSWORD);
	const { wrapper, router } = await mountAt(path, view, locale, props);
	const progress = useProgressStore();
	progress.setTrack(track);
	setUp?.(progress);
	await flushPromises();
	return { wrapper, router, progress };
}

function button(wrapper: Wrapper, label: string) {
	const found = wrapper
		.findAll("button")
		.find((item) => item.text().includes(label));
	if (!found) throw new Error(`No button "${label}"`);
	return found;
}

async function answer(wrapper: Wrapper, picks: number[]) {
	for (const pick of picks) {
		await wrapper.findAll('input[type="radio"]')[pick].setValue();
		await button(wrapper, "Check").trigger("click");
		const next = wrapper
			.findAll("button")
			.find((item) => /Next|See result/.test(item.text()));
		await next?.trigger("click");
	}
	await flushPromises();
}

describe("CaseView", () => {
	const props = { caseId: budgetCase.id };
	const finishModule = (progress: ReturnType<typeof useProgressStore>) => {
		progress.completeLesson("budget-1");
		progress.completeLesson("budget-2");
	};
	const openCase = (setUp = finishModule, locale: Locale = "en") =>
		open(`/cases/${budgetCase.id}`, CaseView, { props, setUp, locale });

	it("stays closed until the lessons of its module are done", async () => {
		const { wrapper } = await openCase(() => {});

		expect(wrapper.text()).toContain("Finish the lessons of the module");
	});

	it("shows the situation before the questions, also in Portuguese", async () => {
		const { wrapper } = await openCase(finishModule, "pt-PT");

		expect(wrapper.text()).toContain("The fridge broke today (pt)");
		expect(wrapper.text()).toContain("Caso prático");
		expect(wrapper.find('input[type="radio"]').exists()).toBe(false);
	});

	it("pays when every decision is right", async () => {
		const { wrapper, progress } = await openCase();
		await button(wrapper, "Start").trigger("click");

		await answer(wrapper, [0, 0]);

		expect(wrapper.text()).toContain("Case solved!");
		expect(wrapper.text()).toContain("+25 XP");
		expect(progress.caseResults[budgetCase.id].firstTryRight).toBe(true);
	});

	it("can be tried again after one wrong decision, and pays less", async () => {
		const { wrapper } = await openCase();
		await button(wrapper, "Start").trigger("click");
		await answer(wrapper, [0, 1]);
		expect(wrapper.text()).toContain("Not yet");

		await button(wrapper, "Try again").trigger("click");
		await answer(wrapper, [0, 0]);

		expect(wrapper.text()).toContain("+10 XP");
	});
});

describe("ChallengesView", () => {
	async function play(locale: Locale = "en") {
		const opened = await open("/challenges", ChallengesView, { locale });
		await opened.wrapper.get("button.btn-primary").trigger("click");
		return opened;
	}
	const clueButtons = (wrapper: Wrapper) =>
		wrapper.findAll('button[aria-label^="Check: "]');

	it("counts down only until the first clue is opened", async () => {
		const { wrapper } = await play();
		await vi.advanceTimersByTimeAsync(10_000);
		expect(wrapper.get("[data-clock]").text()).toContain("50 s");

		await clueButtons(wrapper)[0].trigger("click");
		await vi.advanceTimersByTimeAsync(10_000);

		expect(wrapper.get("[data-clock]").text()).toContain(
			"You stopped the clock",
		);
	});

	it("takes nothing away when the time runs out", async () => {
		const { wrapper, progress } = await play();

		await vi.advanceTimersByTimeAsync((PRESSURE_SECONDS + 5) * 1000);

		expect(wrapper.text()).toContain("And you lost nothing.");
		expect(clueButtons(wrapper)).toHaveLength(3);
		expect(progress.scamResults).toEqual({});
	});

	it("only accepts an answer after two clues", async () => {
		const { wrapper } = await play();
		await wrapper.get('input[value="scam"]').setValue();
		expect(button(wrapper, "Answer").attributes("disabled")).toBeDefined();

		await clueButtons(wrapper)[0].trigger("click");
		expect(wrapper.text()).toContain("1 clue left to open.");
		await clueButtons(wrapper)[0].trigger("click");

		expect(button(wrapper, "Answer").attributes("disabled")).toBeUndefined();
	});

	it("says how much was kept and pays the same however long it took", async () => {
		const { wrapper, progress } = await play();
		await vi.advanceTimersByTimeAsync(300_000);
		while (clueButtons(wrapper).length) {
			await clueButtons(wrapper)[0].trigger("click");
		}
		await wrapper.get('input[value="scam"]').setValue();
		await button(wrapper, "Answer").trigger("click");

		expect(wrapper.text()).toContain("you kept your €500.00");
		expect(wrapper.text()).toContain("+15 XP");
		expect(progress.scamResults.one.solved).toBe(true);
	});

	it("brings a missed challenge back tomorrow", async () => {
		const { wrapper } = await play();
		await clueButtons(wrapper)[0].trigger("click");
		await clueButtons(wrapper)[0].trigger("click");
		await wrapper.get('input[value="legit"]').setValue();
		await button(wrapper, "Answer").trigger("click");
		await button(wrapper, "Back to challenges").trigger("click");

		expect(wrapper.get('[data-scam="one"]').text()).toContain("Back tomorrow");
	});

	it("speaks Portuguese", async () => {
		const { wrapper } = await play("pt-PT");

		expect(wrapper.text()).toContain("É burla ou não?");
	});
});

describe("FinalView", () => {
	const ready = (progress: ReturnType<typeof useProgressStore>) => {
		progress.addXp(1400);
		for (const id of ["budget-1", "budget-2", "fund-1"]) {
			progress.completeLesson(id);
		}
		progress.submitCase(budgetCase.id, true);
	};

	it("lists what is still missing", async () => {
		const { wrapper } = await open("/final", FinalView);

		expect(wrapper.text()).toContain("Reach level 5");
		expect(wrapper.text()).toContain("0/2");
		expect(wrapper.find("button.btn-primary").exists()).toBe(false);
	});

	it("gives a certificate with the name of the user", async () => {
		const { wrapper, progress } = await open("/final", FinalView, {
			setUp: ready,
		});
		await button(wrapper, "Start the challenge").trigger("click");

		await answer(wrapper, [0, 0, 0]);

		const certificate = wrapper.get("[data-certificate]").text();
		expect(certificate).toContain(demoUser.name);
		expect(certificate).toContain("Foundation");
		expect(progress.certificates.foundation).toBe(todayKey());
	});

	it("gives nothing below 80%, and can be tried again", async () => {
		const { wrapper, progress } = await open("/final", FinalView, {
			setUp: ready,
		});
		await button(wrapper, "Start the challenge").trigger("click");

		await answer(wrapper, [0, 0, 1]);

		expect(wrapper.text()).toContain("You got 2 of 3 right.");
		expect(progress.certificates).toEqual({});
		expect(button(wrapper, "Try again").exists()).toBe(true);
	});
});

describe("dashboard of each track", () => {
	it("shows a beginner the next lesson and the plain words", async () => {
		const { wrapper } = await open("/dashboard", DashboardView);

		expect(wrapper.get("[data-next-step]").text()).toContain("Lesson budget-1");
		expect(wrapper.text()).toContain("Plain words");
		expect(wrapper.text()).not.toContain("This week's ranking");
	});

	it("shows a Strategist the calculator", async () => {
		const { wrapper } = await open("/dashboard", DashboardView, {
			track: "strategist",
		});

		expect(wrapper.text()).toContain("Your money over time");
	});

	it("shows the Arena the warning signs and the ranking, with made up names", async () => {
		const rival = {
			...demoUser,
			id: "rival",
			name: "Real Name",
			email: "rival@example.com",
			track: "arena",
			progress: {
				weekStart: weekStartOf(todayKey()),
				weeklyXpByTrack: { arena: 70 },
			},
		};
		const { wrapper } = await open("/dashboard", DashboardView, {
			track: "arena",
			otherUsers: [rival],
			setUp: (progress) => progress.addXp(40),
		});

		expect(wrapper.text()).toContain("High, guaranteed profit");
		expect(wrapper.text()).toContain("70 XP");
		expect(wrapper.get("[data-me]").text()).toContain("40 XP");
		expect(wrapper.text()).not.toContain("Real Name");
	});

	it("says how many sessions the next level takes", async () => {
		const { wrapper } = await open("/dashboard", DashboardView);

		expect(wrapper.get("[data-pace]").text()).toBe(
			"You get there with about 3 lessons, in 2 sessions of ten minutes or 3 of five.",
		);
	});
});

describe("sessions left on the dashboard", () => {
	it("uses the singular for one lesson and one session", async () => {
		const { wrapper } = await open("/dashboard", DashboardView, {
			locale: "pt-PT",
			setUp: (progress) => progress.addXp(150),
		});

		expect(wrapper.get("[data-pace]").text()).toBe(
			"Chegas lá com cerca de 1 aula, em 1 sessão de dez minutos ou 1 de cinco.",
		);
	});
});

describe("LearnView after a change of track", () => {
	it("keeps the bought module and the free basics", async () => {
		const { wrapper } = await open("/learn", LearnView, {
			track: "arena",
			setUp: (progress) => {
				progress.addStacks(40);
				progress.unlockContent("fund", 40);
			},
		});

		const others = wrapper.get("[data-other-tracks]");
		expect(others.find('[data-module="fund"]').exists()).toBe(true);
		expect(others.find('[data-module="budget"]').exists()).toBe(true);
	});
});

describe("ProfileView", () => {
	it("lists every badge and how well new situations went", async () => {
		const { wrapper } = await open("/profile", ProfileView, {
			setUp: (progress) => {
				progress.submitCase("a", true);
				progress.submitCase("b", false);
			},
		});

		expect(wrapper.text()).toContain("Scam Detector");
		expect(wrapper.text()).toContain("50%");
	});

	it("turns the ranking on and off", async () => {
		const { wrapper, progress } = await open("/profile", ProfileView, {
			track: "arena",
		});
		const toggle = wrapper.get('[role="switch"]');
		expect(toggle.attributes("aria-checked")).toBe("true");

		await toggle.trigger("click");

		expect(toggle.attributes("aria-checked")).toBe("false");
		expect(progress.showRanking).toBe(false);
	});
});

describe("ProgressNotices", () => {
	it("announces a new badge until it is closed", async () => {
		const { wrapper } = await mountAt("/", ProgressNotices, "pt-PT");
		useProgressStore().unlockBadge("scamDetector");
		await flushPromises();
		expect(wrapper.get("[data-notice]").text()).toContain(
			"Novo badge: Detetor de Burlas",
		);

		await wrapper.get("[data-notice] button").trigger("click");

		expect(wrapper.find("[data-notice]").exists()).toBe(false);
	});
});
