<!-- What the user is saving for, with a finish line on each goal. -->
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { MAX_GOALS, type SavingsGoal } from "../lib/savings-goals";
import { useConfirm } from "../lib/use-confirm";
import { useBudgetStore } from "../stores/budget";
import AppIcon from "./AppIcon.vue";
import GoalDepositDialog from "./GoalDepositDialog.vue";
import GoalDialog from "./GoalDialog.vue";
import SavingsGoalCard from "./SavingsGoalCard.vue";

const store = useBudgetStore();
const { budget } = storeToRefs(store);
const { confirm } = useConfirm();
const { t } = useI18n();

const isFull = computed(() => budget.value.goals.length >= MAX_GOALS);
// Null while the dialog is closed, "new" to add a goal, or the one being edited.
const goalInDialog = ref<SavingsGoal | "new" | null>(null);
const goalForDeposit = ref<SavingsGoal | null>(null);

async function removeGoal(goal: SavingsGoal) {
	const confirmed = await confirm({
		title: t("goals.confirmRemove.title", { name: goal.name }),
		message: t("goals.confirmRemove.message"),
		confirmLabel: t("goals.confirmRemove.confirm"),
		destructive: true,
	});
	if (confirmed) store.removeGoal(goal.id);
}
</script>

<template>
	<section class="flex flex-col gap-4" aria-labelledby="goals-title">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<div>
				<h2 id="goals-title" class="text-heading">{{ t("goals.title") }}</h2>
				<p class="text-sm text-ink-muted">{{ t("goals.subtitle", { max: MAX_GOALS }) }}</p>
			</div>
			<button
				v-if="budget.goals.length"
				type="button"
				class="btn-primary btn-sm"
				:disabled="isFull"
				@click="goalInDialog = 'new'"
			>
				<AppIcon name="add" :size="16" />
				{{ t("goals.add") }}
			</button>
		</div>
		<p v-if="isFull" class="text-sm text-ink-muted">{{ t("goals.full", { max: MAX_GOALS }) }}</p>

		<div class="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
			<button
				v-if="!budget.goals.length"
				type="button"
				class="glass flex items-center gap-3 rounded-card p-4 text-left transition-colors hover:bg-glass-strong"
				@click="goalInDialog = 'new'"
			>
				<span class="icon-tile icon-tile-sm tone-brand"><AppIcon name="add" :size="16" /></span>
				<span class="min-w-0">
					<span class="block font-bold">{{ t("goals.add") }}</span>
					<span class="block text-sm text-ink-muted">{{ t("goals.empty") }}</span>
				</span>
			</button>
			<SavingsGoalCard
				v-for="goal in budget.goals"
				:key="goal.id"
				:goal="goal"
				@deposit="goalForDeposit = goal"
				@edit="goalInDialog = goal"
				@remove="removeGoal(goal)"
			/>
		</div>
		<p class="text-xs text-ink-muted">{{ t("goals.note") }}</p>

		<GoalDialog
			v-if="goalInDialog"
			:goal="goalInDialog === 'new' ? undefined : goalInDialog"
			@close="goalInDialog = null"
		/>
		<GoalDepositDialog
			v-if="goalForDeposit"
			:goal="goalForDeposit"
			@close="goalForDeposit = null"
		/>
	</section>
</template>
