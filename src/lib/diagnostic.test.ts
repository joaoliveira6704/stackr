import { describe, expect, it } from "vitest";
import type { TrackContent } from "../content/types";
import { realContent } from "../test/real-content";
import {
	diagnosticMinutes,
	diagnosticQuestions,
	offersDiagnostic,
	percentOnDiagnostic,
} from "./diagnostic";
import { finalQuestions } from "./final-challenge";

function trackOf(id: TrackContent["id"]): TrackContent {
	const track = realContent.tracks.find((item) => item.id === id);
	if (!track) throw new Error(`No track ${id}`);
	return track;
}

const strategist = trackOf("strategist");
const lessonIds = strategist.modules.flatMap((module) => module.lessonIds);
const quizzes = realContent.quizzes.filter((quiz) =>
	lessonIds.includes(quiz.lessonId),
);
const fresh = { completedLessons: [], diagnostics: {} };

describe("diagnosticQuestions", () => {
	const questions = diagnosticQuestions(strategist, quizzes);

	it("covers every module with two questions", () => {
		expect(questions).toHaveLength(strategist.modules.length * 2);
		expect(diagnosticMinutes(strategist)).toBe(questions.length * 0.5);
	});

	it("only asks what the final challenge asks again", () => {
		const finalIds = finalQuestions(quizzes).map(({ id }) => id);

		expect(questions.every(({ id }) => finalIds.includes(id))).toBe(true);
	});

	it("scores only its own questions inside a full final", () => {
		const right = Object.fromEntries(
			questions.map(({ id, correctOptionId }) => [id, correctOptionId]),
		);

		expect(percentOnDiagnostic(strategist, quizzes, right)).toBe(100);
		expect(percentOnDiagnostic(strategist, quizzes, {})).toBe(0);
	});
});

describe("offersDiagnostic", () => {
	it("is there before the first Strategist lesson", () => {
		expect(offersDiagnostic(strategist, fresh)).toBe(true);
	});

	it("is not there on the other tracks", () => {
		expect(offersDiagnostic(trackOf("foundation"), fresh)).toBe(false);
	});

	it("closes after the first lesson of the track", () => {
		expect(
			offersDiagnostic(strategist, {
				...fresh,
				completedLessons: [lessonIds[0]],
			}),
		).toBe(false);
	});

	it("stays open when the lessons done belong to another track", () => {
		expect(
			offersDiagnostic(strategist, {
				...fresh,
				completedLessons: ["foundation-budget-1"],
			}),
		).toBe(true);
	});

	it("can only be done once", () => {
		expect(
			offersDiagnostic(strategist, {
				...fresh,
				diagnostics: { strategist: { before: 40, after: null } },
			}),
		).toBe(false);
	});
});
