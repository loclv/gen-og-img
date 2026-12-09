# gen-og-img

![og](./docs/og.png)

```bash
bun run gen-og "gen-og-img" \
  --subtitle "Generate customizable Open Graph images with Bun, Bun.WebView, and Bun.Image" \
  --domain https://github.com/loclv/gen-og-img \
  --template editorial \
  --output logo.png
```

![logo](./docs/logo.png)

Generate customizable Open Graph images with Bun, Bun.WebView, and Bun.Image.

## Install

```bash
bun add -g gen-og-img
```

Or with npm:

```bash
npm install -g gen-og-img
```

Or run once without installing:

```bash
npx gen-og-img
```

## Usage

```bash
bun run gen-og -- "Your Title" --subtitle "Supporting text" --domain example.com
```

Or run the file directly:

```bash
bun run index.ts --help
./index.ts "Your Title" --template minimal -o public/og.png
```

## Options

| Option | Description |
|---|---|
| `--title <text>` | OG title. A positional title also works. |
| `--subtitle <text>` | Supporting text below the title. |
| `--domain <text>` | Domain or label shown in the image. |
| `--template <name>` | `ornate`, `minimal`, or `editorial`. Default: `ornate`. |
| `--font <name>` | Google Font family. Default: `Montserrat`. |
| `--width <px>` / `--height <px>` | Output dimensions. Default: `1200x630`. |
| `--accent <color>` | Accent color. Default: `#dfb77c`. |
| `--background <color>` | Background color. Default: `#090f1d`. |
| `--highlight <color>` | Ornate radial highlight. Default: `#182642`. |
| `--text <color>` / `--muted <color>` | Title and subtitle colors. |
| `--logo <path\|url>` | Logo image: SVG, PNG, JPG, WEBP, GIF, AVIF, or URL. |
| `--no-logo` | Do not render a logo. |
| `--no-frame` | Disable ornate frame/corners. |
| `--output <path>` / `-o` | Output file. Use `.png`. Default: `public/og.png`. |

## Examples

![example](./public/example.png)

```bash
# Default ornate OG image
bun run gen-og

# Minimal custom brand image
bun run gen-og "Launch Day" \
  --template minimal \
  --accent "#7dd3fc" \
  --background "#0b1020" \
  --domain example.com \
  -o public/og.png

# Editorial layout with logo
bun run gen-og "Big Announcement" \
  --template editorial \
  --logo ./brand/logo.svg \
  --output og.png
```

If `public/logo/SVG/2.svg` exists, it is used automatically as the default logo. Pass `--no-logo` to disable it or `--logo <path>` to override it.

The image is rendered by loading a generated HTML document into a headless `Bun.WebView` and capturing a screenshot, then encoding it through `Bun.Image`. Fonts are fetched from Google Fonts and inlined via `@font-face`.

## Checks

```bash
bun run typecheck
```
