<!-- Lets the user pick how Tostão talks, with a sample of the voice. -->
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { MASCOT_NAME, MASCOT_VOICES } from "../lib/mascot";
import { useProgressStore } from "../stores/progress";
import MascotFigure from "./MascotFigure.vue";
import MascotSays from "./MascotSays.vue";

const progress = useProgressStore();
const { t } = useI18n();
</script>

<template>
	<section class="card flex flex-col gap-5" aria-labelledby="mascot-title">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<div>
				<h2 id="mascot-title" class="text-subheading">{{ MASCOT_NAME }}</h2>
				<p class="text-sm text-ink-muted">{{ t("mascot.settingsDetail") }}</p>
			</div>
			<div class="flex flex-wrap gap-2" role="group" :aria-label="t('mascot.voiceLabel')">
				<button
					v-for="voice in MASCOT_VOICES"
					:key="voice"
					type="button"
					class="btn-secondary btn-toggle btn-sm"
					:aria-pressed="progress.mascotVoice === voice"
					@click="progress.setMascotVoice(voice)"
				>
					{{ t(`mascot.voices.${voice}`) }}
				</button>
			</div>
		</div>
		<div aria-live="polite">
			<MascotSays moment="quizPassed" />
			<div v-if="progress.mascotVoice === 'quiet'" class="flex items-center gap-4">
				<MascotFigure mood="calm" />
				<p class="text-sm text-ink-muted">{{ t("mascot.quietDetail") }}</p>
			</div>
		</div>
	</section>
</template>
