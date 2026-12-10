#!/usr/bin/env bun

type OgChild = string;

function kebabCase(key: string): string {
	return key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

function cssStyle(style: Record<string, string | undefined>): string {
	return Object.entries(style)
		.filter(([, value]) => value !== undefined)
		.map(([key, value]) => `${kebabCase(key)}: ${value}`)
		.join("; ");
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function text(value: string): string {
	return escapeHtml(value);
}

function el(
	type: string,
	props: Record<string, unknown>,
	...children: OgChild[]
): string {
	const { style, ...attributes } = props;
	const styleObject =
		typeof style === "object" && style !== null
			? (style as Record<string, string | undefined>)
			: undefined;
	const styleAttr =
		styleObject && Object.keys(styleObject).length > 0
			? ` style="${cssStyle(styleObject)}"`
			: "";
	const attributeString = Object.entries(attributes)
		.filter(([, value]) => value !== undefined)
		.map(([key, value]) => `${kebabCase(key)}="${String(value)}"`)
		.join(" ");
	const content = children.join("");
	const open = `<${type}${attributeString ? ` ${attributeString}` : ""}${styleAttr}>`;
	const close = type === "img" ? "" : `</${type}>`;
	return `${open}${content}${close}`;
}

const DEFAULTS = {
	title: "Mindfulness",
	subtitle:
		"the practice of intentionally paying attention to the present moment",
	domain: "pages.dev",
	output: "public/og.png",
	logo: "public/logo/SVG/2.svg",
	font: "Montserrat",
	template: "ornate",
	width: 1200,
	height: 630,
	accent: "#dfb77c",
	background: "#090f1d",
	highlight: "#182642",
	text: "#ffffff",
	muted: "#f6ede3",
} as const;

const TEMPLATES = ["ornate", "minimal", "editorial"] as const;
type Template = (typeof TEMPLATES)[number];

interface CliOptions {
	title: string;
	subtitle: string | undefined;
	domain: string | undefined;
	template: Template;
	fontFamily: string;
	width: number;
	height: number;
	accent: string;
	background: string;
	highlight: string;
	text: string;
	muted: string;
	output: string;
	logoPath: string | undefined;
	noLogo: boolean;
	showFrame: boolean;
}

interface RenderOptions extends CliOptions {
	logoDataUri: string | undefined;
	outputPath: string;
}

function usage(): string {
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

Examples:
  bun run index.ts "Launch Day" --subtitle "Now live" --domain example.com
  gen-og --template minimal --accent "#7dd3fc" --background "#0b1020" -o public/og.png
  gen-og --template editorial --logo ./brand/logo.svg --output og.png`;
}

function fail(message: string): never {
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
const BOOLEAN_OPTIONS = new Set(["no-logo", "no-frame", "help"]);
const SHORT_OPTIONS: Record<string, string> = { o: "output", h: "help" };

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

function parseCli(argv: string[]) {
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

interface FontResource {
	family: string;
	weight: number;
	style: "normal";
	data: ArrayBuffer;
	mimeType: string;
	format: string;
}

async function fetchGoogleFont(
	family: string,
	weight: number,
): Promise<{ data: ArrayBuffer; mimeType: string; format: string }> {
	const cssFamily = encodeURIComponent(family).replace(/%20/g, "+");
	const cssUrl = `https://fonts.googleapis.com/css2?family=${cssFamily}:wght@${weight}&display=swap`;
	const css = await fetch(cssUrl).then((response) => response.text());
	const urls = [...css.matchAll(/src: url\((https:[^)]+)\)/g)].map(
		(match) => match[1],
	);
	const url = urls[0];
	if (!url) throw new Error(`No font found for ${family} ${weight}`);

	const fontResponse = await fetch(url);
	if (!fontResponse.ok) {
		throw new Error(
			`Failed to download font: ${fontResponse.status} ${fontResponse.statusText}`,
		);
	}
	const data = await fontResponse.arrayBuffer();
	const mimeType = url.endsWith(".woff2") ? "font/woff2" : "font/ttf";
	const format = mimeType === "font/woff2" ? "woff2" : "truetype";
	return { data, mimeType, format };
}

async function loadFonts(fontFamily: string): Promise<FontResource[]> {
	const weights = [400, 700] as const;
	const fonts = await Promise.all(
		weights.map(async (weight) => {
			const { data, mimeType, format } =
				await fetchGoogleFont(fontFamily, weight);
			return {
				family: fontFamily,
				weight,
				style: "normal" as const,
				data,
				mimeType,
				format,
			};
		}),
	);
	return fonts;
}

function fontFaceCss(font: FontResource): string {
	const dataUri = `data:${font.mimeType};base64,${Buffer.from(font.data).toString("base64")}`;
	return `@font-face { font-family: '${font.family}'; font-style: ${font.style}; font-weight: ${font.weight}; font-display: swap; src: url('${dataUri}') format('${font.format}'); }`;
}

function extname(filePath: string): string {
	const withoutQuery = filePath.split("?")[0] ?? filePath;
	const base = withoutQuery.split(/[\\/]/).pop() ?? withoutQuery;
	const dot = base.lastIndexOf(".");
	return dot > 0 ? base.slice(dot) : "";
}

const LOGO_MIME_TYPES: Record<string, string> = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif": "image/gif",
	".avif": "image/avif",
	".bmp": "image/bmp",
};

