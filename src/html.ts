export type OgChild = string;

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

export function text(value: string): string {
	return escapeHtml(value);
}

export function el(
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
