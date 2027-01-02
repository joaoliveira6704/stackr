<!-- Three questions a day from lessons already finished, so they are not
forgotten. Nothing is lost here: a wrong answer only comes back sooner. -->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import QuestionRunner from "../components/QuestionRunner.vue";
import RewardChips from "../components/RewardChips.vue";
import type { Lesson } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { todayKey } from "../lib/calendar";
import { fetchLesson, fetchQuizzes } from "../lib/content-api";
import {
	canReview,
	lessonsForReview,
	REVIEW_QUESTIONS,
	reviewQuestions,
} from "../lib/daily-review";
import { REVIEW_MINUTES } from "../lib/pacing";
import { isCorrect, type QuizAnswers } from "../lib/quiz";
import type { Reward } from "../lib/rewards";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();

const outcome = ref<{ correct: number; missed: Lesson[]; reward: Reward } | null>(
	null,
);

const { data, loading, error, reload } = useLoad(async () => {
	const lessonIds = lessonsForReview(
		progress.completedLessons,
		progress.reviewLog,
	);
	const [lessons, quizzes] = await Promise.all([
		Promise.all(lessonIds.map(fetchLesson)),
		fetchQuizzes(lessonIds),
	]);
	return { lessons, questions: reviewQuestions(quizzes, progress.reviewLog) };
});

// Opening this page directly gets here before the saved progress does, so the
// questions are picked again once the finished lessons are known.
const isOpen = computed(() => canReview(progress.completedLessons));
watch(isOpen, (open) => {
	if (open) void reload();
});

const state = computed(() => {
	if (outcome.value) return "result";
	if (progress.reviewedOn === todayKey()) return "done";
	return isOpen.value ? "questions" : "locked";
});

function finish(answers: QuizAnswers) {
	if (!data.value) return;
	const results = data.value.questions.map((question) => ({
		lessonId: question.lessonId,
		right: isCorrect(question, answers[question.id]),
	}));
	const missedIds = results
		.filter(({ right }) => !right)
		.map(({ lessonId }) => lessonId);
	progress.logStudy(REVIEW_MINUTES);
	outcome.value = {
		correct: results.length - missedIds.length,
		missed: data.value.lessons.filter(({ id }) => missedIds.includes(id)),
		reward: progress.submitReview(results),
	};
}
</script>

<template>
	<div class="mx-auto flex max-w-xl flex-col gap-8">
		<RouterLink to="/dashboard" class="btn-ghost btn-sm self-start">
			<AppIcon name="arrowLeft" :size="16" />
			{{ t("review.back") }}
		</RouterLink>

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('review.loading')"
			@retry="reload"
		>
			<section v-if="state === 'result' && outcome" class="card flex flex-col items-start gap-5" aria-live="polite">
				<div>
					<h1 class="text-title">{{ t("review.doneTitle") }}</h1>
					<p class="mt-2 text-ink-muted">
						{{ t("review.doneMessage", { correct: n(outcome.correct), total: n(data?.questions.length ?? 0) }) }}
					</p>
				</div>
				<MascotSays :moment="outcome.missed.length ? 'reviewMissed' : 'reviewPerfect'" />
				<RewardChips :reward="outcome.reward" />
				<RouterLink
					v-for="lesson in outcome.missed"
					:key="lesson.id"
					:to="`/learn/${lesson.id}`"
					class="btn-ghost btn-sm text-left"
				>
					<AppIcon name="book" :size="16" />
					{{ t("review.fromLesson", { title: localized(lesson.title) }) }}
				</RouterLink>
				<RouterLink to="/dashboard" class="btn-primary">{{ t("review.back") }}</RouterLink>
			</section>

			<QuestionRunner
				v-else-if="state === 'questions' && data"
				:questions="data.questions"
				:pass-hint="t('review.passHint')"
				@finish="finish"
			/>

			<section v-else class="card flex flex-col gap-2">
				<h1 class="text-heading">{{ t("review.title") }}</h1>
				<p class="text-ink-muted">
					{{
						state === "done"
							? t("review.cardDone")
							: t("review.cardLocked", { total: REVIEW_QUESTIONS, done: n(progress.completedLessons.length) })
					}}
				</p>
			</section>
		</LoadState>
	</div>
</template>
