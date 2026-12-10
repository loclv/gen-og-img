import { homedir, tmpdir } from "node:os";
import { extname, join } from "node:path";

export interface FontResource {
	family: string;
	weight: number;
	style: "normal";
	data: ArrayBuffer;
	mimeType: string;
	format: string;
	/** Prebuilt data URI. Used when several weights share one font file. */
	dataUri?: string;
}

export interface LoadFontOptions {
	fontFile?: string | undefined;
	timeoutMs?: number | undefined;
	/** Print cache hits. */
	verbose?: boolean;
}

const DEFAULT_FETCH_TIMEOUT_MS = 8_000;
const CACHE_VERSION = 1;
const WEIGHTS = [400, 700] as const;

const FONT_FILE_TYPES: Record<string, { mimeType: string; format: string }> = {
	".woff2": { mimeType: "font/woff2", format: "woff2" },
	".woff": { mimeType: "font/woff", format: "woff" },
	".ttf": { mimeType: "font/ttf", format: "truetype" },
	".otf": { mimeType: "font/otf", format: "opentype" },
};

function reason(error: unknown): string {
	if (error instanceof Error) {
		if (error.name === "TimeoutError") return "request timed out";
		if (error.name === "AbortError") return "request aborted";
		return error.message;
	}
	return String(error);
}

function slug(value: string): string {
	const cleaned = value
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
	return cleaned.length > 0 ? cleaned : "font";
}

/** Cache folder for downloaded fonts. Set GEN_OG_CACHE_DIR to override it. */
export function fontCacheDir(): string {
	const override = process.env["GEN_OG_CACHE_DIR"]?.trim();
	if (override) return override;
	const home = homedir();
	const base =
		process.env["XDG_CACHE_HOME"]?.trim() ||
		(process.platform === "darwin"
			? join(home, "Library", "Caches")
			: process.platform === "win32"
				? process.env["LOCALAPPDATA"]?.trim() || tmpdir()
				: join(home, ".cache"));
	return join(base, "gen-og-img", "fonts", `v${CACHE_VERSION}`);
}

interface CacheEntry {
	data: ArrayBuffer;
	mimeType: string;
	format: string;
}

async function readCache(key: string): Promise<CacheEntry | undefined> {
	const dir = fontCacheDir();
	const fontFile = Bun.file(join(dir, `${key}.font`));
	const metaFile = Bun.file(join(dir, `${key}.json`));
	try {
		if (!(await fontFile.exists()) || !(await metaFile.exists())) return undefined;
		const meta = (await metaFile.json()) as { mimeType?: string; format?: string };
		if (!meta.mimeType || !meta.format) return undefined;
		return {
			data: await fontFile.arrayBuffer(),
			mimeType: meta.mimeType,
			format: meta.format,
		};
	} catch {
		return undefined;
	}
}

async function writeCache(key: string, entry: CacheEntry): Promise<void> {
	const dir = fontCacheDir();
	try {
		await Bun.write(join(dir, `${key}.font`), entry.data);
		await Bun.write(
			join(dir, `${key}.json`),
			JSON.stringify({ mimeType: entry.mimeType, format: entry.format }),
		);
	} catch {
		// A read-only or full cache folder must not stop the render.
	}
}

async function fetchWithTimeout(
	url: string,
	timeoutMs: number,
): Promise<Response> {
	return fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
}

function networkError(family: string, error: unknown): Error {
	return new Error(
		`Could not download the Google Font "${family}" (${reason(error)}). ` +
			"Check your network, or pass --font-file <path> to use a local font file.",
	);
}

