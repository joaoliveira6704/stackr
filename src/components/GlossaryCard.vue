<script setup lang="ts">
import { useI18n } from "vue-i18n";

const TERMS = [
	"budget",
	"emergencyFund",
	"interest",
	"inflation",
	"etf",
	"spread",
] as const;

const { t } = useI18n();
</script>

<template>
	<section class="card flex flex-col gap-4" aria-labelledby="glossary-title">
		<div>
			<h2 id="glossary-title" class="text-subheading">{{ t("glossary.title") }}</h2>
			<p class="text-sm text-ink-muted">{{ t("glossary.subtitle") }}</p>
		</div>
		<dl class="grid gap-4 sm:grid-cols-2">
			<div v-for="term in TERMS" :key="term">
				<dt class="font-bold">{{ t(`glossary.terms.${term}.name`) }}</dt>
				<dd class="text-sm text-ink-muted">{{ t(`glossary.terms.${term}.meaning`) }}</dd>
			</div>
		</dl>
	</section>
</template>
