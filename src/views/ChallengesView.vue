<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LessonBadges from "../components/LessonBadges.vue";
import LoadState from "../components/LoadState.vue";
import ScamChallenge from "../components/ScamChallenge.vue";
import type { ScamCase } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { todayKey } from "../lib/calendar";
import { fetchScamCases } from "../lib/content-api";
import { firstTryRate } from "../lib/learning-evidence";
import { CHALLENGE_REWARDS } from "../lib/rewards";
import {
	dailyScam,
	type ScamStatus,
	scamStatus,
	solvedScams,
} from "../lib/scam-challenge";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();
const { data, loading, error, reload } = useLoad(fetchScamCases);

const STATUS_TONES: Record<ScamStatus, string> = {
	open: "tone-tangerine",
	tomorrow: "tone-neutral",
	solved: "tone-brand",
};

const today = todayKey();
const playing = ref<ScamCase | null>(null);

const daily = computed(() =>
	dailyScam(data.value ?? [], progress.scamResults, today),
);
const paidToday = computed(() => progress.challengePaidOn === today);
const solved = computed(() => solvedScams(progress.scamResults));
const rate = computed(() => firstTryRate(progress.scamResults));
const rows = computed(() =>
	(data.value ?? []).map((scam) => ({
		scam,
		status: scamStatus(progress.scamResults[scam.id], today),
	})),
);
</script>

<template>
	<div v-if="playing" class="mx-auto flex max-w-xl flex-col gap-6">
		<button type="button" class="btn-ghost btn-sm self-start" @click="playing = null">
			<AppIcon name="arrowLeft" :size="16" />
			{{ t("challenges.backToList") }}
		</button>
		<h1 class="text-title">{{ t("challenges.playTitle") }}</h1>
		<ScamChallenge :key="playing.id" :scam="playing" @done="playing = null" />
	</div>

	<div v-else class="flex flex-col gap-8">
		<header>
			<h1 class="text-title">{{ t("challenges.title") }}</h1>
			<p class="mt-2 text-lead text-ink-muted">{{ t("challenges.subtitle") }}</p>
		</header>

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('challenges.loading')"
			@retry="reload"
		>
			<section class="card flex flex-col items-start gap-4">
				<span class="chip tone-tangerine">
					<AppIcon name="clock" :size="14" />
					{{ t("challenges.daily") }}
				</span>
				<template v-if="daily">
					<h2 class="text-heading">{{ localized(daily.sender) }}</h2>
					<p class="text-ink-muted">
						{{
							paidToday
								? t("challenges.practiceDetail")
								: t("challenges.dailyDetail", {
										xp: n(CHALLENGE_REWARDS.xpForRight),
										extra: n(CHALLENGE_REWARDS.xpForAllClues),
									})
						}}
					</p>
					<button type="button" class="btn-primary" @click="playing = daily">
						{{ t("challenges.start") }}
						<AppIcon name="arrowRight" :size="18" />
					</button>
				</template>
				<p v-else class="text-ink-muted">{{ t("challenges.allDone") }}</p>
			</section>

			<LessonBadges screen="challenges" />

			<section class="card flex flex-col gap-2" aria-labelledby="scams-title">
				<header class="flex flex-wrap items-end justify-between gap-2">
					<h2 id="scams-title" class="text-subheading">{{ t("challenges.listTitle") }}</h2>
					<p class="text-sm text-ink-muted tabular-nums">
						{{ t("challenges.solvedCount", { done: solved, total: rows.length }) }}
						<template v-if="rate.percent !== null">
							· {{ t("challenges.firstTry", { percent: n(rate.percent) }) }}
						</template>
					</p>
				</header>
				<ul class="divide-y divide-line">
					<li
						v-for="{ scam, status } in rows"
						:key="scam.id"
						class="flex items-center gap-4 py-3.5"
						:data-scam="scam.id"
					>
						<div class="min-w-0 flex-1">
							<p class="font-bold">{{ localized(scam.sender) }}</p>
							<p class="text-sm text-ink-muted">{{ localized(scam.channel) }}</p>
						</div>
						<button
							v-if="status === 'open'"
							type="button"
							class="btn-secondary btn-sm"
							:aria-label="t('challenges.practiceLabel', { sender: localized(scam.sender) })"
							@click="playing = scam"
						>
							{{ t("challenges.practice") }}
						</button>
						<span v-else class="chip" :class="STATUS_TONES[status]">
							{{ t(`challenges.status.${status}`) }}
						</span>
					</li>
				</ul>
			</section>
		</LoadState>
	</div>
</template>
