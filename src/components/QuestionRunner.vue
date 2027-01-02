<!-- Shows questions one at a time and corrects each answer straight away.
Used by the quizzes, the practical cases and the final challenge, so an
answer always looks and works the same. -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { CaseQuestion } from "../content/types";
import { useLocalized } from "../content/use-localized";
import { isCorrect, type QuizAnswers } from "../lib/quiz";
import AppIcon from "./AppIcon.vue";
import ProgressBar from "./ProgressBar.vue";

const props = defineProps<{
	questions: CaseQuestion[];
	/** What it takes to pass, shown next to the counter. */
	passHint: string;
	/**
	 * Answers are only recorded, never corrected, and "I don't know" is one of
	 * them. For measuring what the user knows before learning it.
	 */
	blind?: boolean;
}>();
const emit = defineEmits<{ finish: [answers: QuizAnswers] }>();

const { t } = useI18n();
const localized = useLocalized();

// Letters are a visual key next to each answer, so they are not translated.
const OPTION_LETTERS = ["A", "B", "C", "D"];

const index = ref(0);
const answers = ref<QuizAnswers>({});
const checked = ref(false);

const question = computed<CaseQuestion | undefined>(
	() => props.questions[index.value],
);
const selected = computed(() =>
	question.value ? answers.value[question.value.id] : undefined,
);
const isLast = computed(() => index.value === props.questions.length - 1);
const counter = computed(() =>
	t("quiz.progress", {
		current: index.value + 1,
		total: props.questions.length,
	}),
);

function choose(optionId: string) {
	if (!question.value || checked.value) return;
	answers.value = { ...answers.value, [question.value.id]: optionId };
}

function resultFor(optionId: string): "correct" | "wrong" | undefined {
	if (!checked.value || !question.value) return undefined;
	if (optionId === question.value.correctOptionId) return "correct";
	return optionId === selected.value ? "wrong" : undefined;
}

/** Leaves the question out of the answers, which counts as not knowing. */
function skip() {
	if (question.value) {
		const { [question.value.id]: _skipped, ...rest } = answers.value;
		answers.value = rest;
	}
	goNext();
}

function goNext() {
	if (isLast.value) {
		emit("finish", answers.value);
		return;
	}
	index.value += 1;
	checked.value = false;
}
</script>

<template>
	<section v-if="question" :key="question.id" class="flex flex-col gap-6">
		<div class="flex flex-col gap-3">
			<div class="flex items-center justify-between gap-3 text-sm">
				<span class="text-ink-muted tabular-nums">{{ counter }}</span>
				<span class="text-right text-ink-faint">{{ passHint }}</span>
			</div>
			<ProgressBar :value="index + 1" :max="questions.length" :label="counter" />
		</div>

		<h1 class="text-heading sm:text-title">{{ localized(question.prompt) }}</h1>

		<fieldset class="flex flex-col gap-3">
			<legend class="sr-only">{{ localized(question.prompt) }}</legend>
			<label
				v-for="(option, optionIndex) in question.options"
				:key="option.id"
				class="choice"
				:data-result="resultFor(option.id)"
			>
				<input
					type="radio"
					class="sr-only"
					:name="question.id"
					:value="option.id"
					:checked="selected === option.id"
					:disabled="checked"
					@change="choose(option.id)"
				/>
				<span aria-hidden="true" class="choice-key">
					{{ OPTION_LETTERS[optionIndex] }}
				</span>
				<span class="flex-1 font-semibold">{{ localized(option.text) }}</span>
				<span aria-hidden="true" class="choice-mark" />
			</label>
		</fieldset>

		<div
			v-if="checked"
			role="status"
			class="card-tint flex items-start gap-3"
			:class="isCorrect(question, selected) ? 'tone-brand' : 'tone-tangerine'"
		>
			<AppIcon
				:name="isCorrect(question, selected) ? 'check' : 'alert'"
				class="mt-0.5 shrink-0"
			/>
			<div>
				<p class="font-bold">
					{{ isCorrect(question, selected) ? t("quiz.correct") : t("quiz.wrong") }}
				</p>
				<p class="mt-1 text-sm text-ink">{{ localized(question.explanation) }}</p>
			</div>
		</div>

		<div v-if="blind" class="flex flex-wrap justify-end gap-3">
			<button type="button" class="btn-secondary" @click="skip">
				{{ t("quiz.dontKnow") }}
			</button>
			<button type="button" class="btn-primary" :disabled="!selected" @click="goNext">
				{{ isLast ? t("quiz.finish") : t("quiz.next") }}
				<AppIcon name="arrowRight" :size="18" />
			</button>
		</div>
		<button
			v-else-if="!checked"
			type="button"
			class="btn-primary self-end"
			:disabled="!selected"
			@click="checked = true"
		>
			{{ t("quiz.check") }}
		</button>
		<button v-else type="button" class="btn-primary self-end" @click="goNext">
			{{ isLast ? t("quiz.finish") : t("quiz.next") }}
			<AppIcon name="arrowRight" :size="18" />
		</button>
	</section>
</template>
