import { fontFaceCss } from "./fonts.ts";
import type { FontResource } from "./fonts.ts";
import { buildLayout } from "./layout.ts";
import type { RenderOptions } from "./types.ts";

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

export async function renderPng(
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
		const image = new Bun.Image(screenshot).resize(
			options.width,
			options.height,
		);
		const png = await image.png().bytes();
		return png;
	} finally {
		view.close();
	}
}
