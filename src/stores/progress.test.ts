import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { MODULE_REWARD, ONE_OFF_STACKS_PROFIT } from "../lib/rewards";
import { shopItemId } from "../lib/shop";
import {
	answersFor,
	FUND_PRICE,
	foundationTrack,
	quizzes,
} from "../test/content-fixtures";
import {
	emptyProgress,
	type ProgressSnapshot,
	useProgressStore,
} from "./progress";

beforeEach(() => {
	setActivePinia(createPinia());
});

describe("progress store", () => {
	it("starts empty for a new user", () => {
		const progress = useProgressStore();

		expect(progress.track).toBeNull();
		expect(progress.onboardingDone).toBe(false);
		expect(progress.xp).toBe(0);
		expect(progress.stacks).toBe(0);
		expect(progress.level.level).toBe(1);
		expect(progress.completedLessons).toEqual([]);
	});

	it("marks onboarding as done", () => {
		const progress = useProgressStore();

		progress.completeOnboarding();

		expect(progress.onboardingDone).toBe(true);
	});
});

describe("XP", () => {
	it("adds XP to both the total and the weekly count", () => {
		const progress = useProgressStore();

		progress.addXp(30);
		progress.addXp(10);

		expect(progress.xp).toBe(40);
		expect(progress.weeklyXp).toBe(40);
	});

	it("raises the level as soon as XP reaches the next threshold", () => {
		const progress = useProgressStore();

		progress.addXp(200);

		expect(progress.level.id).toBe("apprentice");
	});

	it("clears the weekly count on a new week but keeps the total", () => {
		const progress = useProgressStore();
		progress.addXp(120);

		progress.resetWeek();

		expect(progress.weeklyXp).toBe(0);
		expect(progress.xp).toBe(120);
	});

	it("refuses negative XP and leaves the total unchanged", () => {
		const progress = useProgressStore();
		progress.addXp(50);

		expect(() => progress.addXp(-10)).toThrow("XP must be");
		expect(progress.xp).toBe(50);
	});
});

describe("Stacks", () => {
	it("adds and spends Stacks", () => {
		const progress = useProgressStore();

		progress.addStacks(50);
		progress.spendStacks(30);

		expect(progress.stacks).toBe(20);
	});

	it("allows spending the whole balance down to zero", () => {
		const progress = useProgressStore();
		progress.addStacks(30);

		progress.spendStacks(30);

		expect(progress.stacks).toBe(0);
	});

	it("refuses to spend more than the balance and explains why", () => {
		const progress = useProgressStore();
		progress.addStacks(20);

		expect(() => progress.spendStacks(30)).toThrow("notEnoughStacks");
		expect(progress.stacks).toBe(20);
	});

	it("refuses negative and fractional amounts", () => {
		const progress = useProgressStore();
		progress.addStacks(10);

		expect(() => progress.addStacks(-5)).toThrow("Stacks must be");
		expect(() => progress.spendStacks(2.5)).toThrow("Stacks must be");
		expect(progress.stacks).toBe(10);
	});

	it("handles very large balances without losing precision", () => {
		const progress = useProgressStore();

		progress.addStacks(1_000_000_000);
		progress.spendStacks(1);

		expect(progress.stacks).toBe(999_999_999);
	});
});

describe("unlockContent", () => {
	it("charges the cost and marks the content as unlocked", () => {
		const progress = useProgressStore();
		progress.addStacks(60);

		progress.unlockContent("bonus-quiz-1", 30);

		expect(progress.stacks).toBe(30);
		expect(progress.unlockedContent).toEqual(["bonus-quiz-1"]);
	});

	it("does not charge twice for content already unlocked", () => {
		const progress = useProgressStore();
		progress.addStacks(60);

		progress.unlockContent("bonus-quiz-1", 30);
		progress.unlockContent("bonus-quiz-1", 30);

		expect(progress.stacks).toBe(30);
		expect(progress.unlockedContent).toEqual(["bonus-quiz-1"]);
	});

	it("leaves the content locked when the balance is too low", () => {
		const progress = useProgressStore();
		progress.addStacks(10);

		expect(() => progress.unlockContent("extra-lesson-1", 50)).toThrow(
			"notEnoughStacks",
		);
		expect(progress.unlockedContent).toEqual([]);
		expect(progress.stacks).toBe(10);
	});
});

