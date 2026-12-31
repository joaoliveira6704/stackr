<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { todayKey } from "../lib/calendar";
import { canReview, REVIEW_QUESTIONS } from "../lib/daily-review";
import { REVIEW_XP_PER_RIGHT } from "../lib/rewards";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";

const progress = useProgressStore();
const { t, n } = useI18n();

const state = computed(() => {
	if (progress.reviewedOn === todayKey()) return "done";
	return canReview(progress.completedLessons) ? "ready" : "locked";
});
const DETAILS = {
	done: "review.cardDone",
	ready: "review.cardReady",
	locked: "review.cardLocked",
} as const;
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="review-title" :data-review="state">
		<div class="flex items-start gap-4">
			<span class="icon-tile" :class="state === 'locked' ? 'tone-neutral' : 'tone-brand'">
				<AppIcon :name="state === 'locked' ? 'lock' : state === 'done' ? 'check' : 'review'" />
			</span>
			<div>
				<h2 id="review-title" class="text-subheading">{{ t("review.title") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("review.subtitle") }}</p>
			</div>
		</div>
		<p>
			{{ t(DETAILS[state], { total: REVIEW_QUESTIONS, done: n(progress.completedLessons.length) }) }}
		</p>
		<div v-if="state === 'ready'" class="mt-auto flex flex-wrap items-center gap-3">
			<RouterLink to="/review" class="btn-secondary btn-sm">
				{{ t("review.start") }}
				<AppIcon name="arrowRight" :size="16" />
			</RouterLink>
			<span class="chip tone-grape">
				{{ t("review.reward", { xp: n(REVIEW_XP_PER_RIGHT) }) }}
			</span>
		</div>
	</section>
</template>
