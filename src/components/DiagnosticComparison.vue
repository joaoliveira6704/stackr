<!-- The same questions before the track and in the first final challenge. It
draws nothing until both scores exist. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { DiagnosticResult } from "../lib/diagnostic";
import { PASS_MARK } from "../lib/quiz";
import ProgressBar from "./ProgressBar.vue";

const props = defineProps<{ result?: DiagnosticResult }>();
const { t, n } = useI18n();

const scores = computed(() =>
	props.result && props.result.after !== null
		? { before: props.result.before, after: props.result.after }
		: null,
);
const verdict = computed(() => {
	if (!scores.value) return "";
	const { before, after } = scores.value;
	if (after > before) return t("diagnostic.gain", { points: n(after - before) });
	return t(after >= PASS_MARK ? "diagnostic.noGain" : "diagnostic.noGainYet");
});
</script>

<template>
	<section v-if="scores" class="card flex flex-col gap-4" data-comparison>
		<div>
			<h2 class="text-subheading">{{ t("diagnostic.compareTitle") }}</h2>
			<p class="text-sm text-ink-muted">{{ t("diagnostic.compareDetail") }}</p>
		</div>
		<div v-for="key in (['before', 'after'] as const)" :key="key" class="flex flex-col gap-2">
			<div class="flex justify-between gap-4 text-sm">
				<span class="font-semibold">{{ t(`diagnostic.${key}`) }}</span>
				<span class="tabular-nums">{{ n(scores[key]) }}%</span>
			</div>
			<ProgressBar
				:value="scores[key]"
				:max="100"
				:label="t(`diagnostic.${key}`)"
				:colour="key === 'before' ? 'var(--color-grape)' : undefined"
			/>
		</div>
		<p class="font-bold">{{ verdict }}</p>
	</section>
</template>