describe("lessons and reviews", () => {
	it("records a completed lesson only once", () => {
		const progress = useProgressStore();

		progress.completeLesson("budget-1");
		progress.completeLesson("budget-1");

		expect(progress.completedLessons).toEqual(["budget-1"]);
	});

	it("counts quiz attempts per lesson", () => {
		const progress = useProgressStore();

		progress.registerAttempt("budget-1");
		progress.registerAttempt("budget-1");
		progress.registerAttempt("budget-2");

		expect(progress.quizAttempts).toEqual({ "budget-1": 2, "budget-2": 1 });
	});

	it("adds a lesson to review once and clears it after", () => {
		const progress = useProgressStore();

		progress.requireReview("budget-1");
		progress.requireReview("budget-1");
		expect(progress.lessonsToReview).toEqual(["budget-1"]);

		progress.clearReview("budget-1");
		expect(progress.lessonsToReview).toEqual([]);
	});
});

describe("badges", () => {
	it("unlocks a badge only once", () => {
		const progress = useProgressStore();

		progress.unlockBadge("unstoppable");
		progress.unlockBadge("unstoppable");

		expect(progress.badges).toEqual(["unstoppable"]);
	});
});

describe("submitQuiz", () => {
	const quiz = quizzes[0];
	const ALL_RIGHT = ["a", "a", "a", "a", "a"];
	const FAILING = ["a", "b", "a", "b", "b"];

	function submit(picks: string[]) {
		return useProgressStore().submitQuiz(
			quiz.lessonId,
			quiz.questions,
			answersFor(quiz, picks),
		);
	}

	it("completes the lesson and pays the first try reward on a pass", () => {
		const outcome = submit(ALL_RIGHT);
		const progress = useProgressStore();

		expect(outcome.score.passed).toBe(true);
		expect(outcome.firstCompletion).toBe(true);
		expect(outcome.reward).toEqual({ xp: 100, stacks: 25 });
		expect(progress.completedLessons).toEqual([quiz.lessonId]);
		expect(progress.xp).toBe(100);
		expect(progress.stacks).toBe(25);
	});

	it("marks the lesson for review with the missed sections on a fail, and pays nothing", () => {
		const outcome = submit(FAILING);
		const progress = useProgressStore();

		expect(outcome.reward).toEqual({ xp: 0, stacks: 0 });
		expect(progress.lessonsToReview).toEqual([quiz.lessonId]);
		expect(progress.sectionsToReview[quiz.lessonId]).toEqual([
			"first",
			"second",
		]);
		expect(progress.completedLessons).toEqual([]);
		expect(progress.xp).toBe(0);
	});

	it("pays the review bonus and clears the review once the user passes", () => {
		submit(FAILING);
		const outcome = submit(ALL_RIGHT);
		const progress = useProgressStore();

		expect(outcome.reward).toEqual({ xp: 50 + 30 + 15, stacks: 15 });
		expect(progress.lessonsToReview).toEqual([]);
		expect(progress.sectionsToReview[quiz.lessonId]).toBeUndefined();
	});

	it("pays nothing for passing a finished lesson again", () => {
		submit(ALL_RIGHT);
		const again = submit(ALL_RIGHT);

		expect(again.firstCompletion).toBe(false);
		expect(again.reward).toEqual({ xp: 0, stacks: 0 });
		expect(useProgressStore().xp).toBe(100);
	});

	it("never takes a finished lesson away when a retake fails", () => {
		submit(ALL_RIGHT);
		submit(FAILING);
		const progress = useProgressStore();

		expect(progress.completedLessons).toEqual([quiz.lessonId]);
		expect(progress.lessonsToReview).toEqual([]);
	});

	it("counts every attempt and keeps the best score", () => {
		submit(FAILING);
		submit(ALL_RIGHT);
		submit(FAILING);
		const progress = useProgressStore();

		expect(progress.quizAttempts[quiz.lessonId]).toBe(3);
		expect(progress.quizResults[quiz.lessonId]).toBe(100);
	});
});

