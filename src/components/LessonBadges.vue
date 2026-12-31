<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { type BadgeScreen, badgesForScreen } from "../lib/badges";
import { useProgressStore } from "../stores/progress";
import BadgeList from "./BadgeList.vue";

// The badges of the lessons a screen puts into practice.
const props = defineProps<{ screen: BadgeScreen }>();
const progress = useProgressStore();
const { t } = useI18n();

const badges = computed(() => badgesForScreen(props.screen, progress.badges));
</script>

<template>
	<BadgeList :badges="badges" :title="t('badges.title')" :subtitle="t('badges.subtitle')" />
</template>