function logoMimeType(extension: string): string {
	const mimeType = LOGO_MIME_TYPES[extension.toLowerCase()];
	if (!mimeType) {
		throw new Error(`Unsupported logo file type: ${extension || "(none)"}`);
	}
	return mimeType;
}

async function loadLogo(
	logoPath: string | undefined,
	accent: string,
): Promise<string | undefined> {
	if (!logoPath) return undefined;

	const isUrl = /^https?:\/\//i.test(logoPath);
	let svgText: string | undefined;
	let binary: ArrayBuffer | undefined;
	let mimeType = "image/png";

	if (isUrl) {
		const response = await fetch(logoPath);
		if (!response.ok) {
			throw new Error(
				`Failed to fetch logo: ${response.status} ${response.statusText}`,
			);
		}
		const contentType = response.headers.get("content-type") ?? "";
		const extension = extname(new URL(logoPath).pathname);
		if (contentType.includes("svg") || extension.toLowerCase() === ".svg") {
			svgText = await response.text();
		} else {
			binary = await response.arrayBuffer();
			mimeType = contentType.split(";")[0] || logoMimeType(extension);
		}
	} else {
		const file = Bun.file(logoPath);
		if (!(await file.exists())) {
			throw new Error(`Logo file not found: ${logoPath}`);
		}
		const extension = extname(logoPath);
		if (extension.toLowerCase() === ".svg") {
			svgText = await file.text();
		} else {
			binary = await file.arrayBuffer();
			mimeType = logoMimeType(extension);
		}
	}

	if (svgText !== undefined) {
		const recoloredSvg = svgText.replace(
			/\.st0\{fill:#203555;\}/g,
			`.st0{fill:${accent};}`,
		);
		return `data:image/svg+xml;utf8,${encodeURIComponent(recoloredSvg)}`;
	}

	if (!binary) throw new Error("Logo could not be loaded");
	return `data:${mimeType};base64,${Buffer.from(binary).toString("base64")}`;
}

async function resolveRenderOptions(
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

function isHexColor(color: string): boolean {
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color);
}

function toRgba(color: string, alpha = 1): string {
	const match = /^#([0-9a-f]{3,8})$/i.exec(color.trim());
	if (!match) return color;
	let hex = match[1] ?? "";
	if (hex.length === 3 || hex.length === 4) {
		hex = [...hex].map((char) => char + char).join("");
	}
	const r = parseInt(hex.slice(0, 2), 16);
	const g = parseInt(hex.slice(2, 4), 16);
	const b = parseInt(hex.slice(4, 6), 16);
	const sourceAlpha =
		hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : alpha;
	return `rgba(${r}, ${g}, ${b}, ${Math.round(sourceAlpha * 1000) / 1000})`;
}

function withAlpha(color: string, alpha: number): string {
	return isHexColor(color) ? toRgba(color, alpha) : color;
}

function softAccent(options: RenderOptions): string {
	return isHexColor(options.accent)
		? toRgba(options.accent, 0.16)
		: "rgba(255, 255, 255, 0.08)";
}

function backgroundImage(options: RenderOptions): string | undefined {
	if (options.template === "ornate") {
		return `radial-gradient(circle at 50% 32%, ${options.highlight} 0%, ${options.background} 75%)`;
	}
	const glow = softAccent(options);
	if (options.template === "minimal") {
		return `linear-gradient(180deg, ${glow} 0%, ${options.background} 52%)`;
	}
	return `radial-gradient(circle at 85% 10%, ${glow} 0%, ${options.background} 55%)`;
}

function fitFontSize(
	text: string,
	ideal: number,
	min: number,
	max: number,
): number {
	const length = Array.from(text).length;
	const factor =
		length > 72
			? 0.68
			: length > 48
				? 0.78
				: length > 36
					? 0.86
					: length > 24
						? 0.93
						: 1;
	return Math.max(min, Math.min(max, Math.round(ideal * factor)));
}

function domainPill(
	domain: string,
	options: RenderOptions,
	fontSize = 16,
): string {
	return el(
		"div",
		{
			style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				background: withAlpha(options.accent, 0.12),
				border: `1px solid ${withAlpha(options.accent, 0.4)}`,
				padding: "8px 28px",
				borderRadius: "9999px",
			},
		},
		el(
			"span",
			{
				style: {
					fontSize: `${fontSize}px`,
					fontFamily: `'${options.fontFamily}'`,
					fontWeight: "700",
					letterSpacing: "0.2em",
					textTransform: "uppercase",
					color: options.accent,
				},
			},
			text(domain),
		),
	);
}

