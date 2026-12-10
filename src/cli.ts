import { isValidColor } from "./style.ts";
import {
	ALIGNMENTS,
	DEFAULTS,
	FORMAT_EXTENSIONS,
	IMAGE_FORMATS,
	TEMPLATES,
} from "./types.ts";
import type { Align, CliOptions, ImageFormat, Template } from "./types.ts";

export function usage(): string {
	return `gen-og-img — generate customizable Open Graph images

Usage:
  bun run index.ts [title...] [options]
  gen-og [title...] [options]

Options:
  --title <text>          OG title (default: "${DEFAULTS.title}")
  --subtitle <text>       Supporting text below the title
  --domain <text>         Domain or label shown in the image
  --template <name>       Template: ${TEMPLATES.join(", ")} (default: ${DEFAULTS.template})
  --align <side>          Text side: ${ALIGNMENTS.join(", ")} (default: ${DEFAULTS.align})
  --font <name>           Google Font family (default: ${DEFAULTS.font})
  --font-file <path>      Local font file (TTF, OTF, WOFF, WOFF2); skips Google Fonts
  --timeout <ms>          Stop rendering after this time (default: ${DEFAULTS.timeout})
  --width <px>            Image width (default: ${DEFAULTS.width})
  --height <px>           Image height (default: ${DEFAULTS.height})
  --accent <color>        Accent color (default: ${DEFAULTS.accent})
  --background <color>    Background color (default: ${DEFAULTS.background})
  --highlight <color>     Ornate radial highlight (default: ${DEFAULTS.highlight})
  --text <color>          Title color (default: ${DEFAULTS.text})
  --muted <color>         Subtitle color (default: ${DEFAULTS.muted})
  --logo <path|url>       Logo image (SVG, PNG, JPG, WEBP, GIF, AVIF)
  --logo-width <px>       Logo width in pixels (default: set by the template)
  --no-logo               Do not render a logo
  --no-frame              Disable ornate frame/corners
  --format <name>         Image format: ${IMAGE_FORMATS.join(", ")} (default: ${DEFAULTS.format})
  --output <path>         Output file (default: ${DEFAULTS.output})
  --stdout                Write the image to stdout; same as --output -
  -h, --help              Show this help
  -v, --version           Show version

Examples:
  bun run index.ts "Launch Day" --subtitle "Now live" --domain example.com
  gen-og --template minimal --accent "#7dd3fc" --background "#0b1020" -o public/og.png
  gen-og --template editorial --logo ./brand/logo.svg --output og.png
  gen-og "Preview" --format webp -o preview.webp
  gen-og "Pipe" --stdout > og.png`;
}

export function fail(message: string): never {
	console.error(`gen-og-img: ${message}\n\n${usage()}`);
	process.exit(1);
}

function stringOption(
	values: Record<string, unknown>,
	key: string,
): string | undefined {
	const value = values[key];
	return typeof value === "string" ? value : undefined;
}

function booleanOption(values: Record<string, unknown>, key: string): boolean {
	return values[key] === true;
}

