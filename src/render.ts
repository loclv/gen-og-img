import { fontFaceCss } from "./fonts.ts";
import type { FontResource } from "./fonts.ts";
import { buildLayout } from "./layout.ts";
import type { RenderOptions } from "./types.ts";

const ENCODE_QUALITY = 85;

function buildDocument(options: RenderOptions, fonts: FontResource[]): string {
	const fontFaces = fonts.map((font) => fontFaceCss(font)).join("\n");
	return `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<style>
html, body { margin: 0; padding: 0; }
body { background: ${options.background}; }
${fontFaces}
		</style>
	</head>
	<body>
${buildLayout(options)}
	</body>
</html>`;
}

/** Settle `promise`, or reject with `message` after `ms`. */
function withTimeout<T>(
	promise: Promise<T>,
	ms: number,
	message: string,
): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(message)), ms);
		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(error: unknown) => {
				clearTimeout(timer);
				reject(error);
			},
		);
	});
}

async function capture(
	view: Bun.WebView,
	html: string,
	options: RenderOptions,
): Promise<Uint8Array> {
	await view.navigate(`data:text/html,${encodeURIComponent(html)}`);
	await view.evaluate(
		`(async () => {
			await document.fonts.ready;
			await Promise.all(
				Array.from(document.images).map(
					(image) =>
						new Promise((resolve, reject) => {
							if (image.complete) return resolve();
							image.addEventListener("load", () => resolve(), { once: true });
							image.addEventListener("error", () => reject(new Error("Failed to load logo image")), { once: true });
						}),
				),
			);
		})()`,
	);
	const screenshot = await view.screenshot({
		encoding: "buffer",
		format: "png",
	});
	const image = new Bun.Image(screenshot).resize(options.width, options.height);
	switch (options.format) {
		case "jpeg":
			return image.jpeg({ quality: ENCODE_QUALITY }).bytes();
		case "webp":
			return image.webp({ quality: ENCODE_QUALITY }).bytes();
		default:
			return image.png().bytes();
	}
}

export async function renderImage(
	options: RenderOptions,
	fonts: FontResource[],
): Promise<Uint8Array> {
	const html = buildDocument(options, fonts);
	const view = new Bun.WebView({
		width: options.width,
		height: options.height,
		headless: true,
	});
	try {
		return await withTimeout(
			capture(view, html, options),
			options.timeoutMs,
			`Rendering timed out after ${options.timeoutMs} ms. The WebView did not finish. ` +
				"Raise --timeout <ms>, use a smaller image with --width and --height, or pass --font-file to skip the font download.",
		);
	} finally {
		try {
			view.close();
		} catch {
			// The view may already be gone after a timeout.
		}
	}
}
