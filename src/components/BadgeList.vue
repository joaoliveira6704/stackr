<!-- Badges in a grid. Earned ones show in their own colour, the others stay
muted with a lock and say how to earn them. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { BadgeStatus } from "../lib/badges";
import AppIcon from "./AppIcon.vue";
import { BADGE_ICONS } from "./icons";
import ShareButton from "./ShareButton.vue";
import { BADGE_TONES, TONE_CLASSES } from "./tones";

const props = defineProps<{
	badges: BadgeStatus[];
	title: string;
	subtitle: string;
	/** Lets earned badges be shared as a picture. */
	shareable?: boolean;
}>();
const { t } = useI18n();

const earnedCount = computed(() => props.badges.filter((badge) => badge.earned).length);
</script>

<template>
	<section class="card flex flex-col gap-4" :aria-label="title">
		<header class="flex flex-wrap items-end justify-between gap-2">
			<div>
				<h2 class="text-subheading">{{ title }}</h2>
				<p class="text-sm text-ink-muted">{{ subtitle }}</p>
			</div>
			<span class="chip tone-sun">
				<AppIcon name="badge" :size="14" />
				{{ t("badges.count", { earned: earnedCount, total: badges.length }) }}
			</span>
		</header>
		<ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<li
				v-for="badge in badges"
				:key="badge.id"
				:data-locked="badge.earned ? undefined : ''"
				class="group flex items-center gap-3"
			>
				<span
					class="icon-tile shrink-0"
					:class="badge.earned ? TONE_CLASSES[BADGE_TONES[badge.id]] : 'tone-neutral'"
				>
					<AppIcon :name="badge.earned ? BADGE_ICONS[badge.id] : 'lock'" />
				</span>
				<div class="min-w-0 flex-1">
					<p class="font-bold group-data-locked:text-ink-muted">
						{{ t(`badges.items.${badge.id}.name`) }}
					</p>
					<p class="text-xs text-ink-muted">
						{{ badge.earned ? t("badges.earned") : t(`badges.items.${badge.id}.lesson`) }}
					</p>
				</div>
				<ShareButton
					v-if="shareable && badge.earned"
					icon-only
					:label="t('share.badge', { name: t(`badges.items.${badge.id}.name`) })"
					:file-name="`stackr-${badge.id}.png`"
					:card="{
						label: t('share.badgeTitle'),
						title: t(`badges.items.${badge.id}.name`),
						detail: t('share.badgeDetail'),
					}"
				/>
			</li>
		</ul>
	</section>
</template>
