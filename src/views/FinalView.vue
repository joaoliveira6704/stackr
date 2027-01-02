<!-- The final challenge of a track, with one question from every lesson, and
the certificate it gives. -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import DiagnosticComparison from "../components/DiagnosticComparison.vue";
import { TRACK_ICONS } from "../components/icons";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import QuestionRunner from "../components/QuestionRunner.vue";
import RewardChips from "../components/RewardChips.vue";
import ShareButton from "../components/ShareButton.vue";
import StackrLogo from "../components/StackrLogo.vue";
import StatRow from "../components/StatRow.vue";
import { TONE_CLASSES, TRACK_TONES } from "../components/tones";
import { dateFromKey } from "../lib/budget";
import {
	fetchCases,
	fetchQuizzes,
	fetchTrack,
} from "../lib/content-api";
import { percentOnDiagnostic } from "../lib/diagnostic";
import { AppError } from "../lib/errors";
import { finalQuestions } from "../lib/final-challenge";
import { finalStatus, isModuleDone } from "../lib/learning";
import { MINUTES_PER_QUESTION } from "../lib/pacing";
import { type QuizAnswers, type QuizScore, scoreQuiz } from "../lib/quiz";
import { NO_REWARD, type Reward } from "../lib/rewards";
import { useAuth } from "../lib/use-auth";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const { user } = useAuth();
const progress = useProgressStore();
const { t, n, d } = useI18n();

const playing = ref(false);
const failed = ref<QuizScore | null>(null);
const reward = ref<Reward>(NO_REWARD);

const { data, loading, error, reload } = useLoad(async () => {
	const track = user.value?.track;
	if (!track) throw new AppError("contentNotFound");
	const content = await fetchTrack(track);
	const lessonIds = content.modules.flatMap((module) => module.lessonIds);
	const [cases, quizzes] = await Promise.all([
		fetchCases(track),
		fetchQuizzes(lessonIds),
	]);
	return { content, cases, quizzes, questions: finalQuestions(quizzes) };
});

const status = computed(() =>
	data.value
		? finalStatus(data.value.content, data.value.cases, progress)
		: "locked",
);
const passedOn = computed(() =>
	data.value ? progress.certificates[data.value.content.id] : undefined,
);

const conditions = computed(() => {
	if (!data.value) return [];
	const { content, cases } = data.value;
	const modulesDone = content.modules.filter((module) =>
		isModuleDone(module, progress),
	).length;
	const solved = cases.filter((item) => progress.caseResults[item.id]?.solved);
	return [
		{ key: "level", done: progress.level.level, total: 5 },
		{ key: "modules", done: modulesDone, total: content.modules.length },
		{ key: "cases", done: solved.length, total: cases.length },
	] as const;
});

function start() {
	failed.value = null;
	playing.value = true;
}

function finish(answers: QuizAnswers) {
	if (!data.value) return;
	const { content, quizzes, questions } = data.value;
	const score = scoreQuiz(questions, answers);
	playing.value = false;
	progress.closeDiagnostic(
		content.id,
		percentOnDiagnostic(content, quizzes, answers),
	);
	progress.logStudy(questions.length * MINUTES_PER_QUESTION);
	if (score.passed) reward.value = progress.finishTrack(content.id);
	else failed.value = score;
}

function print() {
	window.print();
}
</script>

<template>
	<div class="mx-auto flex max-w-xl flex-col gap-8">
		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('final.loading')"
			@retry="reload"
		>
			<template v-if="data">
				<template v-if="passedOn">
					<section class="panel glass flex flex-col items-center gap-5 text-center" data-certificate>
						<StackrLogo />
						<span
							class="icon-tile icon-tile-xl"
							:class="TONE_CLASSES[TRACK_TONES[data.content.id]]"
						>
							<AppIcon :name="TRACK_ICONS[data.content.id]" :size="30" />
						</span>
						<h1 class="text-heading">{{ t("final.certificateTitle") }}</h1>
						<p class="text-title">{{ user?.name }}</p>
						<p class="text-ink-muted">
							{{
								t("final.certificateText", {
									track: t(`tracks.${data.content.id}.name`),
									date: d(dateFromKey(passedOn), "dayMonthYear"),
								})
							}}
						</p>
					</section>
					<div class="flex flex-wrap items-center gap-3 print:hidden">
						<button type="button" class="btn-primary" @click="print">
							{{ t("final.print") }}
						</button>
						<ShareButton
							:label="t('share.certificate')"
							:file-name="`stackr-${data.content.id}.png`"
							:card="{
								label: t('share.certificateTitle'),
								title: t(`tracks.${data.content.id}.name`),
								detail: t('share.certificateDetail', {
									name: user?.name,
									track: t(`tracks.${data.content.id}.name`),
								}),
							}"
						/>
						<RouterLink to="/profile" class="btn-secondary">{{ t("final.seeProfile") }}</RouterLink>
						<RewardChips :reward="reward" />
					</div>
					<div class="flex flex-col gap-8 print:hidden">
						<MascotSays moment="certificate" />
						<DiagnosticComparison :result="progress.diagnostics[data.content.id]" />
					</div>
				</template>

				<QuestionRunner
					v-else-if="playing"
					:questions="data.questions"
					:pass-hint="t('quiz.passMark')"
					@finish="finish"
				/>

				<section v-else class="card flex flex-col gap-5">
					<span class="icon-tile icon-tile-xl tone-sun">
						<AppIcon name="trophy" :size="28" />
					</span>
					<div>
						<h1 class="text-title">{{ t(failed ? "quiz.failTitle" : "final.title") }}</h1>
						<p class="mt-2 text-ink-muted">
							{{
								failed
									? t("final.failMessage", { correct: failed.correct, total: failed.total })
									: t("final.subtitle", { total: data.questions.length })
							}}
						</p>
					</div>
					<div v-if="status === 'locked'" class="divide-y divide-line border-t border-line">
						<StatRow
							v-for="condition in conditions"
							:key="condition.key"
							:icon="condition.done >= condition.total ? 'check' : 'lock'"
							:tone="condition.done >= condition.total ? 'brand' : 'neutral'"
							:title="t(`final.conditions.${condition.key}`)"
							:value="`${n(condition.done)}/${n(condition.total)}`"
						/>
					</div>
					<button v-else type="button" class="btn-primary self-start" @click="start">
						{{ t(failed ? "cases.tryAgain" : "final.start") }}
						<AppIcon name="arrowRight" :size="18" />
					</button>
				</section>
				<DiagnosticComparison
					v-if="failed"
					:result="progress.diagnostics[data.content.id]"
				/>
			</template>
		</LoadState>
	</div>
</template>
