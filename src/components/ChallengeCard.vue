<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { SCAMS_FOR_BADGE } from "../lib/badges";
import { solvedScams } from "../lib/scam-challenge";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import ProgressBar from "./ProgressBar.vue";

const WARNING_SIGNS = ["guaranteed", "hurry", "details"] as const;

// The Arena sees the challenge up front with the signs to look for. The other
// tracks get a shorter version.
defineProps<{ highlighted: boolean }>();

const progress = useProgressStore();
const { t } = useI18n();
const solved = computed(() =>
	Math.min(solvedScams(progress.scamResults), SCAMS_FOR_BADGE),
);
const label = computed(() =>
	t("challenges.badgeProgress", { done: solved.value, total: SCAMS_FOR_BADGE }),
);
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="challenge-title">
		<div class="flex items-start gap-4">
			<span class="icon-tile tone-tangerine"><AppIcon name="shield" /></span>
			<div>
				<h2 id="challenge-title" class="text-subheading">{{ t("challenges.title") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("challenges.cardDetail") }}</p>
			</div>
		</div>
		<ul v-if="highlighted" class="flex flex-col gap-2">
			<li v-for="sign in WARNING_SIGNS" :key="sign" class="flex items-start gap-2 text-sm">
				<AppIcon name="alert" :size="16" class="mt-0.5 shrink-0 text-tangerine-strong" />
				{{ t(`challenges.signs.${sign}`) }}
			</li>
		</ul>
		<div class="flex flex-col gap-2">
			<ProgressBar :value="solved" :max="SCAMS_FOR_BADGE" :label="label" />
			<p class="text-sm text-ink-muted tabular-nums">{{ label }}</p>
		</div>
		<RouterLink to="/challenges" class="btn-secondary btn-sm self-start">
			{{ t("challenges.open") }}
			<AppIcon name="arrowRight" :size="16" />
		</RouterLink>
	</section>
</template>
