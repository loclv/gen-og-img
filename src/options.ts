import { fail } from "./cli.ts";
import { extname, loadLogo } from "./logo.ts";
import { DEFAULTS } from "./types.ts";
import type { CliOptions, RenderOptions } from "./types.ts";

export async function resolveRenderOptions(
	options: CliOptions,
): Promise<RenderOptions> {
	const defaultLogoPath = DEFAULTS.logo;
	const explicitLogo = options.noLogo ? undefined : options.logoPath;
	const logoPath =
		explicitLogo ??
		(!options.noLogo && (await Bun.file(defaultLogoPath).exists())
			? defaultLogoPath
			: undefined);
	const logoDataUri = await loadLogo(logoPath, options.accent);

	let output = options.output.trim();
	if (output.length === 0) fail("output cannot be empty");
	if (output === "-")
		fail("stdout output is not supported; provide a file path");
	const extension = extname(output).toLowerCase();
	if (extension === "") output += ".png";
	if (extname(output).toLowerCase() !== ".png") {
		fail("output must use the .png extension");
	}

	const outputPath = output;

	return {
		...options,
		logoDataUri,
		outputPath,
	};
}
