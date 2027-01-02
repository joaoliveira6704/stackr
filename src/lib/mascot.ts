import type { QuizScore } from "./quiz";

/** Tostão is the character of the app, drawn from the layers of the logo. */
export const MASCOT_NAME = "Tostão";

/** How it talks. "quiet" keeps it off the screen. */
export const MASCOT_VOICES = ["kind", "teasing", "quiet"] as const;
export type MascotVoice = (typeof MASCOT_VOICES)[number];
export const DEFAULT_VOICE: MascotVoice = "kind";

export type MascotMood = "calm" | "happy" | "thinking" | "worried";

/** Every moment it reacts to. The key is also the translation key. */
export const MASCOT_MOODS = {
	welcome: "happy",
	protectedDay: "calm",
	needsReview: "thinking",
	goalDone: "happy",
	reviewReady: "thinking",
	keepStreak: "calm",
	backAgain: "calm",
	quizPerfect: "happy",
	quizPassed: "happy",
	quizFailed: "worried",
	caseSolved: "happy",
	caseMissed: "thinking",
	reviewPerfect: "happy",
	reviewMissed: "thinking",
	diagnosticIntro: "calm",
	diagnosticDone: "calm",
	storyIntro: "calm",
	storyGood: "happy",
	storyMixed: "thinking",
	storyBad: "worried",
	savingsReached: "happy",
	certificate: "happy",
} as const satisfies Record<string, MascotMood>;

export type MascotMoment = keyof typeof MASCOT_MOODS;

export function isMascotVoice(value: unknown): value is MascotVoice {
	return MASCOT_VOICES.includes(value as MascotVoice);
}

/** What it looks at to choose what to say on the dashboard. */
export interface DashboardFacts {
	finishedLessons: number;
	lessonsToReview: number;
	streak: number;
	protectedToday: boolean;
	goalDone: boolean;
	reviewReady: boolean;
}

/** The one thing worth saying now, the most useful first. */
export function dashboardMoment(facts: DashboardFacts): MascotMoment {
	if (facts.protectedToday && !facts.goalDone) return "protectedDay";
	if (facts.goalDone) return "goalDone";
	if (facts.lessonsToReview > 0) return "needsReview";
	if (facts.finishedLessons === 0) return "welcome";
	if (facts.reviewReady) return "reviewReady";
	return facts.streak > 0 ? "keepStreak" : "backAgain";
}

export function quizMoment(
	score: Pick<QuizScore, "passed" | "percent">,
): MascotMoment {
	if (!score.passed) return "quizFailed";
	return score.percent === 100 ? "quizPerfect" : "quizPassed";
}