function emptyToUndefined(value: string | undefined): string | undefined {
	if (value === undefined) return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function colorOption(
	values: Record<string, unknown>,
	key: string,
	fallback: string,
): string {
	const value = (stringOption(values, key) ?? fallback).trim();
	if (!isValidColor(value)) {
		fail(
			`${key} must be a hex value, rgb(), hsl(), or a CSS color name; got "${value}"`,
		);
	}
	return value;
}

function parseAlign(raw: string): Align {
	if (!(ALIGNMENTS as readonly string[]).includes(raw)) {
		fail(`align must be one of: ${ALIGNMENTS.join(", ")}`);
	}
	return raw as Align;
}

function parseFormat(raw: string): ImageFormat {
	if (!(IMAGE_FORMATS as readonly string[]).includes(raw)) {
		fail(`format must be one of: ${IMAGE_FORMATS.join(", ")}`);
	}
	return raw as ImageFormat;
}

/** Pick the format from a file extension, or undefined when it is unknown. */
function formatFromExtension(path: string): ImageFormat | undefined {
	const lower = path.toLowerCase();
	return IMAGE_FORMATS.find((format) =>
		FORMAT_EXTENSIONS[format].some((extension) =>
			lower.endsWith(extension),
		),
	);
}

function parseTimeout(raw: string | undefined, fallback: number): number {
	if (raw === undefined) return fallback;
	const value = Number(raw);
	if (!Number.isInteger(value) || value < 1000 || value > 600_000) {
		fail("timeout must be an integer between 1000 and 600000 ms");
	}
	return value;
}

function parseLogoWidth(raw: string | undefined): number | undefined {
	if (raw === undefined) return undefined;
	const value = Number(raw);
	if (!Number.isInteger(value) || value < 10 || value > 2000) {
		fail("logo-width must be an integer between 10 and 2000");
	}
	return value;
}

function parseSize(name: string, raw: string | undefined, fallback: number) {
	if (raw === undefined) return fallback;
	const value = Number(raw);
	if (!Number.isInteger(value) || value < 100 || value > 5000) {
		fail(`${name} must be an integer between 100 and 5000`);
	}
	return value;
}

const STRING_OPTIONS = new Set([
	"title",
	"subtitle",
	"domain",
	"template",
	"align",
	"font",
	"font-file",
	"timeout",
	"format",
	"width",
	"height",
	"accent",
	"background",
	"highlight",
	"text",
	"muted",
	"logo",
	"logo-width",
	"output",
]);
const BOOLEAN_OPTIONS = new Set([
	"no-logo",
	"no-frame",
	"stdout",
	"help",
	"version",
]);
const SHORT_OPTIONS: Record<string, string> = {
	o: "output",
	h: "help",
	v: "version",
};

function parseArguments(argv: string[]) {
	const values: Record<string, string | boolean> = {};
	const positionals: string[] = [];
	let optionsEnded = false;

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (optionsEnded) {
			positionals.push(arg);
			continue;
		}
		if (arg === "--") {
			optionsEnded = true;
			continue;
		}

		if (arg.startsWith("--")) {
			const body = arg.slice(2);
			const equals = body.indexOf("=");
			const name = equals === -1 ? body : body.slice(0, equals);
			const inline = equals === -1 ? undefined : body.slice(equals + 1);

			if (BOOLEAN_OPTIONS.has(name)) {
				values[name] =
					inline === undefined ||
					!(inline === "false" || inline === "0" || inline === "no");
				continue;
			}
			if (STRING_OPTIONS.has(name)) {
				if (inline !== undefined) {
					values[name] = inline;
					continue;
				}
				const next = argv[index + 1];
				if (next === undefined || next === "--" || next.startsWith("--")) {
					fail(
						`Option --${name} requires a value; use --${name}=<value> for values starting with '-'`,
					);
				}
				values[name] = next;
				index += 1;
				continue;
			}
			fail(`Unknown option: --${name}`);
		}

		if (arg.startsWith("-") && arg !== "-") {
			const body = arg.slice(1);
			const equals = body.indexOf("=");
			const flag = equals === -1 ? body : body.slice(0, equals);
			const inline = equals === -1 ? undefined : body.slice(equals + 1);
			const name = SHORT_OPTIONS[flag];
			if (!name) fail(`Unknown option: -${flag}`);

			if (BOOLEAN_OPTIONS.has(name)) {
				values[name] =
					inline === undefined ||
					!(inline === "false" || inline === "0" || inline === "no");
				continue;
			}
			if (STRING_OPTIONS.has(name)) {
				if (inline !== undefined) {
					values[name] = inline;
					continue;
				}
				const next = argv[index + 1];
				if (
					next === undefined ||
					next === "--" ||
					(next.startsWith("-") && next !== "-")
				) {
					fail(
						`Option -${flag} requires a value; use -${flag}=<value> for values starting with '-'`,
					);
				}
				values[name] = next;
				index += 1;
				continue;
			}
		}

		positionals.push(arg);
	}

	return { values, positionals };
}

export interface ParsedCli {
	help: boolean;
	version: boolean;
	options: CliOptions;
}

export function parseCli(argv: string[]): ParsedCli {
	const { values, positionals } = parseArguments(argv);

	const template = stringOption(values, "template") ?? DEFAULTS.template;
	if (!(TEMPLATES as readonly string[]).includes(template)) {
		fail(`template must be one of: ${TEMPLATES.join(", ")}`);
	}

	const positionalTitle = positionals.join(" ").trim();
	const title = (
		stringOption(values, "title") ??
		(positionalTitle.length > 0 ? positionalTitle : undefined) ??
		DEFAULTS.title
	).trim();
	if (title.length === 0) fail("title cannot be empty");

	const fontFamily = (stringOption(values, "font") ?? DEFAULTS.font).trim();
	if (fontFamily.length === 0) fail("font cannot be empty");

	const subtitleOption = stringOption(values, "subtitle");
	const domainOption = stringOption(values, "domain");

	const outputOption = stringOption(values, "output") ?? DEFAULTS.output;
	const formatOption = stringOption(values, "format");
	const format =
		formatOption !== undefined
			? parseFormat(formatOption)
			: (formatFromExtension(outputOption) ?? DEFAULTS.format);

	return {
		help: values["help"] === true,
		version: values["version"] === true,
		options: {
			title,
			subtitle:
				subtitleOption === undefined
					? DEFAULTS.subtitle
					: emptyToUndefined(subtitleOption),
			domain:
				domainOption === undefined
					? DEFAULTS.domain
					: emptyToUndefined(domainOption),
			template: template as Template,
			align: parseAlign(stringOption(values, "align") ?? DEFAULTS.align),
			fontFamily,
			fontFile: emptyToUndefined(stringOption(values, "font-file")),
			timeoutMs: parseTimeout(
				stringOption(values, "timeout"),
				DEFAULTS.timeout,
			),
			width: parseSize("width", stringOption(values, "width"), DEFAULTS.width),
			height: parseSize(
				"height",
				stringOption(values, "height"),
				DEFAULTS.height,
			),
			accent: colorOption(values, "accent", DEFAULTS.accent),
			background: colorOption(values, "background", DEFAULTS.background),
			highlight: colorOption(values, "highlight", DEFAULTS.highlight),
			text: colorOption(values, "text", DEFAULTS.text),
			muted: colorOption(values, "muted", DEFAULTS.muted),
			format,
			stdout: booleanOption(values, "stdout") || outputOption === "-",
			output: outputOption,
			logoPath: emptyToUndefined(stringOption(values, "logo")),
			logoWidth: parseLogoWidth(stringOption(values, "logo-width")),
			noLogo: booleanOption(values, "no-logo"),
			showFrame: !booleanOption(values, "no-frame"),
		} satisfies CliOptions,
	};
}
