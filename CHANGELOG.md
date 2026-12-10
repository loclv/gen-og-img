# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `--align left|center` for the `ornate` and `minimal` templates. Default: `center`.
- `--logo-width <px>` to set the logo size. Default: set by the template.
- `--format png|jpeg|webp` to choose the image type. Default: `png`, or the format of the output extension.
- `--stdout` and `-o -` to write the image to stdout for pipes. Log lines go to stderr in that case.
- `--timeout <ms>` to stop a slow render. Default: 30000. A timeout exits with a clear message.
- `--font-file <path>` to use a local TTF, OTF, WOFF, or WOFF2 font and skip the network.
- Font cache in the user cache folder (override with `GEN_OG_CACHE_DIR`), so later runs reuse downloaded fonts.
- Color check for `--accent`, `--background`, `--highlight`, `--text` and `--muted`. Hex, `rgb()`, `hsl()`, and CSS color names are accepted.

### Changed

- Font downloads use an 8 s timeout and fail with one clear message that names `--font-file`.
- An unknown Google Font family reports the family name and links to fonts.google.com, instead of `No font found for X 400`.

## [0.2.0] - 2026-12-10

### Added

- `CHANGELOG.md` to track releases.
- Regenerated `docs/logo.png` and `public/example.png` with the corrected renderer.

### Fixed

- Removed the asymmetric white padding around rendered images: WebKit's default `body` margin offset the 1200x630 canvas by 8px on the top/left and clipped it at the bottom/right. The document now resets `html`/`body` margins and paints the configured background color.
- Fixed renders hanging whenever a logo was used: the logo finished loading before the `load` listener was attached, so the wait never resolved. Waiters now complete immediately when `image.complete` is true.

## [0.1.0] - 2026-12-09

### Added

- Initial npm release of the `gen-og` CLI.
- `ornate`, `minimal`, and `editorial` templates with configurable size, colors, subtitle, domain, and logo (SVG or raster).
- Rendering with `Bun.WebView` and `Bun.Image`, replacing Satori and `@resvg/resvg-js`.
- Google Fonts fetched from CSS and inlined as base64 `@font-face` data URIs.
- PNG output, npm package metadata, `files`, and `engines` (`bun >= 1.3.12`).

[Unreleased]: https://github.com/loclv/gen-og-img/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/loclv/gen-og-img/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/loclv/gen-og-img/releases/tag/v0.1.0
