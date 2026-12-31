export interface SuccessRate {
	right: number;
	total: number;
	/** Whole percent, or null with nothing answered yet. */
	percent: number | null;
}

function rateOf(outcomes: readonly boolean[]): SuccessRate {
	const right = outcomes.filter(Boolean).length;
	const total = outcomes.length;
	return {
		right,
		total,
		percent: total ? Math.floor((right / total) * 100) : null,
	};
}

/** How often the first answer is right, over practical cases or scams. */
export function firstTryRate(
	results: Readonly<Record<string, { firstTryRight: boolean }>>,
): SuccessRate {
	return rateOf(Object.values(results).map((result) => result.firstTryRight));
}

/** The GDD goal for quizzes: passed on the first or the second attempt. */
export function passedWithinTwo(
	attemptsToPass: Readonly<Record<string, number>>,
): SuccessRate {
	return rateOf(Object.values(attemptsToPass).map((attempts) => attempts <= 2));
}
