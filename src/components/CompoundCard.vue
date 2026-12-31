<!-- A small compound interest calculator that says why the result changes. -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { compoundGrowth } from "../lib/compound";
import { type ErrorCode, errorCode } from "../lib/errors";
import AppIcon from "./AppIcon.vue";
import NumberField from "./NumberField.vue";

/** How many years earlier the comparison starts. */
const HEAD_START_YEARS = 5;

const { t, n } = useI18n();
const monthly = ref(50);
const years = ref(20);
const annualPercent = ref(5);

type Outcome =
	| { error: ErrorCode }
	| { error: null; deposited: number; growth: number; total: number; later: number };

const outcome = computed<Outcome>(() => {
	const plan = {
		monthly: monthly.value,
		years: years.value,
		annualPercent: annualPercent.value,
	};
	try {
		const result = compoundGrowth(plan);
		const later =
			years.value > HEAD_START_YEARS
				? compoundGrowth({ ...plan, years: years.value - HEAD_START_YEARS }).total
				: 0;
		return { error: null, ...result, later };
	} catch (cause) {
		return { error: errorCode(cause) };
	}
});
</script>

<template>
	<section class="card flex flex-col gap-5" aria-labelledby="compound-title">
		<div>
			<h2 id="compound-title" class="text-subheading">{{ t("compound.title") }}</h2>
			<p class="text-sm text-ink-muted">{{ t("compound.subtitle") }}</p>
		</div>
		<div class="grid gap-4 sm:grid-cols-3">
			<NumberField v-model="monthly" :label="t('compound.monthly')" unit="€" :min="0" :step="10" />
			<NumberField v-model="years" :label="t('compound.years')" :min="1" :max="50" :step="1" />
			<NumberField v-model="annualPercent" :label="t('compound.rate')" unit="%" :step="0.5" />
		</div>
		<p v-if="outcome.error" class="font-semibold text-tangerine-strong" role="alert">
			{{ t(`errors.${outcome.error}`) }}
		</p>
		<div v-else class="flex flex-col gap-2" aria-live="polite">
			<p class="text-title text-brand-strong tabular-nums wrap-anywhere">
				{{ n(outcome.total, "currency") }}
			</p>
			<p>
				{{
					t("compound.why", {
						deposited: n(outcome.deposited, "currency"),
						growth: n(outcome.growth, "currency"),
					})
				}}
			</p>
			<p v-if="outcome.later" class="text-sm text-ink-muted">
				{{ t("compound.later", { years: HEAD_START_YEARS, total: n(outcome.later, "currency") }) }}
			</p>
			<p class="text-xs text-ink-muted">{{ t("compound.note") }}</p>
		</div>
		<RouterLink to="/simulator" class="btn-secondary btn-sm self-start">
			{{ t("compound.openSimulator") }}
			<AppIcon name="arrowRight" :size="16" />
		</RouterLink>
	</section>
</template>
