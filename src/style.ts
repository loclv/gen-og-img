import type { RenderOptions } from "./types.ts";

export function isHexColor(color: string): boolean {
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color);
}

export function toRgba(color: string, alpha = 1): string {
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

export function withAlpha(color: string, alpha: number): string {
	return isHexColor(color) ? toRgba(color, alpha) : color;
}

function softAccent(options: RenderOptions): string {
	return isHexColor(options.accent)
		? toRgba(options.accent, 0.16)
		: "rgba(255, 255, 255, 0.08)";
}

export function backgroundImage(options: RenderOptions): string | undefined {
	if (options.template === "ornate") {
		return `radial-gradient(circle at 50% 32%, ${options.highlight} 0%, ${options.background} 75%)`;
	}
	const glow = softAccent(options);
	if (options.template === "minimal") {
		return `linear-gradient(180deg, ${glow} 0%, ${options.background} 52%)`;
	}
	return `radial-gradient(circle at 85% 10%, ${glow} 0%, ${options.background} 55%)`;
}

export function fitFontSize(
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