describe("module bonus", () => {
	const [budgetModule] = foundationTrack.modules;
	const ALL_RIGHT = ["a", "a", "a", "a", "a"];
	const place = {
		kind: "module" as const,
		moduleId: budgetModule.id,
		lessonIds: budgetModule.lessonIds,
	};

	function pass(lessonId: string) {
		const quiz = quizzes.find((item) => item.lessonId === lessonId);
		if (!quiz) throw new Error(`No quiz for ${lessonId}`);
		return useProgressStore().submitQuiz(
			lessonId,
			quiz.questions,
			answersFor(quiz, ALL_RIGHT),
			place,
		);
	}

	it("pays nothing extra while lessons of the module are still open", () => {
		const outcome = pass("budget-1");

		expect(outcome.moduleReward).toBeNull();
		expect(useProgressStore().completedModules).toEqual([]);
	});

	it("pays the bonus when the last lesson of the module is passed", () => {
		pass("budget-1");
		const stacksBefore = useProgressStore().stacks;
		const outcome = pass("budget-2");
		const progress = useProgressStore();

		expect(outcome.moduleReward).toEqual(MODULE_REWARD);
		expect(progress.completedModules).toEqual([budgetModule.id]);
		expect(progress.stacks).toBe(
			stacksBefore + outcome.reward.stacks + MODULE_REWARD.stacks,
		);
	});

	it("pays the bonus only once, even when the last lesson is passed again", () => {
		pass("budget-1");
		pass("budget-2");
		const xpBefore = useProgressStore().xp;

		const again = pass("budget-2");

		expect(again.moduleReward).toBeNull();
		expect(useProgressStore().xp).toBe(xpBefore);
	});
});

describe("one-off lessons", () => {
	const quiz = quizzes[0];
	const ALL_RIGHT = ["a", "a", "a", "a", "a"];

	function passOneOff(price: number) {
		return useProgressStore().submitQuiz(
			quiz.lessonId,
			quiz.questions,
			answersFor(quiz, ALL_RIGHT),
			{ kind: "oneOff", price },
		);
	}

	it("pays back more Stacks than the price on the first pass", () => {
		const outcome = passOneOff(30);

		expect(outcome.reward.stacks).toBe(30 + ONE_OFF_STACKS_PROFIT);
		expect(outcome.reward.stacks).toBeGreaterThan(30);
		expect(outcome.moduleReward).toBeNull();
	});

	it("pays the same XP as a core lesson", () => {
		expect(passOneOff(30).reward.xp).toBe(100);
	});

	it("pays nothing when the one-off lesson is passed again", () => {
		passOneOff(30);

		expect(passOneOff(30).reward).toEqual({ xp: 0, stacks: 0 });
	});

	it("leaves the buyer with more Stacks than before after buying and passing", () => {
		const progress = useProgressStore();
		progress.addStacks(FUND_PRICE);

		progress.unlockContent("extra-energy", FUND_PRICE);
		passOneOff(FUND_PRICE);

		expect(progress.stacks).toBe(FUND_PRICE + ONE_OFF_STACKS_PROFIT);
	});
});

describe("snapshot, load and reset", () => {
	it("restores exactly what was saved", () => {
		const progress = useProgressStore();
		progress.addXp(120);
		progress.addStacks(30);
		progress.completeLesson("budget-1");
		progress.unlockContent("fund", 0);
		progress.completedModules.push("budget");
		const saved = progress.snapshot();

		setActivePinia(createPinia());
		const restored = useProgressStore();
		restored.load(saved);

		expect(restored.snapshot()).toEqual(saved);
		expect(restored.level.id).toBe("beginner");
	});

	it("fills in fields missing from older saved progress", () => {
		const progress = useProgressStore();

		progress.load({ xp: 250 } as never);

		expect(progress.xp).toBe(250);
		expect(progress.completedLessons).toEqual([]);
		expect(progress.sectionsToReview).toEqual({});
		expect(progress.completedModules).toEqual([]);
	});

	it("clears everything on reset, for the next person to sign in", () => {
		const progress = useProgressStore();
		progress.setTrack("arena");
		progress.addXp(500);

		progress.reset();

		expect(progress.snapshot()).toEqual(emptyProgress());
		expect(progress.track).toBeNull();
	});
});

