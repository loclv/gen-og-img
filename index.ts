#!/usr/bin/env bun
import { parseCli, usage } from "./src/cli.ts";
import { loadFonts } from "./src/fonts.ts";
import { resolveRenderOptions } from "./src/options.ts";
import { renderPng } from "./src/render.ts";

async function printVersion(): Promise<void> {
	const pkg = (await Bun.file(
		new URL("./package.json", import.meta.url),
	).json()) as { version?: string };
	console.log(`gen-og-img ${pkg.version ?? "unknown"}`);
}

async function main() {
	const { help, version, options } = parseCli(Bun.argv.slice(2));
	if (version) {
		await printVersion();
		return;
	}
	if (help) {
		console.log(usage());
		return;
	}

	const renderOptions = await resolveRenderOptions(options);
	console.log(`Fetching Google Fonts (${renderOptions.fontFamily})...`);
	const fonts = await loadFonts(renderOptions.fontFamily);

	console.log(`Rendering ${renderOptions.template} layout via Bun.WebView...`);
	const png = await renderPng(renderOptions, fonts);

	await Bun.write(renderOptions.outputPath, png);
	console.log(`Generated OG image: ${renderOptions.outputPath}`);
}

main().catch((error) => {
	console.error("Error generating OG image:", error);
	process.exit(1);
});
