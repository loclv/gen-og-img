import { DEFAULTS, TEMPLATES } from "./types.ts";
import type { CliOptions, Template } from "./types.ts";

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
  --font <name>           Google Font family (default: ${DEFAULTS.font})
  --width <px>            Image width (default: ${DEFAULTS.width})
  --height <px>           Image height (default: ${DEFAULTS.height})
  --accent <color>        Accent color (default: ${DEFAULTS.accent})
  --background <color>    Background color (default: ${DEFAULTS.background})
  --highlight <color>     Ornate radial highlight (default: ${DEFAULTS.highlight})
  --text <color>          Title color (default: ${DEFAULTS.text})
  --muted <color>         Subtitle color (default: ${DEFAULTS.muted})
  --logo <path|url>       Logo image (SVG, PNG, JPG, WEBP, GIF, AVIF)
  --no-logo               Do not render a logo
  --no-frame              Disable ornate frame/corners
  --output <path>         Output file: .png (default: ${DEFAULTS.output})
  -h, --help              Show this help
  -v, --version           Show version

Examples:
  bun run index.ts "Launch Day" --subtitle "Now live" --domain example.com
  gen-og --template minimal --accent "#7dd3fc" --background "#0b1020" -o public/og.png
  gen-og --template editorial --logo ./brand/logo.svg --output og.png`;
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
	"font",
	"width",
	"height",
	"accent",
	"background",
	"highlight",
	"text",
	"muted",
	"logo",
	"output",
]);
const BOOLEAN_OPTIONS = new Set(["no-logo", "no-frame", "help", "version"]);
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
			fontFamily,
			width: parseSize("width", stringOption(values, "width"), DEFAULTS.width),
			height: parseSize(
				"height",
				stringOption(values, "height"),
				DEFAULTS.height,
			),
			accent: stringOption(values, "accent") ?? DEFAULTS.accent,
			background: stringOption(values, "background") ?? DEFAULTS.background,
			highlight: stringOption(values, "highlight") ?? DEFAULTS.highlight,
			text: stringOption(values, "text") ?? DEFAULTS.text,
			muted: stringOption(values, "muted") ?? DEFAULTS.muted,
			output: stringOption(values, "output") ?? DEFAULTS.output,
			logoPath: emptyToUndefined(stringOption(values, "logo")),
			noLogo: booleanOption(values, "no-logo"),
			showFrame: !booleanOption(values, "no-frame"),
		} satisfies CliOptions,
	};
}