describe("reading the lesson before the quiz", () => {
	const quiz = quizzes[0];

	it("keeps the quiz closed until the lesson is read", () => {
		const progress = useProgressStore();

		expect(progress.canTakeQuiz(quiz.lessonId)).toBe(false);
		progress.markLessonRead(quiz.lessonId);
		expect(progress.canTakeQuiz(quiz.lessonId)).toBe(true);
	});

	it("closes the quiz again after a fail, so the lesson is read once more", () => {
		const progress = useProgressStore();
		progress.markLessonRead(quiz.lessonId);

		progress.submitQuiz(quiz.lessonId, quiz.questions, answersFor(quiz, ["b"]));

		expect(progress.canTakeQuiz(quiz.lessonId)).toBe(false);
	});

	it("keeps the quiz open after a pass", () => {
		const progress = useProgressStore();
		progress.markLessonRead(quiz.lessonId);

		progress.submitQuiz(
			quiz.lessonId,
			quiz.questions,
			answersFor(quiz, ["a", "a", "a", "a", "a"]),
		);

		expect(progress.canTakeQuiz(quiz.lessonId)).toBe(true);
	});

	it("remembers read lessons in the saved progress", () => {
		const progress = useProgressStore();
		progress.markLessonRead(quiz.lessonId);

		expect(progress.snapshot().lessonsRead).toEqual([quiz.lessonId]);
	});
});

describe("shop cosmetics", () => {
	it("starts with the default look and nothing in use", () => {
		expect(useProgressStore().equipped).toEqual({
			avatar: null,
			colourTheme: null,
		});
	});

	it("puts on a colour theme the user bought", () => {
		const progress = useProgressStore();
		progress.addStacks(100);
		progress.unlockContent(shopItemId("colourTheme", "sunset"), 80);

		progress.equip("colourTheme", "sunset");

		expect(progress.equipped.colourTheme).toBe("sunset");
		expect(progress.stacks).toBe(20);
	});

	it("refuses to put on an item that was never bought and changes nothing", () => {
		const progress = useProgressStore();

		expect(() => progress.equip("avatar", "prism")).toThrow("itemNotOwned");
		expect(progress.equipped.avatar).toBeNull();
	});

	it("does not count an avatar as a colour theme", () => {
		const progress = useProgressStore();
		progress.addStacks(100);
		progress.unlockContent(shopItemId("avatar", "grape"), 30);

		expect(() => progress.equip("colourTheme", "grape")).toThrow(
			"itemNotOwned",
		);
	});

	it("goes back to the default look when the item is taken off", () => {
		const progress = useProgressStore();
		progress.addStacks(100);
		progress.unlockContent(shopItemId("avatar", "grape"), 30);
		progress.equip("avatar", "grape");

		progress.equip("avatar", null);

		expect(progress.equipped.avatar).toBeNull();
	});

	it("saves what is in use and loads it back", () => {
		const progress = useProgressStore();
		progress.addStacks(100);
		progress.unlockContent(shopItemId("avatar", "duo"), 40);
		progress.equip("avatar", "duo");
		const saved = progress.snapshot();

		progress.reset();
		progress.load(saved);

		expect(progress.equipped.avatar).toBe("duo");
		expect(progress.unlockedContent).toContain("avatar:duo");
	});

	it("loads a record saved before the shop existed with the default look", () => {
		const progress = useProgressStore();
		const { equipped: _missing, ...older } = emptyProgress();

		progress.load({ ...older, stacks: 12 } as ProgressSnapshot);

		expect(progress.stacks).toBe(12);
		expect(progress.equipped).toEqual({ avatar: null, colourTheme: null });
	});
});

