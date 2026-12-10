export function extname(filePath: string): string {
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

export async function loadLogo(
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
