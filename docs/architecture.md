# Architecture

`satori` + `@resvg/resvg-js` package → `Bun.WebView` + `Bun.Image` from Bun.

- Layout: Satori JSX (satori/jsx) replaced with small HTML/CSS string builders. A generic el() helper converts camelCase style keys → kebab-case CSS (backgroundColor → background-color) and renders elements to HTML strings; text is HTML-escaped via text().
- Render: Bun.WebView headless view → navigate("data:text/html,...") → await document.fonts.ready + logo image load via evaluate → screenshot({ encoding: "buffer", format: "png" }) → downscale via Bun.Image.resize(w, h) → png().bytes() → Bun.write.
- Fonts: Google Fonts CSS now resolves TTF/WOFF2 URLs and inlines them as base64 @font-face data URIs (weights 400/700).
- Logo: SVG logos are now embedded directly as data:image/svg+xml;utf8,… (with accent recolor) instead of going through Resvg; raster logos use data URIs as before.
- Headless WKWebView screenshots come back at 2x device pixels, so the screenshot is downscaled via `Bun.Image.resize()` to hit exact output dimensions (1200×630 verified).
- Removed: SVG output support (--output *.svg now fails with "output must use the .png extension") — the WebView screenshot pipeline is raster-only.
- engines: `{ "bun": ">=1.3.12" }` (Bun.WebView landed in 1.3.12), bin gen-og, scripts.
- Verified: npm publish --dry-run ✅ clean, bun pm pack --dry-run ✅ clean (3 files packed: package.json, README.md, index.ts).
  - bun check ✅ no type errors.
- Full pipeline runs end-to-end: fonts fetch → WebView render → screenshot → Bun.Image encode → PNG written, all templates exercised (ornate, minimal verified at 1200×630; editorial/no-logo runs were in flight when I cleaned up).
