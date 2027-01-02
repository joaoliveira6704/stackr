<!-- A short test before the first lesson of the Strategist track. The final
challenge asks the same questions, so the two scores show what was learned. -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import QuestionRunner from "../components/QuestionRunner.vue";
import RewardChips from "../components/RewardChips.vue";
import { fetchQuizzes, fetchTrack } from "../lib/content-api";
import { diagnosticQuestions, offersDiagnostic } from "../lib/diagnostic";
import { AppError } from "../lib/errors";
import { MINUTES_PER_QUESTION } from "../lib/pacing";
import { type QuizAnswers, scoreQuiz } from "../lib/quiz";
import type { Reward } from "../lib/rewards";
import { useAuth } from "../lib/use-auth";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const { user } = useAuth();
const progress = useProgressStore();
const { t, n } = useI18n();

const playing = ref(false);
const outcome = ref<{ percent: number; reward: Reward } | null>(null);

const { data, loading, error, reload } = useLoad(async () => {
	const track = user.value?.track;
	if (!track) throw new AppError("contentNotFound");
	const content = await fetchTrack(track);
	const quizzes = await fetchQuizzes(
		content.modules.flatMap((module) => module.lessonIds),
	);
	return { content, questions: diagnosticQuestions(content, quizzes) };
});

const isOffered = computed(
	() => !!data.value && offersDiagnostic(data.value.content, progress),
);

function finish(answers: QuizAnswers) {
	if (!data.value) return;
	const { content, questions } = data.value;
	const { percent } = scoreQuiz(questions, answers);
	progress.logStudy(questions.length * MINUTES_PER_QUESTION);
	outcome.value = {
		percent,
		reward: progress.submitDiagnostic(content.id, percent),
	};
}
</script>

<template>
	<div class="mx-auto flex max-w-xl flex-col gap-8">
		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('diagnostic.loading')"
			@retry="reload"
		>
			<section v-if="outcome" class="card flex flex-col items-start gap-5" aria-live="polite">
				<div>
					<h1 class="text-title">{{ t("diagnostic.doneTitle") }}</h1>
					<p class="mt-2 text-ink-muted">
						{{ t("diagnostic.doneMessage", { percent: n(outcome.percent) }) }}
					</p>
				</div>
				<MascotSays moment="diagnosticDone" />
				<RewardChips :reward="outcome.reward" />
				<RouterLink to="/learn" class="btn-primary">
					{{ t("diagnostic.toLessons") }}
					<AppIcon name="arrowRight" :size="18" />
				</RouterLink>
			</section>

			<section v-else-if="!isOffered" class="card flex flex-col items-start gap-4">
				<p class="font-semibold">{{ t("diagnostic.unavailable") }}</p>
				<RouterLink to="/learn" class="btn-secondary">{{ t("quiz.backToLearn") }}</RouterLink>
			</section>

			<QuestionRunner
				v-else-if="playing && data"
				:questions="data.questions"
				:pass-hint="t('diagnostic.passHint')"
				blind
				@finish="finish"
			/>

			<section v-else-if="data" class="card flex flex-col gap-5">
				<div>
					<h1 class="text-title">{{ t("diagnostic.title") }}</h1>
					<p class="mt-2 text-lead text-ink-muted">
						{{ t("diagnostic.subtitle", { total: n(data.questions.length) }) }}
					</p>
				</div>
				<p>{{ t("diagnostic.facts") }}</p>
				<MascotSays moment="diagnosticIntro" />
				<div class="flex flex-wrap gap-3">
					<button type="button" class="btn-primary" @click="playing = true">
						{{ t("diagnostic.start") }}
						<AppIcon name="arrowRight" :size="18" />
					</button>
					<RouterLink to="/dashboard" class="btn-secondary">{{ t("diagnostic.later") }}</RouterLink>
				</div>
			</section>
		</LoadState>
	</div>
</template>
