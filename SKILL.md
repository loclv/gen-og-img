---
name: gen-og-img
description: Generate Open Graph (OG) and banner images (PNG) from a title with the gen-og CLI. Use for social preview images, blog and docs headers, or any 1200x630 branded image.
---

# gen-og-img

Use the `gen-og` CLI to make one PNG image from text. It renders HTML in a headless `Bun.WebView` and saves a screenshot.

## Requirements

- Bun version 1.3.12 or newer. Check with `bun --version`.
- Network access. The CLI downloads Google Fonts on each run.
- Run it where you want the default logo and output paths to resolve. Both are relative to the current directory.

## Run it

Installed binary:

```bash
gen-og "Title" --subtitle "Supporting text" --domain example.com -o public/og.png
```

From this repository, without installing:

```bash
bun run index.ts "Title" --subtitle "Supporting text" --domain example.com -o public/og.png
```

Then check the exit code and the log line `Generated OG image: <path>`.

## Options

| Option | Default | Notes |
|---|---|---|
| positional text or `--title` | `Mindfulness` | All positions join into the title, with spaces. |
| `--subtitle` | a default sentence | Pass `--subtitle ""` to remove it. |
| `--domain` | `pages.dev` | Short label or URL. Pass `""` to remove it. |
| `--template` | `ornate` | `ornate`, `minimal`, or `editorial`. Other values fail. |
| `--font` | `Montserrat` | Any Google Font family name. |
| `--width` / `--height` | `1200` / `630` | Integer from 100 to 5000. |
| `--accent` | `#dfb77c` | Accent color, usually a hex value. |
| `--background` | `#090f1d` | Background color. |
| `--highlight` | `#182642` | Ornate radial highlight. |
| `--text` / `--muted` | `#ffffff` / `#f6ede3` | Title and subtitle colors. |
| `--logo <path\|url>` | auto | SVG, PNG, JPG, WEBP, GIF, AVIF, or an `http(s)` URL. |
| `--no-logo` | off | Turn the logo off. |
| `--no-frame` | off | Remove the ornate frame and corners. |
| `--output`, `-o` | `public/og.png` | Must be `.png`. `.png` is added when there is no extension. |
| `-h`, `--help` | | Print usage. |
| `-v`, `--version` | | Print the version. |

## Templates

- `ornate` (default): centered, logo on top, divider, domain pill, gold frame with corner marks. Use for launches and announcements.
- `minimal`: centered, small accent bar, no frame. Use for a clean brand image.
- `editorial`: title and subtitle on the left, large logo on the right. Use for blog and article covers.

## Rules

- Output is a PNG file only. `-o -` (stdout) fails.
- The output folder is created when it does not exist.
- A logo at `public/logo/SVG/2.svg` is used automatically if the file exists. Add `--no-logo` to stop this, or `--logo <path>` to use another file.
- An SVG logo gets recolored: the fill `#203555` in class `.st0` becomes the `--accent` color.
- Option values that start with `-` must use the `=` form, for example `--title=-draft`.
- On error the CLI writes `gen-og-img: <reason>` and the usage text to stderr and exits with code 1.

## Examples

```bash
# Ornate announcement image
gen-og "gen-og-img 0.2" \
  --subtitle "Faster OG images with Bun.WebView" \
  --domain https://github.com/loclv/gen-og-img \
  -o docs/og.png

# Minimal image with a custom palette, no logo
gen-og "Launch Day" --template minimal \
  --accent "#7dd3fc" --background "#0b1020" \
  --no-logo -o public/launch.png

# Editorial cover with a remote logo
gen-og "Ship notes" --template editorial \
  --logo https://example.com/logo.png \
  --output docs/cover.png

# Square image, no frame, other font
gen-og "Weekly notes" --width 1080 --height 1080 \
  --template ornate --no-frame --font "Inter" -o public/square.png
```

## Check the result

```bash
test -f public/og.png && file public/og.png
```

`file` must report a PNG image with the width and height you asked for.
