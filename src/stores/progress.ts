import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { QuizQuestion } from "../content/types";
import { badgesEarnedBy } from "../lib/badges";
import { dayBefore, todayKey, weekStartOf } from "../lib/calendar";
import { AppError } from "../lib/errors";
import { type QuizAnswers, type QuizScore, scoreQuiz } from "../lib/quiz";
import {
	assertWholeAmount,
	CASE_REWARDS,
	CHALLENGE_REWARDS,
	FINAL_REWARD,
	levelForXp,
	MODULE_REWARD,
	NO_REWARD,
	type PassedLesson,
	type Reward,
	rewardForPassedLesson,
	rewardForPassedOneOff,
	STREAK_DAY_REWARD,
	streakBonusXp,
	type XpLine,
	xpLinesForLesson,
} from "../lib/rewards";
import { type ScamResults, solvedScams } from "../lib/scam-challenge";
import {
	AVATAR_IDS,
	type AvatarId,
	COLOUR_THEME_IDS,
	type ColourThemeId,
	type CosmeticKind,
	shopItemId,
} from "../lib/shop";
import type { Track } from "../lib/tracks";

function addOnce(list: string[], id: string): void {
	if (!list.includes(id)) list.push(id);
}

/**
 * Where a lesson sits, which decides how passing it is rewarded. A core
 * lesson names its module so the module bonus is paid when the last lesson is
 * passed, and a one-off lesson names its price.
 */
export type LessonPlace =
	| { kind: "module"; moduleId: string; lessonIds: readonly string[] }
	| { kind: "oneOff"; price: number };

export interface QuizOutcome {
	score: QuizScore;
	reward: Reward;
	/** The parts that add up to the XP of the reward, empty without one. */
	xpLines: XpLine[];
	/** Extra XP for days in a row, on top of the reward. */
	streakBonusXp: number;
	/** True the first time this lesson is passed. */
	firstCompletion: boolean;
	/** The bonus for finishing the whole module, when this pass finished it. */
	moduleReward: Reward | null;
}

/** The shop cosmetics in use, null for the free default look. */
export interface EquippedCosmetics {
	avatar: AvatarId | null;
	colourTheme: ColourThemeId | null;
}

type EquippedId<Kind extends CosmeticKind> = EquippedCosmetics[Kind];

export interface CaseResult {
	firstTryRight: boolean;
	solved: boolean;
}

export interface ScamAnswer {
	caseId: string;
	right: boolean;
	/** Every clue was opened before answering. */
	sawAllClues: boolean;
}

/** News to show the user once, such as a new badge. Never saved. */
export type Notice = { id: number } & (
	| { kind: "badge"; badge: string }
	| { kind: "streak"; days: number }
);
type NewNotice =
	| { kind: "badge"; badge: string }
	| { kind: "streak"; days: number };

/** The part of the progress that is saved per user in db.json. */
export interface ProgressSnapshot {
	xp: number;
	weeklyXp: number;
	stacks: number;
	completedLessons: string[];
	/** Lessons read to the end, which is what unlocks their quiz. */
	lessonsRead: string[];
	quizResults: Record<string, number>;
	lessonsToReview: string[];
	sectionsToReview: Record<string, string[]>;
	quizAttempts: Record<string, number>;
	streak: number;
	lastActivity: string | null;
	badges: string[];
	unlockedContent: string[];
	completedModules: string[];
	equipped: EquippedCosmetics;
	/** The Monday the weekly XP belongs to, null before any was earned. */
	weekStart: string | null;
	/** This week's XP by the track it was earned on, for the ranking. */
	weeklyXpByTrack: Partial<Record<Track, number>>;
	/** Attempts it took to pass each quiz for the first time. */
	attemptsToPass: Record<string, number>;
	caseResults: Record<string, CaseResult>;
	scamResults: ScamResults;
	/** The last day a scam challenge paid XP. */
	challengePaidOn: string | null;
	/** The day the final challenge of each track was passed. */
	certificates: Partial<Record<Track, string>>;
	/** Null until the user picks, which leaves it to the track. */
	showRanking: boolean | null;
}

