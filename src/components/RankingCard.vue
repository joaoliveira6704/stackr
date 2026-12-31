<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { todayKey, weekStartOf } from "../lib/calendar";
import { buildRanking, fetchRankedUsers, type Nickname } from "../lib/ranking";
import type { Track } from "../lib/tracks";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";
import LoadState from "./LoadState.vue";

const props = defineProps<{ userId: string; track: Track }>();

const progress = useProgressStore();
const { t, n } = useI18n();
const { data, loading, error, reload } = useLoad(fetchRankedUsers);

// The user's own XP comes from the store, which is ahead of what is saved.
const rows = computed(() =>
	buildRanking(
		data.value ?? [],
		{ id: props.userId, xp: progress.weeklyXpByTrack[props.track] ?? 0 },
		props.track,
		weekStartOf(todayKey()),
	),
);

function nameOf({ animal, number }: Nickname) {
	return `${t(`ranking.animals.${animal}`)} ${number}`;
}
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="ranking-title">
		<div>
			<h2 id="ranking-title" class="text-subheading">{{ t("ranking.title") }}</h2>
			<p class="text-sm text-ink-muted">
				{{ t("ranking.subtitle", { track: t(`tracks.${track}.name`) }) }}
			</p>
		</div>
		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('ranking.loading')"
			@retry="reload"
		>
			<ol class="divide-y divide-line">
				<li
					v-for="row in rows"
					:key="nameOf(row.nickname)"
					class="flex items-center gap-4 py-3"
					:class="{ 'font-bold': row.isMe }"
					:data-me="row.isMe || undefined"
				>
					<span class="w-6 text-ink-muted tabular-nums">{{ n(row.position) }}</span>
					<span class="min-w-0 flex-1 truncate">{{ nameOf(row.nickname) }}</span>
					<span v-if="row.isMe" class="chip tone-brand">{{ t("ranking.you") }}</span>
					<span class="text-right tabular-nums">{{ t("ranking.xp", { xp: n(row.xp) }) }}</span>
				</li>
			</ol>
			<p v-if="rows.length === 1" class="text-sm text-ink-muted">{{ t("ranking.alone") }}</p>
		</LoadState>
		<p class="text-xs text-ink-muted">{{ t("ranking.note") }}</p>
	</section>
</template>
