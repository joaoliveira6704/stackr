<!-- The practical case that closes a module: a new situation, with every
decision needed right to solve it. -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import QuestionRunner from "../components/QuestionRunner.vue";
import RewardChips from "../components/RewardChips.vue";
import { useLocalized } from "../content/use-localized";
import { fetchCase, fetchTrack } from "../lib/content-api";
import { AppError } from "../lib/errors";
import { caseStatus } from "../lib/learning";
import { CASE_MINUTES } from "../lib/pacing";
import { isCorrect, type QuizAnswers } from "../lib/quiz";
import type { Reward } from "../lib/rewards";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const props = defineProps<{ caseId: string }>();

const progress = useProgressStore();
const { t } = useI18n();
const localized = useLocalized();

type Step = "situation" | "questions" | "result";
const step = ref<Step>("situation");
const result = ref<{ right: boolean; reward: Reward } | null>(null);

const { data, loading, error, reload } = useLoad(async () => {
	const item = await fetchCase(props.caseId);
	const content = await fetchTrack(item.trackId);
	const module = content.modules.find(({ id }) => id === item.moduleId);
	if (!module) throw new AppError("contentNotFound");
	return { item, module };
});

const status = computed(() =>
	data.value ? caseStatus(data.value.module, props.caseId, progress) : "locked",
);

function finish(answers: QuizAnswers) {
	const questions = data.value?.item.questions ?? [];
	const right = questions.every((question) =>
		isCorrect(question, answers[question.id]),
	);
	progress.logStudy(CASE_MINUTES);
	result.value = { right, reward: progress.submitCase(props.caseId, right) };
	step.value = "result";
}
</script>

<template>
	<div class="mx-auto flex max-w-xl flex-col gap-8">
		<RouterLink to="/learn" class="btn-ghost btn-sm self-start">
			<AppIcon name="arrowLeft" :size="16" />
			{{ t("lesson.back") }}
		</RouterLink>

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('cases.loading')"
			@retry="reload"
		>
			<div v-if="status === 'locked'" class="card flex items-center gap-4">
				<span class="icon-tile tone-neutral"><AppIcon name="lock" /></span>
				<p class="font-semibold">{{ t("cases.locked") }}</p>
			</div>

			<template v-else-if="data">
				<section class="card flex flex-col gap-4">
					<span class="chip tone-tangerine self-start">
						<AppIcon name="target" :size="14" />
						{{ t("cases.tag") }}
					</span>
					<component :is="step === 'situation' ? 'h1' : 'p'" class="text-heading">
						{{ localized(data.item.title) }}
					</component>
					<p class="text-ink-muted">{{ localized(data.item.situation) }}</p>
					<template v-if="step === 'situation'">
						<p class="text-sm text-ink-muted">{{ t("cases.intro") }}</p>
						<button type="button" class="btn-primary self-start" @click="step = 'questions'">
							{{ t("cases.start") }}
							<AppIcon name="arrowRight" :size="18" />
						</button>
					</template>
				</section>

				<QuestionRunner
					v-if="step === 'questions'"
					:questions="data.item.questions"
					:pass-hint="t('cases.passHint')"
					@finish="finish"
				/>

				<section
					v-else-if="result"
					class="card flex flex-col items-start gap-5"
					aria-live="polite"
				>
					<span
						class="icon-tile icon-tile-xl"
						:class="result.right ? 'tone-brand' : 'tone-tangerine'"
					>
						<AppIcon :name="result.right ? 'trophy' : 'target'" :size="28" />
					</span>
					<div>
						<h1 class="text-title">
							{{ t(result.right ? "cases.solvedTitle" : "cases.missedTitle") }}
						</h1>
						<p class="mt-2 text-ink-muted">
							{{ t(result.right ? "cases.solvedMessage" : "cases.missedMessage") }}
						</p>
					</div>
					<MascotSays :moment="result.right ? 'caseSolved' : 'caseMissed'" />
					<RewardChips :reward="result.reward" />
					<div class="flex flex-col gap-3 sm:flex-row">
						<RouterLink v-if="result.right" to="/dashboard" class="btn-primary">
							{{ t("cases.continue") }}
							<AppIcon name="arrowRight" :size="18" />
						</RouterLink>
						<button v-else type="button" class="btn-primary" @click="step = 'questions'">
							{{ t("cases.tryAgain") }}
						</button>
						<RouterLink to="/learn" class="btn-secondary">{{ t("quiz.backToLearn") }}</RouterLink>
					</div>
				</section>
			</template>
		</LoadState>
	</div>
</template>
