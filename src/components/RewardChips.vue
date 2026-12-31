<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { Reward } from "../lib/rewards";

defineProps<{ reward: Reward }>();

const { t, n } = useI18n();
</script>

<template>
	<div v-if="reward.xp || reward.stacks" class="flex flex-wrap gap-2">
		<span v-if="reward.xp" class="chip tone-grape tabular-nums">
			{{ t("quiz.xpEarned", { amount: n(reward.xp) }) }}
		</span>
		<span v-if="reward.stacks" class="chip tone-sun tabular-nums">
			{{ t("quiz.stacksEarned", { amount: n(reward.stacks) }) }}
		</span>
	</div>
</template>