describe("loading cosmetics that left the shop", () => {
	it("falls back to the default look for a theme or icon the shop no longer sells", () => {
		const progress = useProgressStore();
		const saved = emptyProgress();

		progress.load({
			...saved,
			equipped: { avatar: "unicorn", colourTheme: "ocean" },
		} as unknown as ProgressSnapshot);

		expect(progress.equipped).toEqual({ avatar: null, colourTheme: null });
	});

	it("keeps a theme and icon the shop still sells", () => {
		const progress = useProgressStore();

		progress.load({
			...emptyProgress(),
			equipped: { avatar: "prism", colourTheme: "aurora" },
		});

		expect(progress.equipped).toEqual({
			avatar: "prism",
			colourTheme: "aurora",
		});
	});
});

describe("days in a row", () => {
	it("pays once a day, however much the user does", () => {
		const progress = useProgressStore();

		progress.logActivity("2026-12-30");
		progress.logActivity("2026-12-30");

		expect(progress.streak).toBe(1);
		expect(progress.xp).toBe(5);
		expect(progress.stacks).toBe(5);
		expect(progress.notices).toHaveLength(1);
	});

	it("grows the next day and starts over when no saved day is left", () => {
		const progress = useProgressStore();
		progress.logActivity("2026-12-28");
		progress.logActivity("2026-12-29");
		expect(progress.streak).toBe(2);
		progress.savedDays = 0;

		progress.logActivity("2026-12-31");

		expect(progress.streak).toBe(1);
	});

	it("drops to zero on opening the app when no saved day is left", () => {
		const progress = useProgressStore();
		progress.savedDays = 0;
		progress.logActivity("2026-12-28");

		progress.catchUp("2026-12-29");
		expect(progress.streak).toBe(1);
		progress.catchUp("2026-12-30");
		expect(progress.streak).toBe(0);
	});

	it("adds the bonus of the streak to a passed lesson", () => {
		const progress = useProgressStore();
		for (const day of ["28", "29", "30"])
			progress.logActivity(`2026-12-${day}`);
		const [quiz] = quizzes;

		const outcome = progress.submitQuiz(
			quiz.lessonId,
			quiz.questions,
			answersFor(quiz, ["a", "a", "a", "a", "a"]),
		);

		// 10% of 30 + 50 + 20.
		expect(outcome.streakBonusXp).toBe(10);
		expect(progress.xp).toBe(3 * 5 + 100 + 10);
	});
});

describe("a new week", () => {
	it("clears only the weekly XP", () => {
		const progress = useProgressStore();
		progress.setTrack("foundation");
		progress.logActivity("2026-12-30");
		progress.addXp(200);
		progress.addStacks(60);
		progress.unlockContent("fund", FUND_PRICE);
		progress.completeLesson("budget-1");
		progress.unlockBadge("budgetRule");
		const before = progress.snapshot();

		progress.resetWeek();

		expect(progress.snapshot()).toEqual({
			...before,
			weeklyXp: 0,
			weeklyXpByTrack: {},
		});
	});

	it("starts on Monday and not before", () => {
		const progress = useProgressStore();
		progress.startWeek("2026-12-28");
		progress.weeklyXp = 80;

		progress.startWeek("2027-01-03");
		expect(progress.weeklyXp).toBe(80);
		progress.startWeek("2027-01-04");
		expect(progress.weeklyXp).toBe(0);
	});
});

describe("practical cases", () => {
	it("pay more on the first try", () => {
		const progress = useProgressStore();

		expect(progress.submitCase("one", true)).toEqual({ xp: 25, stacks: 10 });
		expect(progress.submitCase("two", false)).toEqual({ xp: 0, stacks: 0 });
		expect(progress.submitCase("two", true)).toEqual({ xp: 10, stacks: 5 });
		expect(progress.caseResults.two).toEqual({
			firstTryRight: false,
			solved: true,
		});
	});

	it("pay only once and stay solved after a wrong repeat", () => {
		const progress = useProgressStore();
		progress.submitCase("one", true);

		expect(progress.submitCase("one", true).xp).toBe(0);
		progress.submitCase("one", false);

		expect(progress.caseResults.one.solved).toBe(true);
		expect(progress.xp).toBe(25);
	});
});

