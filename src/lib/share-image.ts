import { AppError } from "./errors";
import {
	FACE_STROKE,
	HAPPY_EYES,
	HAPPY_MOUTH,
	LAYER_SIDE,
	LAYER_STROKE,
	LAYER_TOP,
	LAYERS,
	layerHeights,
} from "./mascot-drawing";

/** Square, the size that works on every social app. */
export const SHARE_SIZE = 1080;
const MARGIN = 96;
const FONT = '"Proxima Nova", system-ui, sans-serif';
const TITLE_LINE_HEIGHT = 92;
const TITLE_MAX_LINES = 3;

export interface ShareCard {
	/** The small line on top, such as "New badge". */
	label: string;
	title: string;
	detail: string;
	/** The line at the bottom, under the name of the app. */
	tagline: string;
}

// A canvas cannot use Tailwind classes, so it reads the same design tokens.
function token(name: string): string {
	return getComputedStyle(document.documentElement)
		.getPropertyValue(`--color-${name}`)
		.trim();
}

/** Splits a text into lines that fit, cutting what goes past the last one. */
export function wrapText(
	text: string,
	fits: (line: string) => boolean,
	maxLines: number,
): string[] {
	const lines: string[] = [];
	for (const word of text.split(/\s+/).filter(Boolean)) {
		const last = lines.at(-1);
		const longer = last === undefined ? word : `${last} ${word}`;
		if (last !== undefined && fits(longer)) lines[lines.length - 1] = longer;
		else lines.push(word);
	}
	if (lines.length <= maxLines) return lines;
	const kept = lines.slice(0, maxLines);
	kept[maxLines - 1] += "…";
	return kept;
}

function drawMascot(context: CanvasRenderingContext2D): void {
	context.save();
	context.translate(SHARE_SIZE / 2 - 60 * 3.6, 170);
	context.scale(3.6, 3.6);
	context.lineJoin = "round";
	context.lineCap = "round";
	const paint = (path: string, colour: string, width: number, fill = true) => {
		const shape = new Path2D(path);
		context.strokeStyle = colour;
		context.fillStyle = colour;
		context.lineWidth = width;
		context.stroke(shape);
		if (fill) context.fill(shape);
	};
	layerHeights("happy").forEach((height, index) => {
		context.save();
		context.translate(0, height);
		paint(LAYER_SIDE, token(LAYERS[index].side), LAYER_STROKE);
		paint(LAYER_TOP, token(LAYERS[index].top), LAYER_STROKE);
		if (index === LAYERS.length - 1) {
			paint(HAPPY_EYES, token("on-brand"), FACE_STROKE, false);
			paint(HAPPY_MOUTH, token("on-brand"), FACE_STROKE);
		}
		context.restore();
	});
	context.restore();
}

function drawText(context: CanvasRenderingContext2D, card: ShareCard): void {
	const middle = SHARE_SIZE / 2;
	const width = SHARE_SIZE - MARGIN * 2;
	context.textAlign = "center";
	context.fillStyle = token("brand");
	context.font = `700 40px ${FONT}`;
	context.fillText(card.label, middle, 660, width);

	context.fillStyle = token("on-dark");
	context.font = `800 84px ${FONT}`;
	const lines = wrapText(
		card.title,
		(line) => context.measureText(line).width <= width,
		TITLE_MAX_LINES,
	);
	lines.forEach((line, index) => {
		context.fillText(line, middle, 754 + index * TITLE_LINE_HEIGHT, width);
	});
	context.font = `400 40px ${FONT}`;
	const detailY = 754 + (lines.length - 1) * TITLE_LINE_HEIGHT + 68;
	context.fillText(card.detail, middle, detailY, width);

	context.fillStyle = token("brand");
	context.font = `400 32px ${FONT}`;
	context.fillText(`Stackr · ${card.tagline}`, middle, SHARE_SIZE - 56, width);
}

/** Draws the picture and gives it back as a PNG. */
export async function createShareImage(card: ShareCard): Promise<Blob> {
	const canvas = document.createElement("canvas");
	canvas.width = SHARE_SIZE;
	canvas.height = SHARE_SIZE;
	const context = canvas.getContext("2d");
	if (!context) throw new AppError("imageNotCreated");
	// The fonts load on first use, and a canvas does not wait for them.
	await Promise.all(
		[400, 700, 800].map((weight) =>
			document.fonts?.load(`${weight} 40px ${FONT}`),
		),
	);
	context.fillStyle = token("on-brand");
	context.fillRect(0, 0, SHARE_SIZE, SHARE_SIZE);
	drawMascot(context);
	drawText(context, card);
	const image = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/png"),
	);
	if (!image) throw new AppError("imageNotCreated");
	return image;
}

function download(file: File): void {
	const url = URL.createObjectURL(file);
	const link = document.createElement("a");
	link.href = url;
	link.download = file.name;
	link.click();
	URL.revokeObjectURL(url);
}

/**
 * Opens the share menu of the device, or saves the picture where there is
 * none, as on most computers.
 */
export async function shareImage(image: Blob, fileName: string): Promise<void> {
	const file = new File([image], fileName, { type: "image/png" });
	if (!navigator.canShare?.({ files: [file] })) {
		download(file);
		return;
	}
	try {
		await navigator.share({ files: [file] });
	} catch (cause) {
		// Closing the share menu is a choice, not a mistake.
		const closed = cause instanceof DOMException && cause.name === "AbortError";
		if (!closed) throw new AppError("imageNotCreated");
	}
}
