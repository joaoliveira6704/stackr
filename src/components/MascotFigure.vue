<!-- Tostão, the character of the app: the three layers of the logo with a face
on the top one. The space between the layers shows the mood, so it stands tall
when things go well and settles when they do not. -->
<script setup lang="ts">
import { computed } from "vue";
import type { MascotMood } from "../lib/mascot";
import {
	FACE_STROKE,
	HAPPY_EYES,
	HAPPY_MOUTH,
	LAYER_SIDE,
	LAYER_STROKE,
	LAYER_TOP,
	LAYERS,
	layerHeights,
} from "../lib/mascot-drawing";

const props = defineProps<{ mood: MascotMood; size?: "large" }>();

// Class names are written out in full so Tailwind can find them.
const LAYER_CLASSES = {
	brand: "fill-brand stroke-brand",
	"layer-mid": "fill-layer-mid stroke-layer-mid",
	"layer-mid-edge": "fill-layer-mid-edge stroke-layer-mid-edge",
	"layer-low": "fill-layer-low stroke-layer-low",
	"layer-low-edge": "fill-layer-low-edge stroke-layer-low-edge",
} as const;

const layers = computed(() => {
	const heights = layerHeights(props.mood);
	return LAYERS.map((layer, index) => {
		const isTop = index === LAYERS.length - 1;
		const tilt = isTop && props.mood === "thinking" ? -6 : 0;
		return {
			top: LAYER_CLASSES[layer.top],
			side: LAYER_CLASSES[layer.side],
			transform: `translate(0 ${heights[index]}) rotate(${tilt} 60 0)`,
			isTop,
		};
	});
});
</script>

<template>
	<svg
		viewBox="6 6 108 122"
		aria-hidden="true"
		:data-mood="mood"
		:data-large="size === 'large' || undefined"
		class="size-20 shrink-0 data-large:size-32"
		stroke-linejoin="round"
		stroke-linecap="round"
	>
		<g
			v-for="layer in layers"
			:key="layer.top"
			:transform="layer.transform"
		>
			<g :class="{ 'motion-safe:animate-mascot-breathe': layer.isTop }">
				<path :d="LAYER_SIDE" :class="layer.side" :stroke-width="LAYER_STROKE" />
				<path :d="LAYER_TOP" :class="layer.top" :stroke-width="LAYER_STROKE" />
				<g v-if="layer.isTop" class="fill-none stroke-on-brand" :stroke-width="FACE_STROKE">
					<template v-if="mood === 'happy'">
						<path :d="HAPPY_EYES" />
						<path :d="HAPPY_MOUTH" class="fill-on-brand" />
					</template>
					<template v-else>
						<g class="fill-on-brand stroke-none motion-safe:animate-mascot-blink">
							<ellipse cx="46" cy="-1" rx="4.4" ry="6" />
							<ellipse cx="74" cy="-1" rx="4.4" ry="6" />
						</g>
						<path v-if="mood === 'calm'" d="M55 8Q60 12 65 8" />
						<template v-if="mood === 'thinking'">
							<path d="M69 -12Q75 -16 80 -12" />
							<path d="M56 9Q61 7 66 9" />
						</template>
						<template v-if="mood === 'worried'">
							<path d="M40 -9L48 -12M80 -9L72 -12" />
							<path d="M55 11Q60 7 65 11" />
						</template>
					</template>
				</g>
			</g>
		</g>
	</svg>
</template>
