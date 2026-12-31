import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createShareImage,
	SHARE_SIZE,
	shareImage,
	wrapText,
} from "./share-image";

const card = {
	label: "New badge",
	title: "Careful Investor",
	detail: "Earned on Stackr",
	tagline: "Learn to look after your money",
};
const image = new Blob(["png"], { type: "image/png" });

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("wrapText", () => {
	const upTo = (length: number) => (line: string) => line.length <= length;

	it("keeps a short text on one line", () => {
		expect(wrapText("Solid Fund", upTo(20), 3)).toEqual(["Solid Fund"]);
	});

	it("breaks between words and never inside one", () => {
		expect(wrapText("a very longwordhere ok", upTo(6), 5)).toEqual([
			"a very",
			"longwordhere",
			"ok",
		]);
	});

	it("marks the last line when the text does not fit", () => {
		expect(wrapText("one two three", upTo(3), 2)).toEqual(["one", "two…"]);
	});

	it("gives no lines for an empty text", () => {
		expect(wrapText("  ", upTo(5), 2)).toEqual([]);
	});
});

describe("createShareImage", () => {
	const written: string[] = [];
	const context = new Proxy({} as Record<string, unknown>, {
		get: (target, key: string) => {
			if (key in target) return target[key];
			if (key === "measureText") return () => ({ width: 10 });
			if (key === "fillText") return (text: string) => written.push(text);
			return () => {};
		},
	});

	beforeEach(() => {
		written.length = 0;
		vi.stubGlobal("Path2D", class {});
	});

	function fakeCanvas(ready: unknown, result: Blob | null) {
		vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
			ready as never,
		);
		vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) =>
			done(result),
		);
	}

	it("writes everything on the card and gives back the picture", async () => {
		fakeCanvas(context, image);

		await expect(createShareImage(card)).resolves.toBe(image);
		expect(written).toEqual([
			card.label,
			card.title,
			card.detail,
			`Stackr · ${card.tagline}`,
		]);
		expect(SHARE_SIZE).toBe(1080);
	});

	it.each([
		["the browser has no canvas", null, image],
		["the picture comes out empty", context, null],
	])("fails with a clear error when %s", async (_, ready, result) => {
		fakeCanvas(ready, result);

		await expect(createShareImage(card)).rejects.toMatchObject({
			code: "imageNotCreated",
		});
	});
});

describe("shareImage", () => {
	function fakeShareMenu(share: () => Promise<void>) {
		const spy = vi.fn(share);
		vi.stubGlobal("navigator", { canShare: () => true, share: spy });
		return spy;
	}

	it("opens the share menu with the picture", async () => {
		const share = fakeShareMenu(async () => {});

		await shareImage(image, "badge.png");

		expect(share).toHaveBeenCalledWith({
			files: [expect.objectContaining({ name: "badge.png" })],
		});
	});

	it("says nothing when the user closes the menu", async () => {
		fakeShareMenu(async () => {
			throw new DOMException("closed", "AbortError");
		});

		await expect(shareImage(image, "badge.png")).resolves.toBeUndefined();
	});

	it("reports any other failure", async () => {
		fakeShareMenu(async () => {
			throw new Error("broken");
		});

		await expect(shareImage(image, "badge.png")).rejects.toMatchObject({
			code: "imageNotCreated",
		});
	});

	it("saves the file where there is no share menu", async () => {
		vi.stubGlobal("navigator", {});
		vi.stubGlobal(
			"URL",
			Object.assign(URL, {
				createObjectURL: () => "blob:x",
				revokeObjectURL: vi.fn(),
			}),
		);
		let saved = "";
		vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			saved = this.download;
		});

		await shareImage(image, "badge.png");

		expect(saved).toBe("badge.png");
	});
});
