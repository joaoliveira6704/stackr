<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";

const progress = useProgressStore();
const { t, n } = useI18n();
const found = computed(() => Object.values(progress.storyEndings).flat().length);
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="story-title">
		<div class="flex items-start gap-4">
			<span class="icon-tile tone-grape"><AppIcon name="story" /></span>
			<div>
				<h2 id="story-title" class="text-subheading">{{ t("story.cardTitle") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("story.cardDetail") }}</p>
			</div>
		</div>
		<p v-if="found" class="text-sm font-semibold">
			{{ t("story.cardFound", { count: n(found) }, found) }}
		</p>
		<RouterLink to="/story" class="btn-secondary btn-sm mt-auto self-start">
			{{ t(found ? "story.replay" : "story.start") }}
			<AppIcon name="arrowRight" :size="16" />
		</RouterLink>
	</section>
</template>
