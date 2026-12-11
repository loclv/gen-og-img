# gen-og-img

![og](./docs/og.png)

```bash
gen-og "gen-og-img" \
  --subtitle "Generate customizable Open Graph images with Bun, Bun.WebView, and Bun.Image" \
  --domain https://github.com/loclv/gen-og-img \
  --template editorial \
  --output docs/logo.png
```

![logo](./docs/logo.png)

Generate customizable Open Graph (OG), banner images with Bun, Bun.WebView, and Bun.Image.

```bash
# Minimal custom brand image
gen-og "Launch Day" \
  --template minimal \
  --accent "#7dd3fc" \
  --background "#0b1020" \
  --domain example.com \
  -o public/example.png
```

![example](./public/example.png)

webp format:

![tuvibachviet](./public/tuvibachviet.webp)

```bash
gen-og --title "mm" --subtitle "Generate a Conventional Commit message from Git changes and commit it in one step." --domain "github.com/loclv/mm" --template editorial --logo ./src/assets/logo.svg --logo-width 180 --accent "#ff7a59" --background "#0e1116" --output public/og.png
```

![mm](./public/mm.png)

## Problems

- Manual OG, banner image generation is time-consuming and error-prone.
- Existing tools are often complex or lack customization options.
- Need a simple, fast, and customizable CLI tool for AI Agents.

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

## For AI Agents

This repository includes [`SKILL.md`](./SKILL.md), an agent skill that explains how to use the CLI. It lists the options, the templates, the defaults, and the rules an agent must follow.

To give the skill to an agent, copy or link `SKILL.md` into the agent's skills folder, or point the agent at this file. The skill covers the same commands as this README, so an agent can make an image without more instructions.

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
| `--align <side>` | `left` or `center`. Default: `center`. Works with `ornate` and `minimal`. |
| `--font <name>` | Google Font family. Default: `Montserrat`. |
| `--font-file <path>` | Local `.ttf`, `.otf`, `.woff`, or `.woff2` file. Skips Google Fonts, so it works offline. |
| `--timeout <ms>` | Stop rendering after this time. Integer from 1000 to 600000. Default: `30000`. |
| `--width <px>` / `--height <px>` | Output dimensions. Default: `1200x630`. |
| `--accent <color>` | Accent color. Default: `#dfb77c`. |
| `--background <color>` | Background color. Default: `#090f1d`. |
| `--highlight <color>` | Ornate radial highlight. Default: `#182642`. |
| `--text <color>` / `--muted <color>` | Title and subtitle colors. |
| `--logo <path\|url>` | Logo image: SVG, PNG, JPG, WEBP, GIF, AVIF, or URL. |
| `--logo-width <px>` | Logo width in pixels, from 10 to 2000. Default: set by the template. |
| `--no-logo` | Do not render a logo. |
| `--no-frame` | Disable ornate frame/corners. |
| `--format <name>` | `png`, `jpeg`, or `webp`. Default: taken from the output extension, else `png`. |
| `--output <path>` / `-o` | Output file. Default: `public/og.png`. |
| `--stdout` | Write the image to stdout. Same as `--output -`, for pipes. |
| `-v`, `--version` | Print the CLI version. |

## Examples

```bash
# Default ornate OG image
gen-og

# Editorial layout with logo
gen-og "Big Announcement" \
  --template editorial \
  --logo ./brand/logo.svg \
  --output og.png
```

`--align left` moves the text, divider, and logo to the left edge in the `ornate` and `minimal` templates. The `editorial` template always puts the text on the left.

`--logo-width` sets the logo box width. The logo keeps its shape, so the height matches the width. Large values can take space from the title.

If `public/logo/SVG/2.svg` exists, it is used automatically as the default logo. Pass `--no-logo` to disable it or `--logo <path>` to override it.

The image is rendered by loading a generated HTML document into a headless `Bun.WebView` and capturing a screenshot, then encoding it through `Bun.Image`. WebP and JPEG make much smaller files, which is good for previews. Fonts are fetched from Google Fonts and inlined via `@font-face`.

Downloaded fonts are kept in the user cache folder, so later runs do not download them again:

- macOS: `~/Library/Caches/gen-og-img/fonts`
- Linux: `$XDG_CACHE_HOME/gen-og-img/fonts` or `~/.cache/gen-og-img/fonts`
- Windows: `%LOCALAPPDATA%\gen-og-img\fonts`

Set `GEN_OG_CACHE_DIR` to use another folder. To skip the download completely, pass `--font-file <path>`.

Colors accept a hex value, `rgb()`, `hsl()`, or a CSS color name. A bad color stops the CLI with exit code 1.

Use `--format` to pick the image type. The file extension must match: `.png` for `png`, `.jpg` or `.jpeg` for `jpeg`, `.webp` for `webp`. When you do not pass `--format`, the extension picks the format.

To pipe the image, use `--stdout` or `-o -`. The CLI writes all log lines to stderr in that case, so the pipe gets only image bytes:

```bash
gen-og "Preview" --format webp --stdout > og.webp
```

## Checks

```bash
bun run typecheck
```

## License

MIT
