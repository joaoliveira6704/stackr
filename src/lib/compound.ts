import { AppError } from "./errors";
import { percentToRate, roundCents } from "./money";
import { MAX_YEARS } from "./projection";

const MONTHS_PER_YEAR = 12;

export interface CompoundPlan {
	/** Put aside at the end of every month, in euros. */
	monthly: number;
	years: number;
	annualPercent: number;
}

export interface CompoundResult {
	deposited: number;
	/** What the growth added, negative when the return is below zero. */
	growth: number;
	total: number;
}

export function compoundGrowth(plan: CompoundPlan): CompoundResult {
	const { monthly, years, annualPercent } = plan;
	if (!Number.isFinite(monthly) || monthly < 0) {
		throw new AppError("invalidAmount");
	}
	if (!Number.isInteger(years) || years < 1 || years > MAX_YEARS) {
		throw new AppError("invalidYears");
	}
	if (!Number.isFinite(annualPercent) || annualPercent <= -100) {
		throw new AppError("invalidReturn");
	}
	const monthlyRate = (1 + percentToRate(annualPercent)) ** (1 / 12) - 1;
	let balance = 0;
	for (let month = 0; month < years * MONTHS_PER_YEAR; month++) {
		balance = balance * (1 + monthlyRate) + monthly;
	}
	const deposited = roundCents(monthly * years * MONTHS_PER_YEAR);
	const total = roundCents(balance);
	return { deposited, total, growth: roundCents(total - deposited) };
}