describe("scam challenges", () => {
	const answer = { caseId: "a", right: true, sawAllClues: true };

	it("pay more when every clue was checked", () => {
		const progress = useProgressStore();

		expect(progress.submitScam(answer, "2026-12-29")).toBe(15);
		expect(
			progress.submitScam(
				{ caseId: "b", right: true, sawAllClues: false },
				"2026-12-30",
			),
		).toBe(10);
	});

	it("pay only for the first answer of the day, but all of them count", () => {
		const progress = useProgressStore();
		progress.submitScam(answer, "2026-12-30");

		expect(progress.submitScam({ ...answer, caseId: "b" }, "2026-12-30")).toBe(
			0,
		);
		expect(progress.scamResults.b.solved).toBe(true);
	});

	it("pay nothing for a guess after a wrong answer on the same day", () => {
		const progress = useProgressStore();
		progress.submitScam({ ...answer, right: false }, "2026-12-30");

		expect(progress.submitScam({ ...answer, caseId: "b" }, "2026-12-30")).toBe(
			0,
		);
		expect(progress.xp).toBe(0);
	});

	it("give the badge after ten are solved", () => {
		const progress = useProgressStore();
		for (let index = 0; index < 10; index++) {
			expect(progress.badges).not.toContain("scamDetector");
			progress.submitScam({ ...answer, caseId: `s${index}` }, "2026-12-30");
		}

		expect(progress.badges).toContain("scamDetector");
	});
});

describe("the final challenge", () => {
	it("pays and gives the certificate once", () => {
		const progress = useProgressStore();

		expect(progress.finishTrack("strategist", "2026-12-30").xp).toBe(100);
		expect(progress.finishTrack("strategist", "2026-12-31").xp).toBe(0);
		expect(progress.certificates.strategist).toBe("2026-12-30");
		expect(progress.badges).toContain("prudentInvestor");
	});
});

// The scenario from the review of the GDD: buy something, change track, then
// repeat a quiz.
describe("changing track after a purchase", () => {
	function buyThenMove() {
		const progress = useProgressStore();
		progress.setTrack("foundation");
		const [quiz] = quizzes;
		const pass = () =>
			progress.submitQuiz(
				quiz.lessonId,
				quiz.questions,
				answersFor(quiz, ["a", "a", "a", "a", "a"]),
			);
		pass();
		progress.addStacks(50);
		progress.unlockContent("fund", FUND_PRICE);
		const before = progress.snapshot();
		progress.setTrack("arena");
		return { progress, before, pass };
	}

	it("changes nothing that was earned or bought", () => {
		const { progress, before } = buyThenMove();

		expect(progress.snapshot()).toEqual(before);
		expect(progress.stacks).toBe(25 + 50 - FUND_PRICE);
		expect(progress.unlockedContent).toEqual(["fund"]);
	});

	it("pays nothing for repeating a passed quiz, on the balance or the ranking", () => {
		const { progress, before, pass } = buyThenMove();

		const outcome = pass();

		expect(outcome.reward).toEqual({ xp: 0, stacks: 0 });
		expect(progress.stacks).toBe(before.stacks);
		expect(progress.weeklyXp).toBe(before.weeklyXp);
		expect(progress.weeklyXpByTrack.arena ?? 0).toBe(0);
	});

	it("counts XP for the ranking of the track it was earned on", () => {
		const { progress } = buyThenMove();

		progress.addXp(30);

		expect(progress.weeklyXpByTrack).toEqual({ foundation: 100, arena: 30 });
	});
});

