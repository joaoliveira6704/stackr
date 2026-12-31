import type {
	Module,
	OneOff,
	PracticalCase,
	TrackContent,
} from "../content/types";
import { LEVELS } from "./rewards";
import type { Track } from "./tracks";

export type LessonStatus = "locked" | "available" | "review" | "done";
export type ModuleStatus = "locked" | "open" | "done";

export interface LearningProgress {
	completedLessons: readonly string[];
	lessonsToReview: readonly string[];
	/** Ids of the modules and one-off lessons bought with Stacks. */
	unlockedContent: readonly string[];
}

// Modules can be bought in any order. A free module, such as the first one of
// every track, is always open.
export function isModuleOpen(module: Module, progress: LearningProgress) {
	return module.price === 0 || progress.unlockedContent.includes(module.id);
}

export function isModuleDone(module: Module, progress: LearningProgress) {
	return module.lessonIds.every((id) => progress.completedLessons.includes(id));
}

export function moduleStatus(
	module: Module,
	progress: LearningProgress,
): ModuleStatus {
	if (!isModuleOpen(module, progress)) return "locked";
	return isModuleDone(module, progress) ? "done" : "open";
}

function lessonStatus(
	lessonId: string,
	canStart: boolean,
	progress: LearningProgress,
): LessonStatus {
	if (progress.completedLessons.includes(lessonId)) return "done";
	if (progress.lessonsToReview.includes(lessonId)) return "review";
	return canStart ? "available" : "locked";
}

// Inside an open module the lessons still go in order, one after another.
export function lessonStatuses(
	content: TrackContent,
	progress: LearningProgress,
): Record<string, LessonStatus> {
	const statuses: Record<string, LessonStatus> = {};
	for (const module of content.modules) {
		let previousLessonDone = isModuleOpen(module, progress);
		for (const lessonId of module.lessonIds) {
			statuses[lessonId] = lessonStatus(lessonId, previousLessonDone, progress);
			previousLessonDone = statuses[lessonId] === "done";
		}
	}
	return statuses;
}

export function oneOffStatus(
	oneOff: OneOff,
	progress: LearningProgress,
): LessonStatus {
	const bought = progress.unlockedContent.includes(oneOff.id);
	return lessonStatus(oneOff.lessonId, bought, progress);
}

/** The lesson to suggest next: one waiting for review first, then a new one. */
export function nextLessonId(
	content: TrackContent,
	progress: LearningProgress,
): string | null {
	const statuses = lessonStatuses(content, progress);
	const order = content.modules.flatMap((module) => module.lessonIds);
	return (
		order.find((id) => statuses[id] === "review") ??
		order.find((id) => statuses[id] === "available") ??
		null
	);
}

export function canOpenLesson(status: LessonStatus | undefined): boolean {
	return status !== undefined && status !== "locked";
}

/**
 * Whether a user can study a module. Their own track always counts. Modules
 * they bought or started stay theirs after a change of track, and the free
 * basics of Foundation are open to everyone, because liking the Arena says
 * nothing about how much someone already knows.
 */
export function canStudyModule(
	module: Module,
	moduleTrack: Track,
	userTrack: Track,
	progress: LearningProgress,
): boolean {
	return (
		moduleTrack === userTrack ||
		progress.unlockedContent.includes(module.id) ||
		module.lessonIds.some(
			(id) =>
				progress.completedLessons.includes(id) ||
				progress.lessonsToReview.includes(id),
		) ||
		(moduleTrack === "foundation" && module.price === 0)
	);
}

/** The same track with only the modules this user can study. */
export function studyableTrack(
	content: TrackContent,
	userTrack: Track,
	progress: LearningProgress,
): TrackContent {
	return {
		...content,
		modules: content.modules.filter((module) =>
			canStudyModule(module, content.id, userTrack, progress),
		),
	};
}

export type StepStatus = "locked" | "available" | "done";

/** Practical cases by id, true when solved on the first try. */
export type CaseResults = Readonly<Record<string, { solved: boolean }>>;

export interface JourneyProgress extends LearningProgress {
	caseResults: CaseResults;
	certificates: Readonly<Partial<Record<Track, string>>>;
	level: { level: number };
}

/** A case opens when every lesson of its module is done. */
export function caseStatus(
	module: Module,
	caseId: string,
	progress: LearningProgress & { caseResults: CaseResults },
): StepStatus {
	if (progress.caseResults[caseId]?.solved) return "done";
	return isModuleDone(module, progress) ? "available" : "locked";
}

const TOP_LEVEL = LEVELS[LEVELS.length - 1].level;

/** The final challenge needs the top level, every lesson and every case. */
export function finalStatus(
	content: TrackContent,
	cases: readonly PracticalCase[],
	progress: JourneyProgress,
): StepStatus {
	if (progress.certificates[content.id]) return "done";
	const ready =
		progress.level.level >= TOP_LEVEL &&
		content.modules.every((module) => isModuleDone(module, progress)) &&
		cases.every((item) => progress.caseResults[item.id]?.solved);
	return ready ? "available" : "locked";
}

export type NextStep =
	| { kind: "review" | "lesson"; lessonId: string }
	| { kind: "case"; caseId: string }
	| { kind: "module"; moduleId: string }
	| { kind: "final" | "earnXp" | "finished" };

/**
 * The one thing to do next. A review comes first, then the case of a module
 * just finished, a new lesson, and a new module when nothing else is open.
 */
export function nextStep(
	content: TrackContent,
	cases: readonly PracticalCase[],
	progress: JourneyProgress,
): NextStep {
	const lessonId = nextLessonId(content, progress);
	if (lessonId && progress.lessonsToReview.includes(lessonId)) {
		return { kind: "review", lessonId };
	}
	const openCase = cases.find((item) => {
		const module = content.modules.find(({ id }) => id === item.moduleId);
		return module && caseStatus(module, item.id, progress) === "available";
	});
	if (openCase) return { kind: "case", caseId: openCase.id };
	if (lessonId) return { kind: "lesson", lessonId };
	const locked = content.modules
		.filter((module) => !isModuleOpen(module, progress))
		.sort((a, b) => a.price - b.price)[0];
	if (locked) return { kind: "module", moduleId: locked.id };
	const final = finalStatus(content, cases, progress);
	if (final === "available") return { kind: "final" };
	return { kind: final === "done" ? "finished" : "earnXp" };
}
