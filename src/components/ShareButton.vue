<!-- Turns an achievement into a picture and opens the share menu, or saves
the picture on devices without one. -->
<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { type ErrorCode, errorCode } from "../lib/errors";
import {
	createShareImage,
	type ShareCard,
	shareImage,
} from "../lib/share-image";
import AppIcon from "./AppIcon.vue";

const props = defineProps<{
	card: Omit<ShareCard, "tagline">;
	fileName: string;
	label: string;
	/** Shows only the icon, with the label for screen readers. */
	iconOnly?: boolean;
}>();
const { t } = useI18n();

const pending = ref(false);
const error = ref<ErrorCode | null>(null);

async function share() {
	pending.value = true;
	error.value = null;
	try {
		const image = await createShareImage({
			...props.card,
			tagline: t("share.tagline"),
		});
		await shareImage(image, props.fileName);
	} catch (cause) {
		error.value = errorCode(cause);
	} finally {
		pending.value = false;
	}
}
</script>

<template>
	<button
		type="button"
		class="btn-secondary"
		:class="{ 'btn-icon btn-sm shrink-0': iconOnly }"
		:aria-label="iconOnly ? label : undefined"
		:title="iconOnly ? label : undefined"
		:disabled="pending"
		@click="share"
	>
		<AppIcon name="share" :size="16" />
		<template v-if="!iconOnly">{{ label }}</template>
	</button>
	<p v-if="error" class="text-sm font-semibold text-tangerine-strong" role="alert">
		{{ t(`errors.${error}`) }}
	</p>
</template>
