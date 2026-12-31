<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { type ErrorCode, errorCode } from "../lib/errors";
import type { NewGoal, SavingsGoal } from "../lib/savings-goals";
import { useBudgetStore } from "../stores/budget";
import FormDialog from "./FormDialog.vue";
import IconPicker from "./IconPicker.vue";
import NumberField from "./NumberField.vue";
import TextField from "./TextField.vue";

// Without a goal the dialog adds a new one. With one it edits a copy, so
// nothing changes on the card until the user saves.
const props = defineProps<{ goal?: SavingsGoal }>();
const emit = defineEmits<{ close: [] }>();
const store = useBudgetStore();
const { t } = useI18n();

const draft = ref<NewGoal>({
	name: props.goal?.name ?? "",
	icon: props.goal?.icon ?? null,
	target: props.goal?.target ?? Number.NaN,
	saved: props.goal?.saved ?? 0,
	monthly: props.goal?.monthly ?? 0,
});
const error = ref<ErrorCode | null>(null);
const mode = computed(() => (props.goal ? "edit" : "add"));

function save() {
	error.value = null;
	try {
		if (props.goal) store.updateGoal(props.goal.id, draft.value);
		else store.addGoal(draft.value);
	} catch (cause) {
		error.value = errorCode(cause);
		return;
	}
	emit("close");
}
</script>

<template>
	<FormDialog
		:title="t(`goals.dialog.${mode}Title`)"
		:subtitle="t('goals.dialog.subtitle')"
		@close="emit('close')"
	>
		<form class="flex flex-col gap-4" novalidate @submit.prevent="save">
			<TextField v-model="draft.name" :label="t('goals.dialog.name')" />
			<NumberField v-model="draft.target" :label="t('goals.dialog.target')" unit="€" :min="0" :step="50" />
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<NumberField v-model="draft.saved" :label="t('goals.dialog.saved')" unit="€" :min="0" :step="10" />
				<NumberField v-model="draft.monthly" :label="t('goals.dialog.monthly')" unit="€" :min="0" :step="10" />
			</div>
			<IconPicker v-model="draft.icon" :label="t('goals.dialog.icon')" default-icon="savings" />
			<p v-if="error" class="text-sm font-semibold text-tangerine-strong" role="alert">
				{{ t(`errors.${error}`) }}
			</p>
			<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<button type="button" class="btn-secondary" @click="emit('close')">
					{{ t("common.cancel") }}
				</button>
				<button type="submit" class="btn-primary">{{ t(`goals.dialog.${mode}Submit`) }}</button>
			</div>
		</form>
	</FormDialog>
</template>
