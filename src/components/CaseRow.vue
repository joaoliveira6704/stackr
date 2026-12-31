<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { PracticalCase } from "../content/types";
import { useLocalized } from "../content/use-localized";
import type { StepStatus } from "../lib/learning";
import AppIcon from "./AppIcon.vue";
import { LESSON_STATUS_LOOK } from "./lesson-status";
import { TONE_CLASSES } from "./tones";

const props = defineProps<{ item: PracticalCase; status: StepStatus }>();

const { t } = useI18n();
const localized = useLocalized();
const isOpen = computed(() => props.status !== "locked");
const tone = computed(() => TONE_CLASSES[LESSON_STATUS_LOOK[props.status].tone]);
</script>

<template>
	<component
		:is="isOpen ? 'RouterLink' : 'div'"
		:to="isOpen ? `/cases/${item.id}` : undefined"
		:title="isOpen ? undefined : t('cases.locked')"
		:aria-disabled="isOpen ? undefined : 'true'"
		class="flex items-center gap-4 rounded-field p-3 transition-colors"
		:class="isOpen ? 'hover:bg-glass-strong' : 'opacity-60'"
		data-case
	>
		<span class="icon-tile" :class="tone">
			<AppIcon :name="status === 'available' ? 'target' : LESSON_STATUS_LOOK[status].icon" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="font-bold">{{ localized(item.title) }}</p>
			<p class="truncate text-sm text-ink-muted">{{ t("cases.tag") }}</p>
		</div>
		<span class="chip" :class="tone">{{ t(`learn.status.${status}`) }}</span>
	</component>
</template>
