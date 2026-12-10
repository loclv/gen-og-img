export const DEFAULTS = {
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

export const TEMPLATES = ["ornate", "minimal", "editorial"] as const;
export type Template = (typeof TEMPLATES)[number];

export interface CliOptions {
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

export interface RenderOptions extends CliOptions {
	logoDataUri: string | undefined;
	outputPath: string;
}
