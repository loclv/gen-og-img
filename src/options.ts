import { fail } from "./cli.ts";
import { extname, loadLogo } from "./logo.ts";
import { DEFAULTS, FORMAT_EXTENSIONS } from "./types.ts";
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

	const stdout = options.stdout || output === "-";
	if (stdout) {
		return { ...options, logoDataUri, outputPath: "-", stdout: true };
	}

	const extension = extname(output).toLowerCase();
	const allowed = FORMAT_EXTENSIONS[options.format];
	if (extension === "") {
		output += allowed[0] ?? ".png";
	} else if (!allowed.includes(extension)) {
		fail(
			`output must use ${allowed.join(" or ")} for --format ${options.format}; got "${output}"`,
		);
	}

	const outputPath = output;

	return {
		...options,
		logoDataUri,
		outputPath,
	};
}
