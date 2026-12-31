<!-- Steps with the user's own money that put the lessons to work. A mission
turns collectable by itself once the budget shows it was done. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { type MissionFacts, missionRows } from "../lib/money-missions";
import { MISSION_REWARD } from "../lib/rewards";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import RewardChips from "./RewardChips.vue";

const props = defineProps<{ facts: MissionFacts }>();

const progress = useProgressStore();
const { t, n } = useI18n();

const rows = computed(() => missionRows(props.facts, progress.completedMissions));
const doneCount = computed(() => rows.value.filter(({ status }) => status === "done").length);

const LOOKS = {
	todo: { tone: "tone-neutral", icon: "target" },
	ready: { tone: "tone-sun", icon: "gift" },
	done: { tone: "tone-brand", icon: "check" },
} as const;
</script>

<template>
	<section class="card flex flex-col gap-2" aria-labelledby="missions-title">
		<header class="flex flex-wrap items-end justify-between gap-2">
			<div>
				<h2 id="missions-title" class="text-heading">{{ t("missions.title") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("missions.subtitle") }}</p>
			</div>
			<span class="chip tone-sun tabular-nums">
				{{ t("missions.count", { done: n(doneCount), total: n(rows.length) }) }}
			</span>
		</header>
		<ul class="divide-y divide-line">
			<li
				v-for="row in rows"
				:key="row.id"
				class="flex flex-wrap items-center gap-4 py-3.5"
				:data-mission="row.id"
				:data-status="row.status"
			>
				<span class="icon-tile" :class="LOOKS[row.status].tone">
					<AppIcon :name="LOOKS[row.status].icon" />
				</span>
				<div class="min-w-0 flex-1 basis-40">
					<p class="font-bold">{{ t(`missions.items.${row.id}.name`) }}</p>
					<p class="text-sm text-ink-muted">{{ t(`missions.items.${row.id}.detail`) }}</p>
				</div>
				<RewardChips v-if="row.status !== 'done'" :reward="MISSION_REWARD" />
				<button
					v-if="row.status === 'ready'"
					type="button"
					class="btn-primary btn-sm"
					:aria-label="t('missions.collectLabel', { name: t(`missions.items.${row.id}.name`) })"
					@click="progress.completeMission(row.id)"
				>
					{{ t("missions.collect") }}
				</button>
				<span v-else class="chip" :class="LOOKS[row.status].tone">
					{{ t(`missions.${row.status}`) }}
				</span>
			</li>
		</ul>
	</section>
</template>
