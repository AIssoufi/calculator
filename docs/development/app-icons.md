# App icons

The icons of the app are drawn from the three SVG sources of the designer in [`docs/design/refonte-neon/icones/`](../design/refonte-neon/icones/), the sign of the logo:

- `icon.svg`, the sign on its rounded tile with the glow of its bars and two sparks, gives `icon-512.png` and `icon-192.png`, with transparent corners;
- `icon-maskable.svg`, the same art scaled to 80 % on a full-bleed square, inside the safe zone of a maskable icon, gives `icon-maskable-512.png` and `apple-touch-icon.png` (180), opaque;
- `favicon.svg`, the tile and the bars alone, since the logo has no glow under 32px and no sparks under 24px, gives `favicon.ico`, one 32 × 32 PNG image in an ICO file, and is served as it is as `favicon.svg`.

The glow is an SVG filter, so a real browser renders them: after a change of a source, render the six files again, in Chromium with Playwright, from the root of the repository:

```bash
node scripts/icons/render-icons.mjs
```

The script compresses each capture again at the best level of zlib, without loss: the same pixels, about a fifth lighter than Chromium writes them. It writes each file into `public/` and next to its source in the design handoff, the same bytes at each run. `pnpm test` checks that both copies are identical, at their sizes and compressed again, and that the four PNG icons, which the service worker downloads at the first visit, weigh `ICONS_BUDGET_BYTES` at most in all, 200,000 bytes ([`scripts/icons/constants.mjs`](../../scripts/icons/constants.mjs), écart #381). [`e2e/icons.spec.ts`](../../e2e/icons.spec.ts) checks the sizes and the corners that the manifest and the pages need. Their names do not change, so `public/manifest.json`, the pages and the service worker take a new render as it is.
