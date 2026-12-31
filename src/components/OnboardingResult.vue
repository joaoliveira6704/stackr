<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
	isBeginner,
	MAX_KNOWLEDGE,
	MAX_RISK,
	ONBOARDING_XP,
	type OnboardingScore,
} from "../lib/onboarding";
import { TRACKS, type Track } from "../lib/tracks";
import AppIcon from "./AppIcon.vue";
import { TRACK_ICONS } from "./icons";
import ProgressLine from "./ProgressLine.vue";
import { TONE_CLASSES, TRACK_TONES } from "./tones";

const props = defineProps<{
	track: Track;
	score: OnboardingScore;
	earnedXp: boolean;
	pending: boolean;
}>();
defineEmits<{ continue: []; retake: []; choose: [track: Track] }>();

const otherTracks = computed(() => TRACKS.filter((track) => track !== props.track));
// Liking risk and competition says nothing about knowing the basics, so a
// beginner in the Arena is pointed to them and stays in the Arena.
const needsBasics = computed(
	() => props.track === "arena" && isBeginner(props.score),
);

const { t } = useI18n();
</script>

<template>
	<div class="flex flex-col gap-6">
		<div class="flex animate-reveal flex-col items-start gap-3 motion-reduce:animate-none">
			<span class="icon-tile icon-tile-xl" :class="TONE_CLASSES[TRACK_TONES[track]]">
				<AppIcon :name="TRACK_ICONS[track]" :size="30" />
			</span>
			<span class="chip tone-brand mt-2">{{ t("onboarding.result.eyebrow") }}</span>
			<h1 class="text-title sm:text-display">
				{{ t(`tracks.${track}.name`) }}
			</h1>
			<p class="text-lead text-ink-muted">{{ t(`tracks.${track}.tagline`) }}</p>
		</div>

		<section class="card flex flex-col gap-5">
			<div>
				<h2 class="text-sm text-ink-muted">{{ t("onboarding.result.why") }}</h2>
				<p class="mt-1.5 text-ink">{{ t(`tracks.${track}.reason`) }}</p>
			</div>
			<div class="border-t border-line pt-5">
				<h2 class="text-sm text-ink-muted">
					{{ t("onboarding.result.whatYouLearn") }}
				</h2>
				<p class="mt-1.5 text-ink">{{ t(`tracks.${track}.description`) }}</p>
			</div>
		</section>

		<section class="card flex flex-col gap-4">
			<h2 class="text-subheading">{{ t("onboarding.result.scoresTitle") }}</h2>
			<ProgressLine
				:label="t('onboarding.result.knowledge')"
				:value="score.knowledge"
				:max="MAX_KNOWLEDGE"
			/>
			<ProgressLine :label="t('onboarding.result.risk')" :value="score.risk" :max="MAX_RISK" />
			<p class="text-sm text-ink-muted">{{ t("onboarding.result.scoresNote") }}</p>
			<p v-if="needsBasics" class="card-tint tone-brand text-sm text-ink">
				{{ t("onboarding.result.basics") }}
			</p>
		</section>

		<section v-if="earnedXp" class="card flex items-center gap-4">
			<span class="icon-tile tone-sun">
				<AppIcon name="trophy" />
			</span>
			<div class="flex-1">
				<p class="font-semibold">{{ t("onboarding.result.reward") }}</p>
				<p class="text-sm text-ink-muted">{{ t("onboarding.result.rewardDetail") }}</p>
			</div>
			<p class="text-heading text-brand-strong tabular-nums">
				{{ t("onboarding.result.xp", { amount: ONBOARDING_XP }) }}
			</p>
		</section>

		<section class="card flex flex-col gap-3">
			<h2 class="text-subheading">{{ t("onboarding.result.otherTitle") }}</h2>
			<p class="text-sm text-ink-muted">{{ t("onboarding.result.otherDetail") }}</p>
			<div v-for="other in otherTracks" :key="other" class="flex items-center gap-4">
				<span class="icon-tile" :class="TONE_CLASSES[TRACK_TONES[other]]">
					<AppIcon :name="TRACK_ICONS[other]" />
				</span>
				<div class="min-w-0 flex-1">
					<p class="font-bold">{{ t(`tracks.${other}.name`) }}</p>
					<p class="text-sm text-ink-muted">{{ t(`tracks.${other}.tagline`) }}</p>
				</div>
				<button
					type="button"
					class="btn-secondary btn-sm shrink-0"
					:disabled="pending"
					:aria-label="t('onboarding.result.chooseLabel', { track: t(`tracks.${other}.name`) })"
					@click="$emit('choose', other)"
				>
					{{ t("onboarding.result.choose") }}
				</button>
			</div>
		</section>

		<div class="flex flex-col gap-3 sm:flex-row">
			<button type="button" class="btn-primary" @click="$emit('continue')">
				{{ t("onboarding.result.continue") }}
				<AppIcon name="arrowRight" :size="18" />
			</button>
			<button type="button" class="btn-secondary" @click="$emit('retake')">
				{{ t("onboarding.result.retake") }}
			</button>
		</div>
	</div>
</template>