describe("saved days", () => {
	it("keeps the streak over one missed day and says so once", () => {
		const progress = useProgressStore();
		progress.logStudy(2, "2026-12-07");
		progress.logStudy(2, "2026-12-08");

		progress.updateStreak("2026-12-10");
		progress.updateStreak("2026-12-10");

		expect(progress.streak).toBe(2);
		expect(progress.savedDays).toBe(0);
		expect(progress.protectedOn).toBe("2026-12-10");
		expect(
			progress.notices.filter(({ kind }) => kind === "protected"),
		).toHaveLength(1);
	});

	it("goes on counting from the protected streak", () => {
		const progress = useProgressStore();
		progress.logStudy(2, "2026-12-08");

		progress.logStudy(2, "2026-12-10");

		expect(progress.streak).toBe(2);
	});

	it("earns another saved day after seven days in a row", () => {
		const progress = useProgressStore();
		for (let day = 1; day <= 7; day++) {
			progress.logStudy(2, `2026-12-0${day}`);
		}

		expect(progress.savedDays).toBe(2);
	});
});

describe("the daily goal", () => {
	it("adds up the minutes of the day", () => {
		const progress = useProgressStore();
		progress.setDailyGoal(10);
		progress.logStudy(2, "2026-12-10");
		progress.logStudy(1.5, "2026-12-10");

		expect(progress.dailyGoal).toBe(10);
		expect(progress.studied).toEqual({ day: "2026-12-10", minutes: 3.5 });
	});
});

describe("the daily review", () => {
	it("pays for right answers, once a day", () => {
		const progress = useProgressStore();
		const answers = [
			{ lessonId: "a", right: true },
			{ lessonId: "b", right: false },
		];

		expect(progress.submitReview(answers, "2026-12-10")).toEqual({
			xp: 5,
			stacks: 0,
		});
		expect(progress.submitReview(answers, "2026-12-10").xp).toBe(0);
		expect(progress.submitReview(answers, "2026-12-11").xp).toBe(5);
		expect(progress.reviewLog.b).toEqual({
			on: "2026-12-11",
			right: false,
			times: 2,
		});
	});
});

describe("rewards that are paid once", () => {
	it("pays a mission the first time", () => {
		const progress = useProgressStore();

		expect(progress.completeMission("income")).toEqual({ xp: 15, stacks: 10 });
		expect(progress.completeMission("income")).toEqual({ xp: 0, stacks: 0 });
		expect(progress.stacks).toBe(10);
	});

	it("pays the first ending of a story in full and new ones a little", () => {
		const progress = useProgressStore();

		expect(progress.finishStory("month", "good")).toEqual({
			xp: 40,
			stacks: 15,
		});
		expect(progress.finishStory("month", "good").xp).toBe(0);
		expect(progress.finishStory("month", "bad")).toEqual({ xp: 10, stacks: 0 });
		expect(progress.storyEndings.month).toEqual(["good", "bad"]);
	});

	it("never replaces the first diagnostic, nor its final score", () => {
		const progress = useProgressStore();

		expect(progress.submitDiagnostic("strategist", 40).xp).toBe(10);
		expect(progress.submitDiagnostic("strategist", 90).xp).toBe(0);
		progress.closeDiagnostic("strategist", 80);
		progress.closeDiagnostic("strategist", 100);

		expect(progress.diagnostics.strategist).toEqual({ before: 40, after: 80 });
	});

	it("keeps no final score for who skipped the diagnostic", () => {
		const progress = useProgressStore();

		progress.closeDiagnostic("strategist", 80);

		expect(progress.diagnostics).toEqual({});
	});
});

describe("saving the new habits", () => {
	it("restores everything from a snapshot", () => {
		const progress = useProgressStore();
		progress.setMascotVoice("teasing");
		progress.setDailyGoal(10);
		progress.completeMission("goal");
		progress.submitDiagnostic("strategist", 50);
		const saved = progress.snapshot();
		setActivePinia(createPinia());

		const other = useProgressStore();
		other.load(saved);

		expect(other.snapshot()).toEqual(saved);
	});

	it("falls back to the defaults for values it does not know", () => {
		const progress = useProgressStore();

		progress.load({
			...emptyProgress(),
			dailyGoal: 7,
			mascotVoice: "rude",
		} as unknown as ProgressSnapshot);

		expect(progress.dailyGoal).toBe(5);
		expect(progress.mascotVoice).toBe("kind");
	});
});
