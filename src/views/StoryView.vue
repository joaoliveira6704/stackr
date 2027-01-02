<!-- An interactive story: a month with little money, where every choice
changes what is left, what happens later and how it ends. -->
<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import RewardChips from "../components/RewardChips.vue";
import StatRow from "../components/StatRow.vue";
import StoryStatus from "../components/StoryStatus.vue";
import type { StoryChoice, StoryEnding } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { fetchStory } from "../lib/content-api";
import type { MascotMoment } from "../lib/mascot";
import { STORY_MINUTES } from "../lib/pacing";
import type { Reward } from "../lib/rewards";
import {
	endingFor,
	nextScene,
	openChoices,
	type StoryStep,
	storyState,
} from "../lib/story";
import { useLoad } from "../lib/use-load";
import { useProgressStore } from "../stores/progress";

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();
const { data: story, loading, error, reload } = useLoad(fetchStory);

const ENDING_MOMENTS: Record<StoryEnding["tone"], MascotMoment> = {
	good: "storyGood",
	mixed: "storyMixed",
	bad: "storyBad",
};
const ENDING_TONES: Record<StoryEnding["tone"], string> = {
	good: "tone-brand",
	mixed: "tone-sun",
	bad: "tone-tangerine",
};

const started = ref(false);
const steps = ref<StoryStep[]>([]);
/** The choice just made, whose outcome is on screen. */
const latest = ref<StoryStep | null>(null);
const ended = ref<{ ending: StoryEnding; reward: Reward } | null>(null);
const heading = ref<HTMLElement | null>(null);

const state = computed(() =>
	story.value ? storyState(story.value, steps.value) : null,
);
const scene = computed(() => {
	if (latest.value) return latest.value.scene;
	return story.value ? nextScene(story.value, steps.value) : null;
});
const choices = computed(() =>
	scene.value && state.value ? openChoices(scene.value, state.value) : [],
);
const endingsFound = computed(() =>
	story.value ? (progress.storyEndings[story.value.id] ?? []) : [],
);

// A new scene replaces the old one in place, so the screen reader and the
// keyboard are taken back to its title.
async function focusHeading() {
	await nextTick();
	heading.value?.focus();
}

function start() {
	steps.value = [];
	latest.value = null;
	ended.value = null;
	started.value = true;
	void focusHeading();
}

function choose(choice: StoryChoice) {
	if (!scene.value) return;
	const step = { scene: scene.value, choice };
	steps.value = [...steps.value, step];
	latest.value = step;
}

function goOn() {
	latest.value = null;
	if (!scene.value) finish();
	void focusHeading();
}

function finish() {
	if (!story.value || !state.value) return;
	const ending = endingFor(story.value, state.value);
	progress.logStudy(STORY_MINUTES);
	ended.value = {
		ending,
		reward: progress.finishStory(story.value.id, ending.id),
	};
}

function costOf({ money, savings }: StoryChoice): string {
	return n(money || savings, "signedCurrency");
}
</script>

<template>
	<div class="mx-auto flex max-w-2xl flex-col gap-6">
		<RouterLink to="/dashboard" class="btn-ghost btn-sm self-start">
			<AppIcon name="arrowLeft" :size="16" />
			{{ t("review.back") }}
		</RouterLink>

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('story.loading')"
			@retry="reload"
		>
			<template v-if="story && state">
				<section v-if="!started" class="card flex flex-col gap-5">
					<div>
						<h1 class="text-title sm:text-display">{{ localized(story.title) }}</h1>
						<p class="mt-3 text-lead text-ink-muted">{{ localized(story.intro) }}</p>
					</div>
					<MascotSays moment="storyIntro" />
					<p v-if="endingsFound.length" class="text-sm font-semibold">
						{{ t("story.endingsFound", { done: n(endingsFound.length), total: n(story.endings.length) }) }}
					</p>
					<button type="button" class="btn-primary self-start" @click="start">
						{{ t("story.start") }}
						<AppIcon name="arrowRight" :size="18" />
					</button>
				</section>

				<template v-else>
					<StoryStatus :state="state" />

					<section v-if="ended" class="card flex flex-col gap-5" data-ending>
						<div class="flex flex-col items-start gap-3">
							<span class="chip" :class="ENDING_TONES[ended.ending.tone]">
								{{ t("story.ending") }}
							</span>
							<h1 ref="heading" tabindex="-1" class="text-title outline-none">
								{{ localized(ended.ending.title) }}
							</h1>
							<p>{{ localized(ended.ending.text) }}</p>
						</div>
						<MascotSays :moment="ENDING_MOMENTS[ended.ending.tone]" />
						<RewardChips :reward="ended.reward" />
						<p class="text-sm text-ink-muted">
							{{ t("story.endingsFound", { done: n(endingsFound.length), total: n(story.endings.length) }) }}
						</p>
						<div class="flex flex-wrap gap-3">
							<button type="button" class="btn-primary" @click="start">{{ t("story.replay") }}</button>
							<RouterLink to="/budget" class="btn-secondary">{{ t("story.toBudget") }}</RouterLink>
						</div>
						<div class="border-t border-line pt-5">
							<h2 class="text-subheading">{{ t("story.yourChoices") }}</h2>
							<div class="divide-y divide-line">
								<StatRow
									v-for="step in steps"
									:key="step.scene.id"
									:title="localized(step.choice.label)"
									:detail="t('story.dayAndScene', { day: n(step.scene.day), scene: localized(step.scene.title) })"
									:value="costOf(step.choice)"
								/>
							</div>
						</div>
					</section>

					<section v-else-if="scene" class="card flex flex-col gap-5" :data-scene="scene.id">
						<div class="flex flex-col items-start gap-3">
							<span class="chip tone-grape tabular-nums">
								<AppIcon name="calendar" :size="14" />
								{{ t("story.day", { day: n(scene.day) }) }}
							</span>
							<h1 ref="heading" tabindex="-1" class="text-title outline-none">
								{{ localized(scene.title) }}
							</h1>
							<p class="text-lead">{{ localized(scene.text) }}</p>
						</div>

						<div v-if="latest" class="flex flex-col gap-5" aria-live="polite">
							<div class="card-tint tone-grape">
								<div class="flex justify-between gap-4 font-bold">
									<p>{{ localized(latest.choice.label) }}</p>
									<p class="shrink-0 tabular-nums">{{ costOf(latest.choice) }}</p>
								</div>
								<p class="mt-2 text-ink">{{ localized(latest.choice.outcome) }}</p>
							</div>
							<button type="button" class="btn-primary self-end" @click="goOn">
								{{ t("story.goOn") }}
								<AppIcon name="arrowRight" :size="18" />
							</button>
						</div>
						<div v-else class="flex flex-col gap-3" role="group" :aria-label="t('story.choose')">
							<button
								v-for="choice in choices"
								:key="choice.id"
								type="button"
								class="choice text-left font-semibold"
								:data-choice="choice.id"
								@click="choose(choice)"
							>
								<span class="flex-1">{{ localized(choice.label) }}</span>
								<AppIcon name="arrowRight" :size="18" class="shrink-0 text-ink-muted" />
							</button>
						</div>
					</section>
				</template>
			</template>
		</LoadState>
	</div>
</template>
