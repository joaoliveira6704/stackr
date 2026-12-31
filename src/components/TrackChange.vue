<!-- Says exactly what a change of track keeps and what it changes, before
anything is saved. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { Track } from "../lib/tracks";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import { TRACK_ICONS } from "./icons";
import StatRow from "./StatRow.vue";
import { TONE_CLASSES, TRACK_TONES } from "./tones";

const props = defineProps<{ from: Track; to: Track; pending: boolean }>();
defineEmits<{ confirm: []; cancel: [] }>();

const progress = useProgressStore();
const { t, n } = useI18n();

const names = computed(() => ({
	from: t(`tracks.${props.from}.name`),
	to: t(`tracks.${props.to}.name`),
}));
const kept = computed(
	() =>
		[
			{ key: "xp", icon: "sparkle", tone: "grape", value: progress.xp },
			{ key: "stacks", icon: "stacks", tone: "sun", value: progress.stacks },
			{
				key: "purchases",
				icon: "shop",
				tone: "brand",
				value: progress.unlockedContent.length,
			},
			{
				key: "lessons",
				icon: "book",
				tone: "brand",
				value: progress.completedLessons.length,
			},
			{ key: "badges", icon: "badge", tone: "sun", value: progress.badges.length },
			{ key: "streak", icon: "flame", tone: "tangerine", value: progress.streak },
		] as const,
);
const weeklyXpThere = computed(() => progress.weeklyXpByTrack[props.to] ?? 0);
</script>

<template>
	<section class="flex flex-col gap-6">
		<div class="flex flex-col items-start gap-3">
			<span class="icon-tile icon-tile-xl" :class="TONE_CLASSES[TRACK_TONES[to]]">
				<AppIcon :name="TRACK_ICONS[to]" :size="30" />
			</span>
			<h1 class="text-title">{{ t("trackChange.title", names) }}</h1>
			<p class="text-ink-muted">{{ t(`tracks.${to}.description`) }}</p>
		</div>
		<div class="card">
			<h2 class="text-subheading">{{ t("trackChange.keptTitle") }}</h2>
			<div class="divide-y divide-line">
				<StatRow
					v-for="item in kept"
					:key="item.key"
					:icon="item.icon"
					:tone="item.tone"
					:title="t(`trackChange.kept.${item.key}`)"
					:value="n(item.value)"
				/>
			</div>
			<p class="text-sm text-ink-muted">{{ t("trackChange.purchasesNote") }}</p>
		</div>
		<div class="card flex flex-col gap-3">
			<h2 class="text-subheading">{{ t("trackChange.changesTitle") }}</h2>
			<ul class="flex list-disc flex-col gap-2 pl-5">
				<li>{{ t("trackChange.changes.home", names) }}</li>
				<li>{{ t("trackChange.changes.ranking", { ...names, xp: n(weeklyXpThere) }) }}</li>
			</ul>
		</div>
		<div class="flex flex-col gap-3 sm:flex-row">
			<button type="button" class="btn-primary" :disabled="pending" @click="$emit('confirm')">
				{{ t("trackChange.confirm", names) }}
			</button>
			<button type="button" class="btn-secondary" :disabled="pending" @click="$emit('cancel')">
				{{ t("trackChange.cancel", names) }}
			</button>
		</div>
	</section>
</template>
