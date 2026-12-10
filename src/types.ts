export const DEFAULTS = {
	title: "Mindfulness",
	subtitle:
		"the practice of intentionally paying attention to the present moment",
	domain: "pages.dev",
	output: "public/og.png",
	logo: "public/logo/SVG/2.svg",
	font: "Montserrat",
	timeout: 30_000,
	template: "ornate",
	format: "png",
	align: "center",
	width: 1200,
	height: 630,
	accent: "#dfb77c",
	background: "#090f1d",
	highlight: "#182642",
	text: "#ffffff",
	muted: "#f6ede3",
} as const;

export const TEMPLATES = ["ornate", "minimal", "editorial"] as const;
export type Template = (typeof TEMPLATES)[number];

export const IMAGE_FORMATS = ["png", "jpeg", "webp"] as const;
export type ImageFormat = (typeof IMAGE_FORMATS)[number];

export const ALIGNMENTS = ["left", "center"] as const;
export type Align = (typeof ALIGNMENTS)[number];

/** File extensions each format accepts, the preferred one first. */
export const FORMAT_EXTENSIONS: Record<ImageFormat, readonly string[]> = {
	png: [".png"],
	jpeg: [".jpg", ".jpeg"],
	webp: [".webp"],
};

export interface CliOptions {
	title: string;
	subtitle: string | undefined;
	domain: string | undefined;
	template: Template;
	align: Align;
	fontFamily: string;
	fontFile: string | undefined;
	timeoutMs: number;
	format: ImageFormat;
	stdout: boolean;
	width: number;
	height: number;
	accent: string;
	background: string;
	highlight: string;
	text: string;
	muted: string;
	output: string;
	logoPath: string | undefined;
	logoWidth: number | undefined;
	noLogo: boolean;
	showFrame: boolean;
}

export interface RenderOptions extends CliOptions {
	logoDataUri: string | undefined;
	outputPath: string;
}
