import type { Locale } from "../i18n";
import type { Track } from "../lib/tracks";

/**
 * Lesson content lives in db.json and comes from the API, so every piece of
 * it carries both languages side by side instead of using the i18n files.
 */
export type Localized = Record<Locale, string>;

export interface LessonSection {
	id: string;
	title: Localized;
	body: Localized;
	/** An everyday situation that shows the idea in practice. */
	example?: Localized;
}

/**
 * One lesson as stored in the "lessons" collection. One-off lessons belong to
 * no track and no module, so both ids are null for them.
 */
export interface Lesson {
	id: string;
	trackId: Track | null;
	moduleId: string | null;
	title: Localized;
	summary: Localized;
	minutes: number;
	sections: LessonSection[];
}

export interface QuizOption {
	id: string;
	text: Localized;
}

export interface QuizQuestion {
	id: string;
	/** The section this question tests, highlighted when the user gets it wrong. */
	sectionId: string;
	prompt: Localized;
	options: QuizOption[];
	correctOptionId: string;
	explanation: Localized;
}

/** A question of a practical case, which goes with a situation, not a lesson. */
export type CaseQuestion = Omit<QuizQuestion, "sectionId">;

/**
 * A new situation that closes a module, stored in the "cases" collection. It
 * asks the user to use the ideas, not to repeat them.
 */
export interface PracticalCase {
	id: string;
	trackId: Track;
	moduleId: string;
	title: Localized;
	situation: Localized;
	questions: CaseQuestion[];
}

export interface ScamClue {
	id: string;
	/** What the user can go and check, such as "Look up the sender". */
	label: Localized;
	finding: Localized;
	/** True when the finding points to a scam. */
	suspicious: boolean;
}

export type ScamVerdict = "scam" | "legit";

/** One offer to judge, stored in the "scamCases" collection. */
export interface ScamCase {
	id: string;
	channel: Localized;
	sender: Localized;
	message: Localized;
	/** Euros the user would send if they said yes on the spot. */
	atStake: number;
	clues: ScamClue[];
	verdict: ScamVerdict;
	/** Why it is or is not a scam, and what stopping to check was worth. */
	explanation: Localized;
}

/** One quiz as stored in the "quizzes" collection, one per lesson. */
export interface Quiz {
	id: string;
	lessonId: string;
	questions: QuizQuestion[];
}

export interface Module {
	id: string;
	title: Localized;
	summary: Localized;
	/** Stacks needed to unlock the module. The first module of a track is free. */
	price: number;
	/** Lessons in the order they are taken. */
	lessonIds: string[];
}

/** A one-off lesson on an everyday topic, open to every track for a price. */
export interface OneOff {
	id: string;
	lessonId: string;
	/** Stacks needed to unlock the lesson. */
	price: number;
}

/** One track as stored in the "tracks" collection. */
export interface TrackContent {
	id: Track;
	modules: Module[];
}

/** One decision in an interactive story, with everything it changes. */
export interface StoryChoice {
	id: string;
	label: Localized;
	/** What happens next, shown after choosing. */
	outcome: Localized;
	/** Euros that leave or enter the account. */
	money: number;
	savings: number;
	/** Peace of mind, on a scale from 0 to 10. */
	calm: number;
	/** Remembered for later scenes and for the ending. */
	flag?: string;
	/** Only offered with at least this much put aside. */
	needsSavings?: number;
}

export interface StoryScene {
	id: string;
	/** Day of the month. */
	day: number;
	title: Localized;
	text: Localized;
	/** The scene only happens when an earlier choice left this flag. */
	onlyIf?: string;
	choices: StoryChoice[];
}

export interface StoryEnding {
	id: string;
	tone: "good" | "mixed" | "bad";
	title: Localized;
	text: Localized;
	/** Everything here must be true. The last ending has no conditions. */
	when: {
		/** Account and savings together, in euros. */
		minLeft?: number;
		maxLeft?: number;
		maxCalm?: number;
		anyFlag?: string[];
	};
}

/** An interactive story, stored in the "stories" collection. */
export interface Story {
	id: string;
	title: Localized;
	intro: Localized;
	startMoney: number;
	startCalm: number;
	scenes: StoryScene[];
	/** Checked in order, the first one that fits is the ending. */
	endings: StoryEnding[];
}
