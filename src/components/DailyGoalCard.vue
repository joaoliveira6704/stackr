<!-- The minutes the user aims for each day, how today is going, and the saved
days that protect the streak. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { todayKey } from "../lib/calendar";
import { DAILY_GOALS, minutesOn } from "../lib/daily-goal";
import { DAYS_FOR_SAVED_DAY, MAX_SAVED_DAYS } from "../lib/streak";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import ProgressBar from "./ProgressBar.vue";

const progress = useProgressStore();
const { t, n } = useI18n();

const minutes = computed(() => minutesOn(progress.studied, todayKey()));
const isDone = computed(() => minutes.value >= progress.dailyGoal);
const label = computed(() =>
	t("dailyGoal.progress", { done: n(minutes.value), goal: n(progress.dailyGoal) }),
);
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="goal-title">
		<div class="flex items-start gap-4">
			<span class="icon-tile" :class="isDone ? 'tone-brand' : 'tone-grape'">
				<AppIcon :name="isDone ? 'check' : 'clock'" />
			</span>
			<div>
				<h2 id="goal-title" class="text-subheading">{{ t("dailyGoal.title") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("dailyGoal.detail") }}</p>
			</div>
		</div>
		<div class="flex flex-col gap-2">
			<ProgressBar :value="minutes" :max="progress.dailyGoal" :label="label" />
			<div class="flex justify-between gap-4 text-sm text-ink-muted tabular-nums">
				<p>{{ label }}</p>
				<p v-if="isDone" class="font-semibold text-brand-strong">{{ t("dailyGoal.done") }}</p>
			</div>
		</div>
		<div class="flex gap-2" role="group" :aria-label="t('dailyGoal.choose')">
			<button
				v-for="goal in DAILY_GOALS"
				:key="goal"
				type="button"
				class="btn-secondary btn-toggle btn-sm"
				:aria-pressed="progress.dailyGoal === goal"
				@click="progress.setDailyGoal(goal)"
			>
				{{ t("dailyGoal.minutes", { minutes: n(goal) }) }}
			</button>
		</div>
		<div class="mt-auto flex items-start gap-3 border-t border-line pt-4" data-saved-days>
			<AppIcon name="shield" :size="18" class="mt-0.5 shrink-0 text-tangerine-strong" />
			<div class="text-sm">
				<p class="font-semibold">
					{{ t("dailyGoal.savedDays", { count: progress.savedDays }, progress.savedDays) }}
				</p>
				<p class="text-ink-muted">
					{{ t("dailyGoal.savedDaysDetail", { days: DAYS_FOR_SAVED_DAY, max: MAX_SAVED_DAYS }) }}
				</p>
			</div>
		</div>
	</section>
</template>