async function fetchGoogleFont(
	family: string,
	weight: number,
	timeoutMs: number,
): Promise<CacheEntry> {
	const cssFamily = encodeURIComponent(family).replace(/%20/g, "+");
	const cssUrl = `https://fonts.googleapis.com/css2?family=${cssFamily}:wght@${weight}&display=swap`;

	let response: Response;
	try {
		response = await fetchWithTimeout(cssUrl, timeoutMs);
	} catch (error) {
		throw networkError(family, error);
	}
	if (!response.ok) {
		throw new Error(
			`Unknown Google Font family "${family}" (HTTP ${response.status}). ` +
				"Use a family name from https://fonts.google.com, or pass --font-file <path> to use a local font file.",
		);
	}

	const css = await response.text();
	const urls = [...css.matchAll(/src: url\((https:[^)]+)\)/g)].map(
		(match) => match[1],
	);
	const url = urls[0];
	if (!url) {
		throw new Error(
			`Unknown Google Font family "${family}". ` +
				"Use a family name from https://fonts.google.com, or pass --font-file <path> to use a local font file.",
		);
	}

	let fontResponse: Response;
	try {
		fontResponse = await fetchWithTimeout(url, timeoutMs);
	} catch (error) {
		throw networkError(family, error);
	}
	if (!fontResponse.ok) {
		throw new Error(
			`Could not download the font file for "${family}" (HTTP ${fontResponse.status}). ` +
				"Try again, or pass --font-file <path> to use a local font file.",
		);
	}

	const data = await fontResponse.arrayBuffer();
	const isWoff2 = url.endsWith(".woff2");
	return {
		data,
		mimeType: isWoff2 ? "font/woff2" : "font/ttf",
		format: isWoff2 ? "woff2" : "truetype",
	};
}

async function loadGoogleFonts(
	family: string,
	timeoutMs: number,
	verbose: boolean,
): Promise<FontResource[]> {
	return Promise.all(
		WEIGHTS.map(async (weight) => {
			const key = `google-${slug(family)}-${weight}`;
			let entry = await readCache(key);
			if (entry) {
				if (verbose) console.log(`Font cache hit: ${family} ${weight}`);
			} else {
				entry = await fetchGoogleFont(family, weight, timeoutMs);
				await writeCache(key, entry);
			}
			return {
				family,
				weight,
				style: "normal" as const,
				data: entry.data,
				mimeType: entry.mimeType,
				format: entry.format,
			} satisfies FontResource;
		}),
	);
}

async function loadLocalFont(
	family: string,
	fontFile: string,
): Promise<FontResource[]> {
	const file = Bun.file(fontFile);
	if (!(await file.exists())) {
		throw new Error(`Local font file not found: ${fontFile}`);
	}
	const type = FONT_FILE_TYPES[extname(fontFile).toLowerCase()];
	if (!type) {
		throw new Error(
			`Unsupported font file: ${fontFile}. Use a .ttf, .otf, .woff, or .woff2 file.`,
		);
	}
	const data = await file.arrayBuffer();
	const dataUri = `data:${type.mimeType};base64,${Buffer.from(data).toString("base64")}`;
	return WEIGHTS.map(
		(weight) =>
			({
				family,
				weight,
				style: "normal",
				data,
				mimeType: type.mimeType,
				format: type.format,
				dataUri,
			}) satisfies FontResource,
	);
}

/**
 * Load the 400 and 700 weights of a font.
 *
 * With `fontFile`, the file is used for both weights and the network is not used.
 * Without it, the Google Fonts CSS and font files are downloaded and cached.
 */
export async function loadFonts(
	fontFamily: string,
	options: LoadFontOptions = {},
): Promise<FontResource[]> {
	const family = fontFamily.trim();
	if (family.length === 0) throw new Error("font cannot be empty");
	const fontFile = options.fontFile?.trim();
	if (fontFile && fontFile.length > 0) {
		return loadLocalFont(family, fontFile);
	}
	return loadGoogleFonts(
		family,
		options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS,
		options.verbose === true,
	);
}

export function fontFaceCss(font: FontResource): string {
	const dataUri =
		font.dataUri ??
		`data:${font.mimeType};base64,${Buffer.from(font.data).toString("base64")}`;
	return `@font-face { font-family: '${font.family}'; font-style: ${font.style}; font-weight: ${font.weight}; font-display: swap; src: url('${dataUri}') format('${font.format}'); }`;
}
