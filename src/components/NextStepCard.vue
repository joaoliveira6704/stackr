<!-- The first thing on the dashboard: the one thing to do next. -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { Lesson, PracticalCase, TrackContent } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { diagnosticMinutes, offersDiagnostic } from "../lib/diagnostic";
import { isModuleDone, type NextStep, nextStep } from "../lib/learning";
import { useProgressStore } from "../stores/progress";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";
import ProgressBar from "./ProgressBar.vue";

const props = defineProps<{
	content: TrackContent;
	lessons: Lesson[];
	cases: PracticalCase[];
}>();

const progress = useProgressStore();
const { t, n } = useI18n();
const localized = useLocalized();

const STEP_ICONS: Record<NextStep["kind"], IconName> = {
	review: "book",
	lesson: "book",
	case: "target",
	module: "lock",
	final: "trophy",
	earnXp: "sparkle",
	finished: "trophy",
};

const step = computed(() => nextStep(props.content, props.cases, progress));

const target = computed(() => {
	const next = step.value;
	switch (next.kind) {
		case "review":
		case "lesson": {
			const lesson = props.lessons.find(({ id }) => id === next.lessonId);
			return { to: `/learn/${next.lessonId}`, title: lesson?.title };
		}
		case "case": {
			const item = props.cases.find(({ id }) => id === next.caseId);
			return { to: `/cases/${next.caseId}`, title: item?.title };
		}
		case "module": {
			const module = props.content.modules.find(({ id }) => id === next.moduleId);
			return { to: "/learn", title: module?.title };
		}
		case "earnXp":
			return { to: "/challenges", title: undefined };
		default:
			return { to: "/final", title: undefined };
	}
});

const modulesDone = computed(
	() => props.content.modules.filter((module) => isModuleDone(module, progress)).length,
);
const modulesLabel = computed(() =>
	t("trackHome.modulesDone", {
		done: modulesDone.value,
		total: props.content.modules.length,
	}),
);
</script>

<template>
	<section class="card flex flex-col gap-5" data-next-step>
		<div class="flex items-start gap-4">
			<span class="icon-tile icon-tile-lg tone-brand">
				<AppIcon :name="STEP_ICONS[step.kind]" :size="24" />
			</span>
			<div class="min-w-0">
				<p class="text-sm font-semibold text-ink-muted">
					{{ t(`trackHome.steps.${step.kind}.label`) }}
				</p>
				<h2 class="text-heading">
					{{ target.title ? localized(target.title) : t(`trackHome.steps.${step.kind}.title`) }}
				</h2>
				<p class="mt-1 text-ink-muted">{{ t(`trackHome.steps.${step.kind}.detail`) }}</p>
			</div>
		</div>
		<div class="flex flex-col gap-2">
			<ProgressBar :value="modulesDone" :max="content.modules.length" :label="modulesLabel" />
			<p class="text-sm text-ink-muted tabular-nums">{{ modulesLabel }}</p>
		</div>
		<RouterLink :to="target.to" class="btn-primary self-start">
			{{ t(`trackHome.steps.${step.kind}.action`) }}
			<AppIcon name="arrowRight" :size="18" />
		</RouterLink>
		<div
			v-if="offersDiagnostic(content, progress)"
			class="card-tint tone-grape flex flex-wrap items-center justify-between gap-4"
			data-diagnostic
		>
			<div>
				<p class="font-bold">{{ t("diagnostic.cardTitle") }}</p>
				<p class="text-sm text-ink">
					{{ t("diagnostic.cardDetail", { minutes: n(diagnosticMinutes(content)) }) }}
				</p>
			</div>
			<RouterLink to="/diagnostic" class="btn-secondary btn-sm">
				{{ t("diagnostic.start") }}
			</RouterLink>
		</div>
	</section>
</template>
