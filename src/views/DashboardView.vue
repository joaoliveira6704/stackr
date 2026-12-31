<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import ChallengeCard from "../components/ChallengeCard.vue";
import CompoundCard from "../components/CompoundCard.vue";
import DailyGoalCard from "../components/DailyGoalCard.vue";
import DailyReviewCard from "../components/DailyReviewCard.vue";
import GlossaryCard from "../components/GlossaryCard.vue";
import type { IconName } from "../components/icons";
import LevelCard from "../components/LevelCard.vue";
import LoadState from "../components/LoadState.vue";
import MascotSays from "../components/MascotSays.vue";
import NextStepCard from "../components/NextStepCard.vue";
import RankingCard from "../components/RankingCard.vue";
import StatCard from "../components/StatCard.vue";
import StoryCard from "../components/StoryCard.vue";
import type { Tone } from "../components/tones";
import UserAvatar from "../components/UserAvatar.vue";
import { todayKey } from "../lib/calendar";
import { minutesOn } from "../lib/daily-goal";
import { canReview } from "../lib/daily-review";
import { nextLessonId } from "../lib/learning";
import { dashboardMoment } from "../lib/mascot";
import { estimatePace } from "../lib/pacing";
import { seesRanking } from "../lib/ranking";
import { levelProgress } from "../lib/rewards";
import { useAuth } from "../lib/use-auth";
import { useTrackContent } from "../lib/use-track-content";
import { useProgressStore } from "../stores/progress";

const { user } = useAuth();
const progress = useProgressStore();
const { t, n } = useI18n();
const { data, loading, error, reload } = useTrackContent();

const track = computed(() => user.value?.track ?? null);
const showsRanking = computed(() => seesRanking(progress.showRanking, track.value));

// Counts from the next lesson on, so the time matches what is really left.
const pace = computed(() => {
	const { remainingXp, nextLevel } = levelProgress(progress.xp);
	if (!data.value || !nextLevel || !nextLessonId(data.value.content, progress)) return null;
	const ahead = data.value.lessons.filter(
		(lesson) => !progress.completedLessons.includes(lesson.id),
	);
	return estimatePace(remainingXp, ahead);
});

const mascotMoment = computed(() => {
	const today = todayKey();
	return dashboardMoment({
		finishedLessons: progress.completedLessons.length,
		lessonsToReview: progress.lessonsToReview.length,
		streak: progress.streak,
		protectedToday: progress.protectedOn === today,
		goalDone: minutesOn(progress.studied, today) >= progress.dailyGoal,
		reviewReady:
			progress.reviewedOn !== today && canReview(progress.completedLessons),
	});
});

const firstName = computed(() => user.value?.name.split(" ")[0] ?? "");

interface Stat {
	key: "xp" | "stacks" | "streak" | "lessons";
	icon: IconName;
	tone: Tone;
	value: number;
}

const stats = computed<Stat[]>(() => [
	{ key: "xp", icon: "sparkle", tone: "grape", value: progress.xp },
	{ key: "stacks", icon: "stacks", tone: "sun", value: progress.stacks },
	{ key: "streak", icon: "flame", tone: "tangerine", value: progress.streak },
	{
		key: "lessons",
		icon: "book",
		tone: "brand",
		value: progress.completedLessons.length,
	},
]);
</script>

<template>
	<div class="flex flex-col gap-8">
		<div class="flex items-center gap-5">
			<UserAvatar :seed="user?.id ?? ''" size="large" />
			<div class="min-w-0">
				<h1 class="text-title sm:text-display">
					{{ t("dashboard.greeting", { name: firstName }) }}
				</h1>
				<p class="mt-2 text-lead text-ink-muted">{{ t("dashboard.subtitle") }}</p>
			</div>
		</div>

		<MascotSays :moment="mascotMoment" />

		<LoadState
			:loading="loading"
			:error="error"
			:loading-text="t('learn.loading')"
			@retry="reload"
		>
			<NextStepCard
				v-if="data"
				:content="data.content"
				:lessons="data.lessons"
				:cases="data.cases"
			/>
		</LoadState>

		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<DailyGoalCard />
			<DailyReviewCard />
		</div>

		<section class="card">
			<h2 class="mb-4 text-sm font-semibold text-ink-muted">
				{{ t("dashboard.currentLevel") }}
			</h2>
			<LevelCard :xp="progress.xp" />
			<p v-if="pace?.lessons" class="mt-2 text-sm text-ink-muted" data-pace>
				{{
					t("trackHome.pace", {
						lessons: t("trackHome.paceLessons", { count: pace.lessons }, pace.lessons),
						fewest: t("trackHome.paceSessions", { count: pace.fewestSessions }, pace.fewestSessions),
						most: pace.mostSessions,
					})
				}}
			</p>
		</section>

		<div
			v-if="track"
			class="grid grid-cols-1 items-start gap-4 lg:grid-cols-2"
		>
			<GlossaryCard v-if="track === 'foundation'" />
			<CompoundCard v-else-if="track === 'strategist'" />
			<ChallengeCard v-else highlighted />
			<div class="flex flex-col gap-4">
				<ChallengeCard v-if="track !== 'arena'" :highlighted="false" />
				<StoryCard />
				<RankingCard v-if="showsRanking && user" :key="track" :user-id="user.id" :track="track" />
			</div>
		</div>

		<section class="flex flex-col gap-4">
			<h2 class="text-heading">{{ t("dashboard.statsTitle") }}</h2>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<StatCard
					v-for="stat in stats"
					:key="stat.key"
					:icon="stat.icon"
					:tone="stat.tone"
					:label="t(`stats.${stat.key}`)"
					:detail="t(`stats.${stat.key}Detail`)"
					:value="n(stat.value)"
				/>
			</div>
		</section>
	</div>
</template>
