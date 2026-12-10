import { el, text } from "./html.ts";
import { backgroundImage, fitFontSize, withAlpha } from "./style.ts";
import type { RenderOptions } from "./types.ts";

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

/** Horizontal placement for the stacked templates. */
function alignBox(options: RenderOptions): "flex-start" | "center" {
	return options.align === "left" ? "flex-start" : "center";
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
	const logoSize = options.logoWidth ?? Math.round(options.width * 0.19);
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
				alignItems: alignBox(options),
				justifyContent: "center",
				textAlign: options.align,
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
				alignItems: alignBox(options),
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
	const logoSize = options.logoWidth ?? Math.round(options.width * 0.12);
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
					textAlign: options.align,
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
						textAlign: options.align,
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
				alignItems: alignBox(options),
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
	const logoSize = options.logoWidth ?? Math.round(options.width * 0.2);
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

export function buildLayout(options: RenderOptions): string {
	if (options.template === "minimal") return buildMinimal(options);
	if (options.template === "editorial") return buildEditorial(options);
	return buildOrnate(options);
}
