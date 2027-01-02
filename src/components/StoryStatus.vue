<!-- What the user has left in the story: money, savings and peace of mind. -->
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { MAX_CALM, type StoryState } from "../lib/story";
import ProgressBar from "./ProgressBar.vue";

defineProps<{ state: StoryState }>();
const { t, n } = useI18n();
</script>

<template>
	<dl class="card grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3" aria-live="polite" data-story-status>
		<div>
			<dt class="text-sm text-ink-muted">{{ t("story.money") }}</dt>
			<dd
				class="text-heading tabular-nums"
				:class="{ 'text-cherry-strong': state.money < 0 }"
			>
				{{ n(state.money, "currency") }}
			</dd>
		</div>
		<div>
			<dt class="text-sm text-ink-muted">{{ t("story.savings") }}</dt>
			<dd class="text-heading tabular-nums">{{ n(state.savings, "currency") }}</dd>
		</div>
		<div class="col-span-2 flex flex-col gap-2 sm:col-span-1">
			<dt class="text-sm text-ink-muted">{{ t("story.calm") }}</dt>
			<dd class="my-auto">
				<ProgressBar
					:value="state.calm"
					:max="MAX_CALM"
					:label="t('story.calm')"
					colour="var(--color-grape)"
				/>
			</dd>
		</div>
	</dl>
</template>
