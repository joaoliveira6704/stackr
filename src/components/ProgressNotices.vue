<!-- Small news about progress, such as a new badge. They leave on their own
after a moment, or when the user closes them. Mounted once, in App.vue. -->
<script setup lang="ts">
import { onUnmounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import { STREAK_DAY_REWARD } from "../lib/rewards";
import { type Notice, useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";

const NOTICE_MS = 7000;

const progress = useProgressStore();
const { t, n } = useI18n();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

watch(
	() => progress.notices.map((notice) => notice.id),
	(ids) => {
		for (const id of ids) {
			if (timers.has(id)) continue;
			timers.set(id, setTimeout(() => progress.dismissNotice(id), NOTICE_MS));
		}
	},
	{ immediate: true },
);
onUnmounted(() => {
	for (const timer of timers.values()) clearTimeout(timer);
});

function titleOf(notice: Notice) {
	return notice.kind === "badge"
		? t("notices.badge", { name: t(`badges.items.${notice.badge}.name`) })
		: t("notices.streak", { days: n(notice.days) }, notice.days);
}

function detailOf(notice: Notice) {
	return notice.kind === "badge"
		? t("notices.badgeDetail")
		: t("notices.streakDetail", { ...STREAK_DAY_REWARD });
}
</script>

<template>
	<div
		role="status"
		class="fixed inset-x-4 top-4 z-50 ml-auto flex max-w-sm flex-col gap-2 print:hidden"
		:class="{ 'pointer-events-none': !progress.notices.length }"
	>
		<div
			v-for="notice in progress.notices"
			:key="notice.id"
			class="popover flex items-center gap-3 p-4"
			data-notice
		>
			<span class="icon-tile icon-tile-sm" :class="notice.kind === 'badge' ? 'tone-sun' : 'tone-tangerine'">
				<AppIcon :name="notice.kind === 'badge' ? 'badge' : 'flame'" :size="18" />
			</span>
			<div class="min-w-0 flex-1">
				<p class="font-bold">{{ titleOf(notice) }}</p>
				<p class="text-sm text-ink-muted">{{ detailOf(notice) }}</p>
			</div>
			<button type="button" class="btn-ghost btn-sm" @click="progress.dismissNotice(notice.id)">
				{{ t("notices.close") }}
			</button>
		</div>
	</div>
</template>
