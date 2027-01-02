<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "../components/AppIcon.vue";
import BadgeList from "../components/BadgeList.vue";
import { TRACK_ICONS } from "../components/icons";
import LevelCard from "../components/LevelCard.vue";
import MascotSettings from "../components/MascotSettings.vue";
import StatRow from "../components/StatRow.vue";
import { TONE_CLASSES, TRACK_TONES } from "../components/tones";
import UserAvatar from "../components/UserAvatar.vue";
import { allBadges } from "../lib/badges";
import { firstTryRate, passedWithinTwo } from "../lib/learning-evidence";
import { ONBOARDING_PATH } from "../lib/onboarding";
import { seesRanking } from "../lib/ranking";
import { useAuth } from "../lib/use-auth";
import { useLogout } from "../lib/use-logout";
import { useProgressStore } from "../stores/progress";

const { user } = useAuth();
const { logOut } = useLogout();
const progress = useProgressStore();
const { t, n } = useI18n();

const badges = computed(() => allBadges(progress.badges));
const showsRanking = computed(() =>
	seesRanking(progress.showRanking, user.value?.track ?? null),
);
const hasCertificate = computed(
	() => !!user.value?.track && !!progress.certificates[user.value.track],
);

// Passing a quiz shows the idea was understood. The case and the scams show
// it can be used somewhere new, so the three are read side by side.
const evidence = computed(
	() =>
		[
			{ key: "quizzes", icon: "quiz", ...passedWithinTwo(progress.attemptsToPass) },
			{ key: "cases", icon: "target", ...firstTryRate(progress.caseResults) },
			{ key: "scams", icon: "shield", ...firstTryRate(progress.scamResults) },
		] as const,
);

</script>

<template>
	<div class="flex flex-col gap-8">
		<div>
			<h1 class="text-title">{{ t("profile.title") }}</h1>
			<p class="mt-2 text-ink-muted">{{ t("profile.subtitle") }}</p>
		</div>

		<section class="card flex flex-col gap-4">
			<div class="flex items-center gap-4">
				<UserAvatar :seed="user?.id ?? ''" />
				<div class="min-w-0 flex-1">
					<h2 class="text-heading truncate">{{ user?.name }}</h2>
					<p class="truncate text-sm text-ink-muted">{{ user?.email }}</p>
				</div>
				<RouterLink to="/shop" class="btn-ghost btn-sm shrink-0">
					<AppIcon name="shop" :size="16" />
					{{ t("profile.changeAvatar") }}
				</RouterLink>
			</div>
			<div class="divide-y divide-line border-t border-line">
				<StatRow icon="user" :title="t('profile.name')" :value="user?.name ?? '—'" />
				<StatRow icon="mail" :title="t('common.email')" :value="user?.email ?? '—'" />
			</div>
			<button type="button" class="btn-secondary self-start" @click="logOut">
				{{ t("nav.logout") }}
			</button>
		</section>

		<div class="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
			<section class="card flex flex-col gap-6">
				<LevelCard :xp="progress.xp" />
				<div class="divide-y divide-line border-t border-line">
					<StatRow
						icon="sparkle"
						tone="grape"
						:title="t('stats.xp')"
						:detail="t('stats.xpDetail')"
						:value="n(progress.xp)"
					/>
					<StatRow
						icon="stacks"
						tone="sun"
						:title="t('stats.stacks')"
						:detail="t('stats.stacksDetail')"
						:value="n(progress.stacks)"
					/>
					<StatRow
						icon="flame"
						tone="tangerine"
						:title="t('stats.streak')"
						:detail="t('stats.streakDetail')"
						:value="n(progress.streak)"
					/>
				</div>
			</section>

			<div class="flex flex-col gap-4">
				<section class="card flex flex-col gap-4">
					<p class="text-sm text-ink-muted">{{ t("profile.track") }}</p>
					<div v-if="user?.track" class="flex items-center gap-4">
						<span
							class="icon-tile icon-tile-lg"
							:class="TONE_CLASSES[TRACK_TONES[user.track]]"
						>
							<AppIcon :name="TRACK_ICONS[user.track]" :size="26" />
						</span>
						<div>
							<p class="text-heading">{{ t(`tracks.${user.track}.name`) }}</p>
							<p class="text-sm text-ink-muted">
								{{ t(`tracks.${user.track}.tagline`) }}
							</p>
						</div>
					</div>
					<p v-else class="text-heading">{{ t("profile.noTrack") }}</p>
					<RouterLink :to="ONBOARDING_PATH" class="btn-secondary btn-sm self-start">
						{{ t("profile.changeTrack") }}
					</RouterLink>
					<RouterLink v-if="user?.track" to="/final" class="btn-secondary btn-sm self-start">
						{{ t(hasCertificate ? "profile.certificate" : "profile.finalChallenge") }}
					</RouterLink>
					<button
						type="button"
						role="switch"
						:aria-checked="showsRanking"
						class="flex items-center justify-between gap-4 border-t border-line pt-4 text-left"
						@click="progress.setShowRanking(!showsRanking)"
					>
						<span>
							<span class="block font-bold">{{ t("profile.ranking") }}</span>
							<span class="block text-sm text-ink-muted">{{ t("profile.rankingDetail") }}</span>
						</span>
						<span class="chip shrink-0" :class="showsRanking ? 'tone-brand' : 'tone-neutral'">
							{{ t(showsRanking ? "profile.on" : "profile.off") }}
						</span>
					</button>
				</section>

				<section class="card-tint flex flex-col gap-3 bg-brand/12">
					<p class="text-sm text-ink-muted">{{ t("profile.nextStep") }}</p>
					<p class="text-subheading">{{ t("profile.nextStepTitle") }}</p>
					<p class="text-sm text-ink-muted">{{ t("profile.nextStepDetail") }}</p>
					<RouterLink to="/learn" class="btn-primary btn-sm self-start">
						{{ t("profile.goToLessons") }}
					</RouterLink>
				</section>
			</div>
		</div>

		<MascotSettings />

		<section class="card" aria-labelledby="evidence-title">
			<h2 id="evidence-title" class="text-subheading">{{ t("profile.evidence.title") }}</h2>
			<p class="text-sm text-ink-muted">{{ t("profile.evidence.subtitle") }}</p>
			<div class="divide-y divide-line">
				<StatRow
					v-for="item in evidence"
					:key="item.key"
					:icon="item.icon"
					:title="t(`profile.evidence.${item.key}`)"
					:detail="t('profile.evidence.count', { right: item.right, total: item.total })"
					:value="item.percent === null ? '—' : `${n(item.percent)}%`"
				/>
			</div>
		</section>

		<BadgeList
			:badges="badges"
			:title="t('profile.badgesTitle')"
			:subtitle="t('profile.badgesSubtitle')"
			shareable
		/>
	</div>
</template>
