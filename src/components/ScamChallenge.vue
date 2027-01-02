<!-- One offer to judge. The countdown belongs to the sender: it stops as soon
as the user opens a clue, and nothing is lost when it runs out. An answer can
only be confirmed after checking some of the clues, and being fast never pays. -->
<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { ScamCase, ScamVerdict } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { SCAM_MINUTES } from "../lib/pacing";
import { MIN_CLUES, PRESSURE_SECONDS } from "../lib/scam-challenge";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import ProgressBar from "./ProgressBar.vue";
import RewardChips from "./RewardChips.vue";

const props = defineProps<{ scam: ScamCase }>();
defineEmits<{ done: [] }>();

const VERDICTS: ScamVerdict[] = ["scam", "legit"];

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();

const openedClues = ref<string[]>([]);
const verdict = ref<ScamVerdict | null>(null);
const answered = ref<{ right: boolean; xp: number } | null>(null);
const secondsLeft = ref(PRESSURE_SECONDS);

const timer = setInterval(() => {
	secondsLeft.value -= 1;
	if (secondsLeft.value <= 0) stopClock();
}, 1000);

function stopClock() {
	clearInterval(timer);
}
onUnmounted(stopClock);

const clockState = computed(() => {
	if (openedClues.value.length) return "stopped";
	return secondsLeft.value > 0 ? "running" : "over";
});
const cluesMissing = computed(() =>
	Math.max(MIN_CLUES - openedClues.value.length, 0),
);

function openClue(id: string) {
	stopClock();
	if (!openedClues.value.includes(id)) openedClues.value.push(id);
}

function confirmVerdict() {
	if (!verdict.value || cluesMissing.value > 0) return;
	const right = verdict.value === props.scam.verdict;
	progress.logStudy(SCAM_MINUTES);
	const xp = progress.submitScam({
		caseId: props.scam.id,
		right,
		sawAllClues: openedClues.value.length === props.scam.clues.length,
	});
	answered.value = { right, xp };
}

const outcomeKey = computed(() => {
	if (!answered.value) return null;
	if (props.scam.verdict === "legit") {
		return answered.value.right ? "legitRight" : "legitWrong";
	}
	return answered.value.right ? "scamRight" : "scamWrong";
});
</script>

<template>
	<div class="flex flex-col gap-6">
		<section class="card flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="chip tone-neutral">{{ localized(scam.channel) }}</span>
				<span
					class="chip tabular-nums"
					:class="clockState === 'running' ? 'tone-tangerine' : 'tone-brand'"
					data-clock
				>
					<AppIcon name="clock" :size="14" />
					{{ t(`challenges.clock.${clockState}`, { seconds: n(Math.max(secondsLeft, 0)) }) }}
				</span>
			</div>
			<div>
				<p class="font-bold">{{ localized(scam.sender) }}</p>
				<p class="mt-2 text-lead">{{ localized(scam.message) }}</p>
			</div>
			<ProgressBar
				v-if="clockState === 'running'"
				:value="secondsLeft"
				:max="PRESSURE_SECONDS"
				:label="t('challenges.clock.label')"
				colour="var(--color-tangerine)"
			/>
			<p v-else class="text-sm text-ink-muted" role="status">
				{{ t(`challenges.clock.${clockState}Detail`) }}
			</p>
		</section>

		<section class="flex flex-col gap-3" aria-labelledby="clues-title">
			<div>
				<h2 id="clues-title" class="text-subheading">{{ t("challenges.cluesTitle") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("challenges.cluesDetail") }}</p>
			</div>
			<div v-for="clue in scam.clues" :key="clue.id" class="card flex flex-col gap-3">
				<div class="flex items-center justify-between gap-4">
					<h3 class="font-bold">{{ localized(clue.label) }}</h3>
					<button
						v-if="!openedClues.includes(clue.id)"
						type="button"
						class="btn-secondary btn-sm shrink-0"
						:aria-label="t('challenges.checkClue', { clue: localized(clue.label) })"
						@click="openClue(clue.id)"
					>
						<AppIcon name="search" :size="16" />
						{{ t("challenges.check") }}
					</button>
				</div>
				<p v-if="openedClues.includes(clue.id)" role="status">{{ localized(clue.finding) }}</p>
			</div>
		</section>

		<section v-if="!answered" class="card flex flex-col gap-4">
			<fieldset class="flex flex-col gap-3">
				<legend class="mb-3 text-subheading">{{ t("challenges.question") }}</legend>
				<label v-for="option in VERDICTS" :key="option" class="choice">
					<input v-model="verdict" type="radio" class="sr-only" name="verdict" :value="option" />
					<span class="flex-1 font-semibold">{{ t(`challenges.verdicts.${option}`) }}</span>
					<span aria-hidden="true" class="choice-mark" />
				</label>
			</fieldset>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="text-sm text-ink-muted" aria-live="polite">
					{{ cluesMissing ? t("challenges.cluesMissing", { count: cluesMissing }, cluesMissing) : t("challenges.noRush") }}
				</p>
				<button
					type="button"
					class="btn-primary"
					:disabled="!verdict || cluesMissing > 0"
					@click="confirmVerdict"
				>
					{{ t("challenges.confirm") }}
				</button>
			</div>
		</section>

		<section v-else class="card flex flex-col items-start gap-4" aria-live="polite">
			<span class="icon-tile icon-tile-xl" :class="answered.right ? 'tone-brand' : 'tone-tangerine'">
				<AppIcon :name="answered.right ? 'shield' : 'alert'" :size="28" />
			</span>
			<h2 class="text-heading">
				{{ t(`challenges.outcome.${outcomeKey}`, { amount: n(scam.atStake, "currency") }) }}
			</h2>
			<p>{{ localized(scam.explanation) }}</p>
			<RewardChips :reward="{ xp: answered.xp, stacks: 0 }" />
			<p v-if="!answered.right" class="text-sm text-ink-muted">{{ t("challenges.comeBack") }}</p>
			<button type="button" class="btn-primary" @click="$emit('done')">
				{{ t("challenges.backToList") }}
			</button>
		</section>
	</div>
</template>