function divider(options: RenderOptions, width: number): string {
	const gradient = withAlpha(options.accent, 0.7);
	return el(
		"div",
		{
			style: {
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				gap: "14px",
				marginBottom: "18px",
				width: `${width}px`,
			},
		},
		el("div", {
			style: {
				flex: "1",
				height: "1px",
				background: `linear-gradient(to right, transparent, ${gradient})`,
			},
		}),
		el("div", {
			style: {
				width: "7px",
				height: "7px",
				backgroundColor: options.accent,
				transform: "rotate(45deg)",
			},
		}),
		el("div", {
			style: {
				flex: "1",
				height: "1px",
				background: `linear-gradient(to left, transparent, ${gradient})`,
			},
		}),
	);
}

function logoImage(
	options: RenderOptions,
	size: number,
	marginBottom?: number,
): string | null {
	if (!options.logoDataUri) return null;
	return el("img", {
		src: options.logoDataUri,
		style: {
			width: `${size}px`,
			height: `${size}px`,
			objectFit: "contain",
			marginBottom:
				marginBottom === undefined ? undefined : `${marginBottom}px`,
			filter: "drop-shadow(0 10px 24px rgba(0, 0, 0, 0.6))",
		},
	});
}

function buildOrnate(options: RenderOptions): string {
	const padding = Math.max(
		28,
		Math.round(Math.min(options.width, options.height) * 0.064),
	);
	const frameOffset = Math.max(18, Math.round(options.width * 0.02));
	const innerOffset = frameOffset + 10;
	const cornerOffset = Math.max(12, frameOffset - 4);
	const logoSize = Math.round(options.width * 0.19);
	const titleSize = fitFontSize(options.title, options.width * 0.04, 30, 64);
	const subtitleSize = fitFontSize(
		options.subtitle ?? "",
		options.width * 0.019,
		15,
		28,
	);
	const frameChildren: string[] = [];

	if (options.showFrame) {
		const border = `1px solid ${withAlpha(options.accent, 0.4)}`;
		const innerBorder = `1px solid ${withAlpha(options.accent, 0.16)}`;
		const cornerBorder = `2.5px solid ${options.accent}`;
		frameChildren.push(
			el("div", {
				style: {
					position: "absolute",
					top: `${frameOffset}px`,
					left: `${frameOffset}px`,
					right: `${frameOffset}px`,
					bottom: `${frameOffset}px`,
					border,
					borderRadius: "16px",
				},
			}),
			el("div", {
				style: {
					position: "absolute",
					top: `${innerOffset}px`,
					left: `${innerOffset}px`,
					right: `${innerOffset}px`,
					bottom: `${innerOffset}px`,
					border: innerBorder,
					borderRadius: "10px",
				},
			}),
			el("div", {
				style: {
					position: "absolute",
					top: `${cornerOffset}px`,
					left: `${cornerOffset}px`,
					width: "20px",
					height: "20px",
					borderTop: cornerBorder,
					borderLeft: cornerBorder,
				},
			}),
			el("div", {
				style: {
					position: "absolute",
					top: `${cornerOffset}px`,
					right: `${cornerOffset}px`,
					width: "20px",
					height: "20px",
					borderTop: cornerBorder,
					borderRight: cornerBorder,
				},
			}),
			el("div", {
				style: {
					position: "absolute",
					bottom: `${cornerOffset}px`,
					left: `${cornerOffset}px`,
					width: "20px",
					height: "20px",
					borderBottom: cornerBorder,
					borderLeft: cornerBorder,
				},
			}),
			el("div", {
				style: {
					position: "absolute",
					bottom: `${cornerOffset}px`,
					right: `${cornerOffset}px`,
					width: "20px",
					height: "20px",
					borderBottom: cornerBorder,
					borderRight: cornerBorder,
				},
			}),
		);
	}

	const coreChildren: string[] = [];
	const logo = logoImage(options, logoSize, 12);
	if (logo) coreChildren.push(logo);
	coreChildren.push(
		el(
			"div",
			{
				style: {
					fontSize: `${titleSize}px`,
					fontFamily: `'${options.fontFamily}'`,
					fontWeight: "700",
					color: options.text,
					letterSpacing: "0.03em",
					marginBottom: "14px",
					lineHeight: "1.15",
					textShadow: "0 3px 14px rgba(0, 0, 0, 0.7)",
				},
			},
			text(options.title),
		),
	);
	if (options.subtitle) {
		coreChildren.push(divider(options, Math.round(options.width * 0.28)));
		coreChildren.push(
			el(
				"div",
				{
					style: {
						fontSize: `${subtitleSize}px`,
						fontFamily: `'${options.fontFamily}'`,
						fontWeight: "400",
						color: options.muted,
						lineHeight: "1.4",
						maxWidth: `${Math.round(options.width * 0.72)}px`,
						marginBottom: "26px",
						letterSpacing: "0.01em",
						textShadow: "0 2px 8px rgba(0, 0, 0, 0.5)",
					},
				},
				text(options.subtitle),
			),
		);
	}
	if (options.domain) coreChildren.push(domainPill(options.domain, options));

	const content = el(
		"div",
		{
			style: {
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				textAlign: "center",
				maxWidth: `${Math.round(options.width * 0.82)}px`,
			},
		},
		...coreChildren,
	);

	return el(
		"div",
		{
			style: {
				height: `${options.height}px`,
				width: `${options.width}px`,
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				backgroundColor: options.background,
				backgroundImage: backgroundImage(options),
				fontFamily: `'${options.fontFamily}'`,
				position: "relative",
				padding: `${padding}px`,
				boxSizing: "border-box",
			},
		},
		...frameChildren,
		content,
	);
}

