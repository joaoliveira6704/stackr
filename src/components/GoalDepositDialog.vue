<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { type ErrorCode, errorCode } from "../lib/errors";
import type { SavingsGoal } from "../lib/savings-goals";
import { useBudgetStore } from "../stores/budget";
import FormDialog from "./FormDialog.vue";
import NumberField from "./NumberField.vue";

const props = defineProps<{ goal: SavingsGoal }>();
const emit = defineEmits<{ close: [] }>();
const store = useBudgetStore();
const { t } = useI18n();

// Starts at the monthly amount, the deposit the user planned for.
const amount = ref(props.goal.monthly || Number.NaN);
const error = ref<ErrorCode | null>(null);

function save() {
	error.value = null;
	try {
		store.depositOnGoal(props.goal.id, amount.value);
	} catch (cause) {
		error.value = errorCode(cause);
		return;
	}
	emit("close");
}
</script>

<template>
	<FormDialog :title="t('goals.depositTitle', { name: goal.name })" size="small" @close="emit('close')">
		<form class="flex flex-col gap-4" novalidate @submit.prevent="save">
			<NumberField v-model="amount" :label="t('goals.amount')" unit="€" :min="0" :step="10" />
			<p v-if="error" class="text-sm font-semibold text-tangerine-strong" role="alert">
				{{ t(`errors.${error}`) }}
			</p>
			<div class="flex justify-end gap-2">
				<button type="button" class="btn-secondary" @click="emit('close')">
					{{ t("common.cancel") }}
				</button>
				<button type="submit" class="btn-primary">{{ t("goals.deposit") }}</button>
			</div>
		</form>
	</FormDialog>
</template>
