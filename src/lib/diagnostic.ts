import type { Quiz, QuizQuestion, TrackContent } from "../content/types";
import { finalQuestions } from "./final-challenge";
import { MINUTES_PER_QUESTION } from "./pacing";
import { type QuizAnswers, scoreQuiz } from "./quiz";
import type { Track } from "./tracks";

/** Only the Strategist track measures learning this way, see GDD 2.2. */
const DIAGNOSTIC_TRACK: Track = "strategist";
/** Two lessons of each module keep it short and still cover the track. */
const LESSONS_PER_MODULE = 2;

/** The same questions, in percent, before the track and in the final. */
export interface DiagnosticResult {
	before: number;
	after: number | null;
}

function diagnosticLessonIds(content: TrackContent): string[] {
	return content.modules.flatMap((module) =>
		module.lessonIds.slice(-LESSONS_PER_MODULE),
	);
}

export function diagnosticMinutes(content: TrackContent): number {
	return diagnosticLessonIds(content).length * MINUTES_PER_QUESTION;
}

/**
 * The final challenge questions that also make up the diagnostic. Asking the
 * same ones before and after is what makes the two scores comparable.
 */
export function diagnosticQuestions(
	content: TrackContent,
	quizzes: readonly Quiz[],
): QuizQuestion[] {
	const lessonIds = diagnosticLessonIds(content);
	return finalQuestions(
		quizzes.filter((quiz) => lessonIds.includes(quiz.lessonId)),
	);
}

/** Offered once, before the first lesson, or it would measure the lessons. */
export function offersDiagnostic(
	content: TrackContent,
	progress: {
		completedLessons: readonly string[];
		diagnostics: Partial<Record<Track, DiagnosticResult>>;
	},
): boolean {
	if (content.id !== DIAGNOSTIC_TRACK || progress.diagnostics[content.id]) {
		return false;
	}
	return !content.modules
		.flatMap((module) => module.lessonIds)
		.some((id) => progress.completedLessons.includes(id));
}

/** How the diagnostic questions went inside a full final challenge. */
export function percentOnDiagnostic(
	content: TrackContent,
	quizzes: readonly Quiz[],
	answers: QuizAnswers,
): number {
	return scoreQuiz(diagnosticQuestions(content, quizzes), answers).percent;
}