export function emptyProgress(): ProgressSnapshot {
	return {
		xp: 0,
		weeklyXp: 0,
		stacks: 0,
		completedLessons: [],
		lessonsRead: [],
		quizResults: {},
		lessonsToReview: [],
		sectionsToReview: {},
		quizAttempts: {},
		streak: 0,
		lastActivity: null,
		badges: [],
		unlockedContent: [],
		completedModules: [],
		equipped: { avatar: null, colourTheme: null },
		weekStart: null,
		weeklyXpByTrack: {},
		attemptsToPass: {},
		caseResults: {},
		scamResults: {},
		challengePaidOn: null,
		certificates: {},
		showRanking: null,
	};
}

function isOneOf<T extends string>(
	list: readonly T[],
	value: unknown,
): value is T {
	return list.includes(value as T);
}

// Records saved before the shop existed have no equipped field at all, and an
// item taken out of the shop must not leave the user with no look in use.
function knownCosmetics(saved?: Partial<EquippedCosmetics>): EquippedCosmetics {
	return {
		avatar: isOneOf(AVATAR_IDS, saved?.avatar) ? saved.avatar : null,
		colourTheme: isOneOf(COLOUR_THEME_IDS, saved?.colourTheme)
			? saved.colourTheme
			: null,
	};
}