function buildMinimal(options: RenderOptions): string {
	const padding = Math.max(48, Math.round(options.width * 0.05));
	const logoSize = Math.round(options.width * 0.12);
	const titleSize = fitFontSize(options.title, options.width * 0.058, 36, 84);
	const subtitleSize = fitFontSize(
		options.subtitle ?? "",
		options.width * 0.019,
		16,
		28,
	);
	const children: string[] = [];
	const logo = logoImage(options, logoSize, 28);
	if (logo) children.push(logo);
	children.push(
		el("div", {
			style: {
				width: "72px",
				height: "4px",
				backgroundColor: options.accent,
				borderRadius: "9999px",
				marginBottom: "28px",
			},
		}),
		el(
			"div",
			{
				style: {
					fontSize: `${titleSize}px`,
					fontFamily: `'${options.fontFamily}'`,
					fontWeight: "700",
					color: options.text,
					letterSpacing: "-0.02em",
					lineHeight: "1.08",
					textAlign: "center",
				},
			},
			text(options.title),
		),
	);
	if (options.subtitle) {
		children.push(
			el(
				"div",
				{
					style: {
						fontSize: `${subtitleSize}px`,
						fontFamily: `'${options.fontFamily}'`,
						fontWeight: "400",
						color: options.muted,
						lineHeight: "1.45",
						maxWidth: `${Math.round(options.width * 0.72)}px`,
						marginTop: "22px",
						textAlign: "center",
					},
				},
				text(options.subtitle),
			),
		);
	}
	if (options.domain) {
		children.push(
			el(
				"div",
				{
					style: {
						fontSize: "18px",
						fontFamily: `'${options.fontFamily}'`,
						fontWeight: "700",
						letterSpacing: "0.24em",
						textTransform: "uppercase",
						color: options.accent,
						marginTop: "30px",
					},
				},
				text(options.domain),
			),
		);
	}

	return el(
		"div",
		{
			style: {
				height: `${options.height}px`,
				width: `${options.width}px`,
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				backgroundColor: options.background,
				backgroundImage: backgroundImage(options),
				fontFamily: `'${options.fontFamily}'`,
				padding: `${padding}px`,
				boxSizing: "border-box",
			},
		},
		...children,
	);
}

