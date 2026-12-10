export interface FontResource {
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

export async function loadFonts(fontFamily: string): Promise<FontResource[]> {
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

export function fontFaceCss(font: FontResource): string {
	const dataUri = `data:${font.mimeType};base64,${Buffer.from(font.data).toString("base64")}`;
	return `@font-face { font-family: '${font.family}'; font-style: ${font.style}; font-weight: ${font.weight}; font-display: swap; src: url('${dataUri}') format('${font.format}'); }`;
}
