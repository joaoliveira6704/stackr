<script setup lang="ts">
import { useI18n } from "vue-i18n";
import ProgressBar from "./ProgressBar.vue";

defineProps<{ label: string; value: number; max: number }>();

const { n } = useI18n();
</script>

<template>
	<div class="flex flex-col gap-2">
		<div class="flex justify-between gap-4 text-sm">
			<span class="font-semibold">{{ label }}</span>
			<span class="text-ink-muted tabular-nums">{{ n(value) }}/{{ n(max) }}</span>
		</div>
		<ProgressBar :value="value" :max="max" :label="label" />
	</div>
</template>
