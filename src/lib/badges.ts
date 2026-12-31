// Most badges stand for a lesson. A screen lists the badges of the lessons
// behind it, so the user sees which ideas they are putting into practice
// there. The id is also the translation key under "badges".
export const LESSON_BADGES = [
	{ id: "budgetOnTrack", screens: ["budget"] },
	{ id: "budgetRule", screens: ["budget"] },
	{ id: "solidFund", screens: ["budget"] },
	{ id: "compoundInterest", screens: ["simulator", "register"] },
	{ id: "inflation", screens: ["simulator"] },
	{ id: "diversification", screens: ["simulator", "register"] },
	{ id: "prudentInvestor", screens: ["simulator"] },
	{ id: "scamDetector", screens: ["challenges"] },
	{ id: "unstoppable", screens: [] },
] as const;

export type BadgeId = (typeof LESSON_BADGES)[number]["id"];
export type BadgeScreen = (typeof LESSON_BADGES)[number]["screens"][number];

export const SCAMS_FOR_BADGE = 10;
export const STREAK_FOR_BADGE = 7;

/** What the badge rules look at. */
export interface BadgeFacts {
	completedLessons: readonly string[];
	completedModules: readonly string[];
	/** Best score of each quiz, by lesson id. */
	quizResults: Readonly<Record<string, number>>;
	/** Tracks whose final challenge was passed. */
	finishedTracks: readonly string[];
	solvedScams: number;
	streak: number;
}

const BADGE_RULES: Record<BadgeId, (facts: BadgeFacts) => boolean> = {
	budgetOnTrack: (facts) =>
		facts.completedModules.includes("foundation-budget"),
	budgetRule: (facts) => facts.completedLessons.includes("foundation-budget-2"),
	solidFund: (facts) => facts.quizResults["foundation-budget-3"] === 100,
	compoundInterest: (facts) =>
		facts.completedLessons.includes("strategist-growth-2"),
	inflation: (facts) => facts.completedLessons.includes("strategist-growth-1"),
	diversification: (facts) =>
		facts.completedLessons.includes("strategist-etfs-2"),
	prudentInvestor: (facts) => facts.finishedTracks.includes("strategist"),
	scamDetector: (facts) => facts.solvedScams >= SCAMS_FOR_BADGE,
	unstoppable: (facts) => facts.streak >= STREAK_FOR_BADGE,
};

export function badgesEarnedBy(facts: BadgeFacts): BadgeId[] {
	return LESSON_BADGES.map((badge) => badge.id).filter((id) =>
		BADGE_RULES[id](facts),
	);
}

export interface BadgeStatus {
	id: BadgeId;
	earned: boolean;
}

/** The badges behind a screen, in catalogue order, marked when earned. */
export function badgesForScreen(
	screen: BadgeScreen,
	earnedIds: readonly string[],
): BadgeStatus[] {
	return LESSON_BADGES.filter((badge) =>
		(badge.screens as readonly BadgeScreen[]).includes(screen),
	).map((badge) => ({ id: badge.id, earned: earnedIds.includes(badge.id) }));
}

export function allBadges(earnedIds: readonly string[]): BadgeStatus[] {
	return LESSON_BADGES.map(({ id }) => ({
		id,
		earned: earnedIds.includes(id),
	}));
}