function buildEditorial(options: RenderOptions): string {
	const padding = Math.max(56, Math.round(options.width * 0.06));
	const logoSize = Math.round(options.width * 0.2);
	const titleSize = fitFontSize(options.title, options.width * 0.07, 40, 104);
	const subtitleSize = fitFontSize(
		options.subtitle ?? "",
		options.width * 0.021,
		18,
		30,
	);
	const leftChildren: string[] = [];
	if (options.domain) {
		leftChildren.push(
			el(
				"div",
				{
					style: {
						fontSize: "18px",
						fontFamily: `'${options.fontFamily}'`,
						fontWeight: "700",
						letterSpacing: "0.28em",
						textTransform: "uppercase",
						color: options.accent,
						marginBottom: "26px",
					},
				},
				text(options.domain),
			),
		);
	}
	leftChildren.push(
		el(
			"div",
			{
				style: {
					fontSize: `${titleSize}px`,
					fontFamily: `'${options.fontFamily}'`,
					fontWeight: "700",
					color: options.text,
					letterSpacing: "-0.03em",
					lineHeight: "1.04",
					maxWidth: `${Math.round(options.width * 0.52)}px`,
					textShadow: "0 4px 18px rgba(0, 0, 0, 0.55)",
				},
			},
			text(options.title),
		),
	);
	if (options.subtitle) {
		leftChildren.push(
			el(
				"div",
				{
					style: {
						fontSize: `${subtitleSize}px`,
						fontFamily: `'${options.fontFamily}'`,
						fontWeight: "400",
						color: options.muted,
						lineHeight: "1.45",
						maxWidth: `${Math.round(options.width * 0.5)}px`,
						marginTop: "24px",
					},
				},
				text(options.subtitle),
			),
		);
	}
	leftChildren.push(
		el("div", {
			style: {
				width: "96px",
				height: "4px",
				backgroundColor: options.accent,
				marginTop: "36px",
			},
		}),
	);

	const logo = logoImage(options, logoSize);
	const logoWrapper = logo
		? el(
				"div",
				{
					style: {
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						marginLeft: "48px",
						flexShrink: "0",
					},
				},
				logo,
			)
		: "";

	return el(
		"div",
		{
			style: {
				height: `${options.height}px`,
				width: `${options.width}px`,
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
				justifyContent: logo ? "space-between" : "flex-start",
				backgroundColor: options.background,
				backgroundImage: backgroundImage(options),
				fontFamily: `'${options.fontFamily}'`,
				padding: `${padding}px`,
				boxSizing: "border-box",
			},
		},
		el(
			"div",
			{
				style: {
					display: "flex",
					flexDirection: "column",
					justifyContent: "center",
					flex: "1",
				},
			},
			...leftChildren,
		),
		logoWrapper,
	);
}

function buildLayout(options: RenderOptions): string {
	if (options.template === "minimal") return buildMinimal(options);
	if (options.template === "editorial") return buildEditorial(options);
	return buildOrnate(options);
}

async function buildDocument(
	options: RenderOptions,
	fonts: FontResource[],
): Promise<string> {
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

async function renderPng(
	options: RenderOptions,
	fonts: FontResource[],
): Promise<Uint8Array> {
	const html = await buildDocument(options, fonts);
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

async function main() {
	const { help, options } = parseCli(Bun.argv.slice(2));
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
