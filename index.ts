#!/usr/bin/env bun
import { parseCli, usage } from "./src/cli.ts";
import { loadFonts } from "./src/fonts.ts";
import { resolveRenderOptions } from "./src/options.ts";
import { renderImage } from "./src/render.ts";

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
	// Keep stdout clean when the image goes to stdout.
	const log = renderOptions.stdout ? console.error : console.log;

	if (renderOptions.fontFile) {
		log(`Loading font file (${renderOptions.fontFile})...`);
	} else {
		log(`Fetching Google Fonts (${renderOptions.fontFamily})...`);
	}
	const fonts = await loadFonts(renderOptions.fontFamily, {
		fontFile: renderOptions.fontFile,
	});

	log(`Rendering ${renderOptions.template} layout via Bun.WebView...`);
	const image = await renderImage(renderOptions, fonts);

	if (renderOptions.stdout) {
		await Bun.write(Bun.stdout, image);
		log(`Wrote ${image.length} bytes (${renderOptions.format}) to stdout`);
		return;
	}

	await Bun.write(renderOptions.outputPath, image);
	console.log(`Generated OG image: ${renderOptions.outputPath}`);
}

main().catch((error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`Error generating OG image: ${message}`);
	process.exit(1);
});
