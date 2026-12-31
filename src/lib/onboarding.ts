import type { Track } from "./tracks";

export const ONBOARDING_PATH = "/onboarding";
export const ONBOARDING_XP = 50;

// Four of the six risk points means the user leaned to the bold answers on
// most questions, which is the Arena profile from the GDD.
const ARENA_MIN_RISK = 4;
const STRATEGIST_MIN_KNOWLEDGE = 2;

interface KnowledgeQuestion {
	id: string;
	kind: "knowledge";
	options: string[];
	correctOption: string;
}

interface RiskQuestion {
	id: string;
	kind: "risk";
	// Each option is worth its index in points: 0 is careful, 2 is bold.
	options: string[];
}

/** Asked on its own, so liking to compete never counts as knowing more. */
interface CompetitionQuestion {
	id: string;
	kind: "competition";
	options: string[];
	/** The answer that turns the ranking on. */
	yesOption: string;
	/** The answer that turns it off. Any other leaves it to the track. */
	noOption: string;
}

export type OnboardingQuestion =
	| KnowledgeQuestion
	| RiskQuestion
	| CompetitionQuestion;

/** Question id mapped to the chosen option id. */
export type OnboardingAnswers = Record<string, string>;

export const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
	{
		id: "budgetRule",
		kind: "knowledge",
		options: [
			"needsWantsSavings",
			"taxesRentFood",
			"stocksBondsCash",
			"notSure",
		],
		correctOption: "needsWantsSavings",
	},
	{
		id: "inflation",
		kind: "knowledge",
		options: ["grows", "staysTheSame", "shrinks", "notSure"],
		correctOption: "shrinks",
	},
	{
		id: "etf",
		kind: "knowledge",
		options: ["singleShare", "basketFund", "savingsAccount", "notSure"],
		correctOption: "basketFund",
	},
	{
		id: "marketDrop",
		kind: "risk",
		options: ["sellEverything", "wait", "buyMore"],
	},
	{
		id: "betChoice",
		kind: "risk",
		options: ["sureAmount", "coinFlip", "longShot"],
	},
	{
		id: "hotTip",
		kind: "risk",
		options: ["ignore", "research", "buyNow"],
	},
	{
		id: "competing",
		kind: "competition",
		options: ["withOthers", "ownPace", "notSure"],
		yesOption: "withOthers",
		noOption: "ownPace",
	},
];

export interface OnboardingScore {
	knowledge: number;
	risk: number;
}

export const MAX_KNOWLEDGE = ONBOARDING_QUESTIONS.filter(
	(question) => question.kind === "knowledge",
).length;
export const MAX_RISK = ONBOARDING_QUESTIONS.filter(
	(question) => question.kind === "risk",
).reduce((sum, question) => sum + question.options.length - 1, 0);

/** Knows less than the Strategist track asks for, whatever they enjoy. */
export function isBeginner(score: OnboardingScore): boolean {
	return score.knowledge < STRATEGIST_MIN_KNOWLEDGE;
}

function pointsFor(
	question: KnowledgeQuestion | RiskQuestion,
	answer: string,
): number {
	if (question.kind === "knowledge") {
		return answer === question.correctOption ? 1 : 0;
	}
	return Math.max(question.options.indexOf(answer), 0);
}

export function scoreAnswers(
	answers: OnboardingAnswers,
	questions: OnboardingQuestion[] = ONBOARDING_QUESTIONS,
): OnboardingScore {
	const score: OnboardingScore = { knowledge: 0, risk: 0 };
	for (const question of questions) {
		const answer = answers[question.id];
		if (answer === undefined || question.kind === "competition") continue;
		score[question.kind] += pointsFor(question, answer);
	}
	return score;
}

/** Whether to show the ranking, null when the answer leaves it open. */
export function rankingChoice(answers: OnboardingAnswers): boolean | null {
	for (const question of ONBOARDING_QUESTIONS) {
		if (question.kind !== "competition") continue;
		const answer = answers[question.id];
		if (answer === question.yesOption) return true;
		if (answer === question.noOption) return false;
	}
	return null;
}

// Risk wins over knowledge on purpose: someone who knows the theory but
// chases quick wins still needs the Arena lessons on managing risk.
export function trackForScore(score: OnboardingScore): Track {
	if (score.risk >= ARENA_MIN_RISK) return "arena";
	if (score.knowledge >= STRATEGIST_MIN_KNOWLEDGE) return "strategist";
	return "foundation";
}
