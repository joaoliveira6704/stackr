import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { QuizQuestion } from "../content/types";
import { badgesEarnedBy } from "../lib/badges";
import { todayKey, weekStartOf } from "../lib/calendar";
import {
	type DailyGoal,
	DEFAULT_DAILY_GOAL,
	isDailyGoal,
	type StudiedTime,
	withMinutes,
} from "../lib/daily-goal";
import { type ReviewLog, withReviewed } from "../lib/daily-review";
import type { DiagnosticResult } from "../lib/diagnostic";
import { AppError } from "../lib/errors";
import { DEFAULT_VOICE, isMascotVoice, type MascotVoice } from "../lib/mascot";
import { type QuizAnswers, type QuizScore, scoreQuiz } from "../lib/quiz";
import {
	assertWholeAmount,
	CASE_REWARDS,
	CHALLENGE_REWARDS,
	DIAGNOSTIC_REWARD,
	FINAL_REWARD,
	levelForXp,
	MISSION_REWARD,
	MODULE_REWARD,
	NO_REWARD,
	type PassedLesson,
	REVIEW_XP_PER_RIGHT,
	type Reward,
	rewardForPassedLesson,
	rewardForPassedOneOff,
	STORY_REWARDS,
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
import { checkStreak, FIRST_SAVED_DAYS, savedDaysAfter } from "../lib/streak";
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

type NewNotice =
	| { kind: "badge"; badge: string }
	| { kind: "streak"; days: number }
	/** Saved days covered the days the user missed. */
	| { kind: "protected"; days: number };
/** News to show the user once, such as a new badge. Never saved. */
export type Notice = { id: number } & NewNotice;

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
	/** Missed days that can still be forgiven without losing the streak. */
	savedDays: number;
	/** The last day a saved day kept the streak going. */
	protectedOn: string | null;
	dailyGoal: DailyGoal;
	studied: StudiedTime | null;
	reviewLog: ReviewLog;
	/** The last day the daily review was finished. */
	reviewedOn: string | null;
	/** Money missions already paid. */
	completedMissions: string[];
	/** Endings found in each interactive story. */
	storyEndings: Record<string, string[]>;
	diagnostics: Partial<Record<Track, DiagnosticResult>>;
	mascotVoice: MascotVoice;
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
		savedDays: FIRST_SAVED_DAYS,
		protectedOn: null,
		dailyGoal: DEFAULT_DAILY_GOAL,
		studied: null,
		reviewLog: {},
		reviewedOn: null,
		completedMissions: [],
		storyEndings: {},
		diagnostics: {},
		mascotVoice: DEFAULT_VOICE,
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
	const savedDays = ref(FIRST_SAVED_DAYS);
	const protectedOn = ref<string | null>(null);
	const dailyGoal = ref<DailyGoal>(DEFAULT_DAILY_GOAL);
	const studied = ref<StudiedTime | null>(null);
	const reviewLog = ref<ReviewLog>({});
	const reviewedOn = ref<string | null>(null);
	const completedMissions = ref<string[]>([]);
	const storyEndings = ref<Record<string, string[]>>({});
	const diagnostics = ref<Partial<Record<Track, DiagnosticResult>>>({});
	const mascotVoice = ref<MascotVoice>(DEFAULT_VOICE);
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

	/**
	 * Adds what was just finished to the daily goal and counts today towards
	 * the streak.
	 */
	function logStudy(minutes: number, today = todayKey()): void {
		studied.value = withMinutes(studied.value, minutes, today);
		logActivity(today);
	}

	/** Counts today towards the streak and pays the daily reward once. */
	function logActivity(today = todayKey()): void {
		if (lastActivity.value !== null && lastActivity.value >= today) return;
		updateStreak(today);
		streak.value += 1;
		savedDays.value = savedDaysAfter(streak.value, savedDays.value);
		lastActivity.value = today;
		pay(STREAK_DAY_REWARD);
		announce({ kind: "streak", days: streak.value });
		awardBadges();
	}

	/** Covers missed days with saved days, or goes back to zero without enough. */
	function updateStreak(today = todayKey()): void {
		const checked = checkStreak(
			{
				streak: streak.value,
				lastActivity: lastActivity.value,
				savedDays: savedDays.value,
			},
			today,
		);
		streak.value = checked.streak;
		lastActivity.value = checked.lastActivity;
		savedDays.value = checked.savedDays;
		if (checked.covered === 0) return;
		protectedOn.value = today;
		announce({ kind: "protected", days: checked.covered });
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

	function setDailyGoal(minutes: DailyGoal): void {
		dailyGoal.value = minutes;
	}

	function setMascotVoice(voice: MascotVoice): void {
		mascotVoice.value = voice;
	}

	/** Logs the daily review and pays for right answers, once a day. */
	function submitReview(
		answers: readonly { lessonId: string; right: boolean }[],
		today = todayKey(),
	): Reward {
		if (reviewedOn.value === today) return NO_REWARD;
		reviewedOn.value = today;
		reviewLog.value = withReviewed(reviewLog.value, answers, today);
		const right = answers.filter((answer) => answer.right).length;
		const reward = { xp: right * REVIEW_XP_PER_RIGHT, stacks: 0 };
		pay(reward);
		return reward;
	}

	/** Pays a money mission the first time it is done. */
	function completeMission(missionId: string): Reward {
		if (completedMissions.value.includes(missionId)) return NO_REWARD;
		completedMissions.value.push(missionId);
		pay(MISSION_REWARD);
		return MISSION_REWARD;
	}

	/** Keeps the ending of a story and pays when it is a new one. */
	function finishStory(storyId: string, endingId: string): Reward {
		const found = storyEndings.value[storyId] ?? [];
		if (found.includes(endingId)) return NO_REWARD;
		storyEndings.value = {
			...storyEndings.value,
			[storyId]: [...found, endingId],
		};
		const reward = found.length ? STORY_REWARDS.newEnding : STORY_REWARDS.first;
		pay(reward);
		return reward;
	}

	/** Saves the first score of a track, before any lesson. Never replaced. */
	function submitDiagnostic(measured: Track, before: number): Reward {
		if (diagnostics.value[measured]) return NO_REWARD;
		diagnostics.value = {
			...diagnostics.value,
			[measured]: { before, after: null },
		};
		pay(DIAGNOSTIC_REWARD);
		return DIAGNOSTIC_REWARD;
	}

	/** Adds the score on the same questions, from the first final challenge. */
	function closeDiagnostic(measured: Track, after: number): void {
		const result = diagnostics.value[measured];
		if (!result || result.after !== null) return;
		diagnostics.value = {
			...diagnostics.value,
			[measured]: { ...result, after },
		};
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
			savedDays: savedDays.value,
			protectedOn: protectedOn.value,
			dailyGoal: dailyGoal.value,
			studied: studied.value && { ...studied.value },
			reviewLog: { ...reviewLog.value },
			reviewedOn: reviewedOn.value,
			completedMissions: [...completedMissions.value],
			storyEndings: { ...storyEndings.value },
			diagnostics: { ...diagnostics.value },
			mascotVoice: mascotVoice.value,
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
		savedDays.value = value.savedDays;
		protectedOn.value = value.protectedOn;
		dailyGoal.value = isDailyGoal(value.dailyGoal)
			? value.dailyGoal
			: DEFAULT_DAILY_GOAL;
		studied.value = value.studied && { ...value.studied };
		reviewLog.value = { ...value.reviewLog };
		reviewedOn.value = value.reviewedOn;
		completedMissions.value = [...value.completedMissions];
		storyEndings.value = { ...value.storyEndings };
		diagnostics.value = { ...value.diagnostics };
		mascotVoice.value = isMascotVoice(value.mascotVoice)
			? value.mascotVoice
			: DEFAULT_VOICE;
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
		savedDays,
		protectedOn,
		dailyGoal,
		studied,
		reviewLog,
		reviewedOn,
		completedMissions,
		storyEndings,
		diagnostics,
		mascotVoice,
		notices,
		setTrack,
		completeOnboarding,
		addXp,
		resetWeek,
		startWeek,
		logActivity,
		logStudy,
		updateStreak,
		catchUp,
		dismissNotice,
		submitCase,
		submitScam,
		finishTrack,
		setShowRanking,
		setDailyGoal,
		setMascotVoice,
		submitReview,
		completeMission,
		finishStory,
		submitDiagnostic,
		closeDiagnostic,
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