export const useProgressStore = defineStore("progress", () => {
	const track = ref<Track | null>(null);
	const onboardingDone = ref(false);
	const xp = ref(0);
	const weeklyXp = ref(0);
	const stacks = ref(0);
	const completedLessons = ref<string[]>([]);
	const lessonsRead = ref<string[]>([]);
	const quizResults = ref<Record<string, number>>({});
	const lessonsToReview = ref<string[]>([]);
	/** Lesson id mapped to the sections tied to the questions the user missed. */
	const sectionsToReview = ref<Record<string, string[]>>({});
	const quizAttempts = ref<Record<string, number>>({});
	const streak = ref(0);
	const lastActivity = ref<string | null>(null);
	const badges = ref<string[]>([]);
	const unlockedContent = ref<string[]>([]);
	const completedModules = ref<string[]>([]);
	const equipped = ref<EquippedCosmetics>(emptyProgress().equipped);

	const weekStart = ref<string | null>(null);
	const weeklyXpByTrack = ref<Partial<Record<Track, number>>>({});
	const attemptsToPass = ref<Record<string, number>>({});
	const caseResults = ref<Record<string, CaseResult>>({});
	const scamResults = ref<ScamResults>({});
	const challengePaidOn = ref<string | null>(null);
	const certificates = ref<Partial<Record<Track, string>>>({});
	const showRanking = ref<boolean | null>(null);
	const notices = ref<Notice[]>([]);
	let lastNoticeId = 0;

	// Derived from XP instead of stored, so the level can never drift out of sync.
	const level = computed(() => levelForXp(xp.value));

	function setTrack(chosen: Track): void {
		track.value = chosen;
	}

	function completeOnboarding(): void {
		onboardingDone.value = true;
	}

	function addXp(amount: number): void {
		assertWholeAmount(amount, "XP");
		startWeek();
		xp.value += amount;
		weeklyXp.value += amount;
		if (track.value) {
			weeklyXpByTrack.value = {
				...weeklyXpByTrack.value,
				[track.value]: (weeklyXpByTrack.value[track.value] ?? 0) + amount,
			};
		}
	}

	/**
	 * Clears only the weekly XP, which feeds the ranking. Total XP, the level,
	 * Stacks, purchases, lessons, badges and the streak all stay.
	 */
	function resetWeek(): void {
		weeklyXp.value = 0;
		weeklyXpByTrack.value = {};
	}

	// There is no server to run a job on Monday, so the week is checked when
	// progress is loaded and before XP is added.
	function startWeek(today = todayKey()): void {
		const current = weekStartOf(today);
		if (weekStart.value === current) return;
		resetWeek();
		weekStart.value = current;
	}

	function announce(notice: NewNotice): void {
		lastNoticeId += 1;
		notices.value.push({ id: lastNoticeId, ...notice });
	}

	function dismissNotice(id: number): void {
		notices.value = notices.value.filter((notice) => notice.id !== id);
	}

	/** Counts today towards the streak and pays the daily reward once. */
	function logActivity(today = todayKey()): void {
		if (lastActivity.value !== null && lastActivity.value >= today) return;
		updateStreak(today);
		streak.value += 1;
		lastActivity.value = today;
		pay(STREAK_DAY_REWARD);
		announce({ kind: "streak", days: streak.value });
		awardBadges();
	}

	/** Goes back to zero when a whole day went by without any activity. */
	function updateStreak(today = todayKey()): void {
		const isAlive =
			lastActivity.value !== null && lastActivity.value >= dayBefore(today);
		if (!isAlive) streak.value = 0;
	}

	/** Brings saved progress up to date with the calendar and the badge rules. */
	function catchUp(today = todayKey()): void {
		startWeek(today);
		updateStreak(today);
		awardBadges();
	}

	function awardBadges(): void {
		const earned = badgesEarnedBy({
			completedLessons: completedLessons.value,
			completedModules: completedModules.value,
			quizResults: quizResults.value,
			finishedTracks: Object.keys(certificates.value),
			solvedScams: solvedScams(scamResults.value),
			streak: streak.value,
		});
		for (const badge of earned) unlockBadge(badge);
	}

	function addStacks(amount: number): void {
		assertWholeAmount(amount, "Stacks");
		stacks.value += amount;
	}

	function spendStacks(amount: number): void {
		assertWholeAmount(amount, "Stacks");
		if (amount > stacks.value) {
			throw new AppError("notEnoughStacks");
		}
		stacks.value -= amount;
	}

	function unlockContent(contentId: string, cost: number): void {
		if (unlockedContent.value.includes(contentId)) return;
		spendStacks(cost);
		unlockedContent.value.push(contentId);
	}

	// Buying goes through unlockContent, so only something bought can be put
	// on. Taking it off, with null, is always allowed.
	function equip<Kind extends CosmeticKind>(
		kind: Kind,
		id: EquippedId<Kind>,
	): void {
		if (id !== null && !unlockedContent.value.includes(shopItemId(kind, id))) {
			throw new AppError("itemNotOwned");
		}
		equipped.value = { ...equipped.value, [kind]: id };
	}

	function completeLesson(lessonId: string): void {
		addOnce(completedLessons.value, lessonId);
	}

	function registerAttempt(lessonId: string): void {
		quizAttempts.value[lessonId] = (quizAttempts.value[lessonId] ?? 0) + 1;
	}

	function requireReview(lessonId: string): void {
		addOnce(lessonsToReview.value, lessonId);
	}

	function clearReview(lessonId: string): void {
		lessonsToReview.value = lessonsToReview.value.filter(
			(id) => id !== lessonId,
		);
		const { [lessonId]: _cleared, ...rest } = sectionsToReview.value;
		sectionsToReview.value = rest;
	}

	function pay(reward: Reward): void {
		addXp(reward.xp);
		addStacks(reward.stacks);
	}

	/** Pays the module bonus the first time every lesson of it is done. */
	function completeModule(
		moduleId: string,
		lessonIds: readonly string[],
	): Reward | null {
		if (completedModules.value.includes(moduleId)) return null;
		if (!lessonIds.every((id) => completedLessons.value.includes(id))) {
			return null;
		}
		completedModules.value.push(moduleId);
		pay(MODULE_REWARD);
		return MODULE_REWARD;
	}

	function rewardForPass(result: PassedLesson, place?: LessonPlace): Reward {
		return place?.kind === "oneOff"
			? rewardForPassedOneOff(result, place.price)
			: rewardForPassedLesson(result);
	}

	function passLesson(
		lessonId: string,
		score: QuizScore,
		attempt: number,
		place?: LessonPlace,
	) {
		const firstCompletion = !completedLessons.value.includes(lessonId);
		const afterReview = lessonsToReview.value.includes(lessonId);
		completeLesson(lessonId);
		clearReview(lessonId);
		const result = { correctAnswers: score.correct, attempt, afterReview };
		const reward = firstCompletion ? rewardForPass(result, place) : NO_REWARD;
		const bonusXp = streakBonusXp(reward.xp, streak.value);
		if (firstCompletion) {
			attemptsToPass.value = { ...attemptsToPass.value, [lessonId]: attempt };
		}
		pay(reward);
		addXp(bonusXp);
		const moduleReward =
			place?.kind === "module"
				? completeModule(place.moduleId, place.lessonIds)
				: null;
		return {
			reward,
			xpLines: firstCompletion ? xpLinesForLesson(result) : [],
			streakBonusXp: bonusXp,
			firstCompletion,
			moduleReward,
		};
	}

	// The theory always comes before the quiz (GDD 3.1): a quiz only opens
	// once its lesson has been read to the end.
	function markLessonRead(lessonId: string): void {
		addOnce(lessonsRead.value, lessonId);
	}

	function canTakeQuiz(lessonId: string): boolean {
		return lessonsRead.value.includes(lessonId);
	}

	function failLesson(lessonId: string, score: QuizScore): void {
		// After a fail the user has to go back and read the lesson again.
		lessonsRead.value = lessonsRead.value.filter((id) => id !== lessonId);
		// Failing a retake of a finished lesson never takes the lesson away.
		if (completedLessons.value.includes(lessonId)) return;
		requireReview(lessonId);
		sectionsToReview.value = {
			...sectionsToReview.value,
			[lessonId]: score.sectionsToReview,
		};
	}

	function submitQuiz(
		lessonId: string,
		questions: QuizQuestion[],
		answers: QuizAnswers,
		place?: LessonPlace,
	): QuizOutcome {
		registerAttempt(lessonId);
		const attempt = quizAttempts.value[lessonId];
		const score = scoreQuiz(questions, answers);
		quizResults.value = {
			...quizResults.value,
			[lessonId]: Math.max(quizResults.value[lessonId] ?? 0, score.percent),
		};
		if (score.passed) {
			const passed = passLesson(lessonId, score, attempt, place);
			awardBadges();
			return { score, ...passed };
		}
		failLesson(lessonId, score);
		return {
			score,
			reward: NO_REWARD,
			xpLines: [],
			streakBonusXp: 0,
			firstCompletion: false,
			moduleReward: null,
		};
	}

	/** Saves the answer to a practical case and pays the first time it is solved. */
	function submitCase(caseId: string, right: boolean): Reward {
		const before = caseResults.value[caseId];
		caseResults.value = {
			...caseResults.value,
			[caseId]: {
				firstTryRight: before ? before.firstTryRight : right,
				solved: right || before?.solved === true,
			},
		};
		if (!right || before?.solved) return NO_REWARD;
		const reward = before ? CASE_REWARDS.later : CASE_REWARDS.firstTry;
		pay(reward);
		return reward;
	}

	/**
	 * Saves the answer to a scam challenge. Only the first one of the day pays,
	 * and the time taken plays no part in it.
	 */
	function submitScam(answer: ScamAnswer, today = todayKey()): number {
		const { caseId, right, sawAllClues } = answer;
		const before = scamResults.value[caseId];
		scamResults.value = {
			...scamResults.value,
			[caseId]: {
				firstTryRight: before ? before.firstTryRight : right,
				solved: right || before?.solved === true,
				answeredOn: today,
			},
		};
		awardBadges();
		const paysToday = challengePaidOn.value !== today && !before?.solved;
		if (!paysToday) return 0;
		challengePaidOn.value = today;
		if (!right) return 0;
		const earned =
			CHALLENGE_REWARDS.xpForRight +
			(sawAllClues ? CHALLENGE_REWARDS.xpForAllClues : 0);
		addXp(earned);
		return earned;
	}

	/** Gives the certificate of a track the first time its final is passed. */
	function finishTrack(finished: Track, today = todayKey()): Reward {
		if (certificates.value[finished]) return NO_REWARD;
		certificates.value = { ...certificates.value, [finished]: today };
		pay(FINAL_REWARD);
		awardBadges();
		return FINAL_REWARD;
	}

	function setShowRanking(show: boolean): void {
		showRanking.value = show;
	}

	function snapshot(): ProgressSnapshot {
		return {
			xp: xp.value,
			weeklyXp: weeklyXp.value,
			stacks: stacks.value,
			completedLessons: [...completedLessons.value],
			lessonsRead: [...lessonsRead.value],
			quizResults: { ...quizResults.value },
			lessonsToReview: [...lessonsToReview.value],
			sectionsToReview: { ...sectionsToReview.value },
			quizAttempts: { ...quizAttempts.value },
			streak: streak.value,
			lastActivity: lastActivity.value,
			badges: [...badges.value],
			unlockedContent: [...unlockedContent.value],
			completedModules: [...completedModules.value],
			equipped: { ...equipped.value },
			weekStart: weekStart.value,
			weeklyXpByTrack: { ...weeklyXpByTrack.value },
			attemptsToPass: { ...attemptsToPass.value },
			caseResults: { ...caseResults.value },
			scamResults: { ...scamResults.value },
			challengePaidOn: challengePaidOn.value,
			certificates: { ...certificates.value },
			showRanking: showRanking.value,
		};
	}

	function load(saved: ProgressSnapshot): void {
		const value = { ...emptyProgress(), ...saved };
		xp.value = value.xp;
		weeklyXp.value = value.weeklyXp;
		stacks.value = value.stacks;
		completedLessons.value = [...value.completedLessons];
		lessonsRead.value = [...value.lessonsRead];
		quizResults.value = { ...value.quizResults };
		lessonsToReview.value = [...value.lessonsToReview];
		sectionsToReview.value = { ...value.sectionsToReview };
		quizAttempts.value = { ...value.quizAttempts };
		streak.value = value.streak;
		lastActivity.value = value.lastActivity;
		badges.value = [...value.badges];
		unlockedContent.value = [...value.unlockedContent];
		completedModules.value = [...value.completedModules];
		equipped.value = knownCosmetics(saved.equipped);
		weekStart.value = value.weekStart;
		weeklyXpByTrack.value = { ...value.weeklyXpByTrack };
		attemptsToPass.value = { ...value.attemptsToPass };
		caseResults.value = { ...value.caseResults };
		scamResults.value = { ...value.scamResults };
		challengePaidOn.value = value.challengePaidOn;
		certificates.value = { ...value.certificates };
		showRanking.value = value.showRanking;
	}

	function reset(): void {
		track.value = null;
		onboardingDone.value = false;
		notices.value = [];
		load(emptyProgress());
	}

	function unlockBadge(badgeId: string): void {
		if (badges.value.includes(badgeId)) return;
		badges.value.push(badgeId);
		announce({ kind: "badge", badge: badgeId });
	}

	return {
		track,
		onboardingDone,
		xp,
		weeklyXp,
		level,
		stacks,
		completedLessons,
		lessonsRead,
		quizResults,
		lessonsToReview,
		sectionsToReview,
		quizAttempts,
		streak,
		lastActivity,
		badges,
		unlockedContent,
		completedModules,
		equipped,
		weekStart,
		weeklyXpByTrack,
		attemptsToPass,
		caseResults,
		scamResults,
		challengePaidOn,
		certificates,
		showRanking,
		notices,
		setTrack,
		completeOnboarding,
		addXp,
		resetWeek,
		startWeek,
		logActivity,
		updateStreak,
		catchUp,
		dismissNotice,
		submitCase,
		submitScam,
		finishTrack,
		setShowRanking,
		addStacks,
		spendStacks,
		unlockContent,
		equip,
		completeLesson,
		registerAttempt,
		requireReview,
		clearReview,
		unlockBadge,
		submitQuiz,
		markLessonRead,
		canTakeQuiz,
		snapshot,
		load,
		reset,
	};
});
