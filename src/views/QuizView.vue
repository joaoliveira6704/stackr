<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import QuestionRunner from "../components/QuestionRunner.vue";
import RewardChips from "../components/RewardChips.vue";
import { useLocalized } from "../content/use-localized";
import { canOpenLesson } from "../lib/learning";
import { quizMoment } from "../lib/mascot";
import { missionForLesson } from "../lib/money-missions";
import { QUIZ_MINUTES } from "../lib/pacing";
import type { QuizAnswers } from "../lib/quiz";
import { useLesson } from "../lib/use-lesson";
import { type QuizOutcome, useProgressStore } from "../stores/progress";

const props = defineProps<{ lessonId: string }>();

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();
const { data, loading, error, reload, status, nextLesson, place } = useLesson(
	props.lessonId,
	{ withQuiz: true },
);

const outcome = ref<QuizOutcome | null>(null);

const questions = computed(() => data.value?.quiz?.questions ?? []);
const passMessageKey = computed(() => {
	if (place.value?.kind === "oneOff") return "quiz.passMessageOneOff";
	return outcome.value?.moduleReward
		? "quiz.passMessageLast"
		: "quiz.passMessage";
});
// The lines of the sum, with the streak bonus last because it is worked out
// from the others.
const xpLines = computed(() => {
	if (!outcome.value) return [];
	const { xpLines: lines, streakBonusXp } = outcome.value;
	return streakBonusXp > 0
		? [...lines, { kind: "streak" as const, xp: streakBonusXp }]
		: lines;
});

/** A step with the user's own money that uses what this lesson taught. */
const mission = computed(() =>
	outcome.value?.score.passed
		? missionForLesson(props.lessonId, progress.completedMissions)
		: null,
);

function finish(answers: QuizAnswers) {
	progress.logStudy(QUIZ_MINUTES);
	outcome.value = progress.submitQuiz(
		props.lessonId,
		questions.value,
		answers,
		place.value,
	);
}
</script>

<template>
	<div class="mx-auto flex max-w-xl flex-col gap-8">
		<RouterLink :to="`/learn/${lessonId}`" class="btn-ghost btn-sm self-start">
			<AppIcon name="arrowLeft" :size="16" />
			{{ data ? localized(data.lesson.title) : t("lesson.back") }}
		</RouterLink>

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('quiz.loading')"
			@retry="reload"
		>
			<div v-if="!canOpenLesson(status)" class="card flex items-center gap-4">
				<span class="icon-tile tone-neutral"><AppIcon name="lock" /></span>
				<p class="font-semibold">{{ t("lesson.locked") }}</p>
			</div>

			<div
				v-else-if="!outcome && !progress.canTakeQuiz(lessonId)"
				class="card flex flex-col items-start gap-4"
			>
				<span class="icon-tile icon-tile-lg tone-grape"><AppIcon name="book" :size="24" /></span>
				<div>
					<h1 class="text-heading">{{ t("quiz.readFirstTitle") }}</h1>
					<p class="mt-2 text-ink-muted">{{ t("quiz.readFirstMessage") }}</p>
				</div>
				<RouterLink :to="`/learn/${lessonId}`" class="btn-primary">
					{{ t("quiz.goToLesson") }}
					<AppIcon name="arrowRight" :size="18" />
				</RouterLink>
			</div>

			<section v-else-if="outcome" class="card flex flex-col gap-5" aria-live="polite">
				<span
					class="icon-tile icon-tile-xl"
					:class="outcome.score.passed ? 'tone-brand' : 'tone-tangerine'"
				>
					<AppIcon :name="outcome.score.passed ? 'trophy' : 'target'" :size="28" />
				</span>
				<div>
					<h1 class="text-title">
						{{ outcome.score.passed ? t("quiz.passTitle") : t("quiz.failTitle") }}
					</h1>
					<p class="mt-2 text-ink-muted">
						{{
							t(outcome.score.passed ? passMessageKey : "quiz.failMessage", {
								correct: outcome.score.correct,
								total: outcome.score.total,
							})
						}}
					</p>
				</div>
				<MascotSays :moment="quizMoment(outcome.score)" />
				<div class="flex items-center justify-between border-t border-line pt-4">
					<p class="font-bold">{{ t("quiz.score") }}</p>
					<p class="text-title tabular-nums">{{ n(outcome.score.percent) }}%</p>
				</div>
				<div v-if="outcome.score.passed" class="flex flex-wrap gap-2">
					<RewardChips
						v-if="outcome.firstCompletion"
						:reward="{ xp: outcome.reward.xp + outcome.streakBonusXp, stacks: outcome.reward.stacks }"
					/>
					<p v-else class="text-sm text-ink-muted">{{ t("quiz.alreadyDone") }}</p>
				</div>
				<dl v-if="xpLines.length" class="flex flex-col gap-1.5 text-sm" data-xp-lines>
					<div v-for="line in xpLines" :key="line.kind" class="flex justify-between gap-4">
						<dt class="text-ink-muted">{{ t(`quiz.xpLines.${line.kind}`) }}</dt>
						<dd class="font-semibold tabular-nums">
							{{ t("quiz.xpEarned", { amount: n(line.xp) }) }}
						</dd>
					</div>
				</dl>
				<div
					v-if="outcome.moduleReward"
					role="status"
					class="card-tint tone-brand flex items-start gap-3"
				>
					<AppIcon name="trophy" class="mt-0.5 shrink-0" />
					<div class="flex flex-col gap-2">
						<div>
							<p class="font-bold">{{ t("quiz.moduleDoneTitle") }}</p>
							<p class="mt-1 text-sm text-ink">{{ t("quiz.moduleDoneMessage") }}</p>
						</div>
						<RewardChips :reward="outcome.moduleReward" />
					</div>
				</div>
				<div v-if="mission" class="card-tint tone-grape flex items-start gap-3" data-mission>
					<AppIcon name="budget" class="mt-0.5 shrink-0" />
					<div class="flex flex-col items-start gap-2">
						<div>
							<p class="text-sm font-semibold">{{ t("missions.afterLesson") }}</p>
							<p class="font-bold text-ink">{{ t(`missions.items.${mission}.name`) }}</p>
						</div>
						<RouterLink to="/budget" class="btn-secondary btn-sm">
							{{ t("missions.open") }}
						</RouterLink>
					</div>
				</div>
				<div class="flex flex-col gap-3 sm:flex-row">
					<template v-if="outcome.score.passed">
						<RouterLink
							v-if="outcome.moduleReward && place?.kind === 'module'"
							:to="`/cases/${place.moduleId}-case`"
							class="btn-primary"
						>
							{{ t("quiz.goToCase") }}
							<AppIcon name="arrowRight" :size="18" />
						</RouterLink>
						<RouterLink v-else-if="nextLesson" :to="`/learn/${nextLesson}`" class="btn-primary">
							{{ t("quiz.nextLesson") }}
							<AppIcon name="arrowRight" :size="18" />
						</RouterLink>
						<RouterLink to="/learn" class="btn-secondary">
							{{ t("quiz.backToLearn") }}
						</RouterLink>
					</template>
					<template v-else>
						<RouterLink :to="`/learn/${lessonId}`" class="btn-primary">
							{{ t("quiz.review") }}
						</RouterLink>
						<RouterLink to="/learn" class="btn-secondary">
							{{ t("quiz.backToLearn") }}
						</RouterLink>
					</template>
				</div>
			</section>

			<QuestionRunner
				v-else
				:questions="questions"
				:pass-hint="t('quiz.passMark')"
				@finish="finish"
			/>
		</LoadState>
	</div>
</template>
