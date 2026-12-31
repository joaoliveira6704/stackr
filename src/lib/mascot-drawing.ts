import type { MascotMood } from "./mascot";

// The shape of Tostão, shared by the figure on screen and the picture the
// user can share, so the two can never drift apart. Every layer is drawn
// around zero and then moved into place.
export const LAYER_TOP = "M60 -21L104 0L60 21L16 0Z";
export const LAYER_SIDE = "M16 0V9L60 30L104 9V0L60 21Z";
export const LAYER_STROKE = 10;
export const FACE_STROKE = 3.6;

/** The layers from the ground up, by the names of their colour tokens. */
export const LAYERS = [
	{ top: "layer-low", side: "layer-low-edge" },
	{ top: "layer-mid", side: "layer-mid-edge" },
	{ top: "brand", side: "layer-mid" },
] as const;

export const HAPPY_EYES = "M41 1Q46 -7 51 1M69 1Q74 -7 79 1";
export const HAPPY_MOUTH = "M53 7Q60 16 67 7Z";

const GROUND = 88;
const LAYER_GAPS: Record<MascotMood, number> = {
	calm: 19,
	happy: 24,
	thinking: 20,
	worried: 14,
};

/** How high each layer sits. The better the mood, the taller the stack. */
export function layerHeights(mood: MascotMood): number[] {
	return LAYERS.map((_layer, index) => GROUND - index * LAYER_GAPS[mood]);
}
