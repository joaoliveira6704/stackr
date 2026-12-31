<!-- Tostão next to what it has to say about a moment, in the voice the user
picked. It draws nothing when the user asked for quiet. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { MASCOT_MOODS, MASCOT_NAME, type MascotMoment } from "../lib/mascot";
import { useProgressStore } from "../stores/progress";
import MascotFigure from "./MascotFigure.vue";

const props = defineProps<{
	moment: MascotMoment;
	/** Puts the bubble below the figure, for narrow cards. */
	stacked?: boolean;
}>();

const progress = useProgressStore();
const { t, n } = useI18n();

const line = computed(() =>
	t(`mascot.lines.${progress.mascotVoice}.${props.moment}`, {
		days: n(progress.streak),
	}),
);
</script>

<template>
	<div
		v-if="progress.mascotVoice !== 'quiet'"
		class="group flex items-center gap-4 data-stacked:flex-col data-stacked:items-start"
		:data-stacked="stacked || undefined"
		data-mascot
	>
		<MascotFigure :mood="MASCOT_MOODS[moment]" />
		<div class="glass min-w-0 rounded-card rounded-bl-none px-5 py-4 group-data-stacked:rounded-tl-none group-data-stacked:rounded-bl-card">
			<p class="text-sm font-semibold text-brand-strong">{{ MASCOT_NAME }}</p>
			<p>{{ line }}</p>
		</div>
	</div>
</template>
