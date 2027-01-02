<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
	goalProgress,
	monthFromNow,
	type SavingsGoal,
} from "../lib/savings-goals";
import AppIcon from "./AppIcon.vue";
import MascotSays from "./MascotSays.vue";
import ProgressBar from "./ProgressBar.vue";

const props = defineProps<{ goal: SavingsGoal }>();
defineEmits<{ deposit: []; edit: []; remove: [] }>();
const { t, n, d } = useI18n();

const progress = computed(() => goalProgress(props.goal));
const status = computed(() =>
	progress.value.reached
		? t("goals.reached")
		: t("goals.remaining", { amount: n(progress.value.remaining, "currency") }),
);
const forecast = computed(() => {
	const { months } = progress.value;
	if (months === null) return t("goals.noForecast");
	return t("goals.forecast", {
		monthly: n(props.goal.monthly, "currency"),
		date: d(monthFromNow(months, new Date()), "monthYear"),
	});
});
</script>

<template>
	<article class="card flex flex-col gap-4" :data-reached="progress.reached || undefined">
		<header class="flex items-start justify-between gap-2">
			<span class="icon-tile" :class="progress.reached ? 'tone-brand' : 'tone-grape'">
				<AppIcon :name="progress.reached ? 'trophy' : (goal.icon ?? 'savings')" />
			</span>
			<div class="flex gap-2">
				<button
					type="button"
					class="btn-secondary btn-icon"
					:aria-label="t('goals.edit', { name: goal.name })"
					@click="$emit('edit')"
				>
					<AppIcon name="manual" :size="16" />
				</button>
				<button
					type="button"
					class="btn-secondary btn-icon"
					:aria-label="t('goals.remove', { name: goal.name })"
					@click="$emit('remove')"
				>
					<AppIcon name="remove" :size="16" />
				</button>
			</div>
		</header>
		<div class="min-w-0">
			<h3 class="truncate text-subheading">{{ goal.name }}</h3>
			<p class="flex flex-wrap items-baseline gap-x-2 tabular-nums">
				<span class="text-heading">{{ n(goal.saved, "currency") }}</span>
				<span class="text-sm text-ink-muted">
					{{ t("goals.of", { target: n(goal.target, "currency") }) }}
				</span>
			</p>
		</div>
		<div class="flex flex-col gap-2">
			<ProgressBar :value="goal.saved" :max="goal.target" :label="goal.name" />
			<div class="flex justify-between gap-4 text-sm tabular-nums">
				<p class="font-semibold">{{ status }}</p>
				<p class="text-ink-muted">{{ n(progress.percent) }}%</p>
			</div>
		</div>
		<MascotSays v-if="progress.reached" moment="savingsReached" stacked />
		<template v-else>
			<p class="text-sm text-ink-muted">{{ forecast }}</p>
			<button
				type="button"
				class="btn-primary btn-sm w-full"
				:aria-label="t('goals.depositLabel', { name: goal.name })"
				@click="$emit('deposit')"
			>
				<AppIcon name="add" :size="16" />
				{{ t("goals.deposit") }}
			</button>
		</template>
	</article>
</template>
