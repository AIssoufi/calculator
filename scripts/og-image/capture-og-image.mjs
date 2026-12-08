// Captures the image of the link previews, public/og-image.png, from a served build of the app, so
// that it can be taken again the same way whenever the look of the app changes: Chromium opens the
// page at the size of the image, types the calculation of the Share mockup, waits for its effects
// to fade, and writes the screenshot. Serve the build first (`pnpm build && pnpm preview`), or
// give the address of a deployment, such as https://calculator.issoufi.fr/ to capture the live
// look. `e2e/link-preview.spec.ts` checks the result: its size and its weight.
// Usage: node scripts/og-image/capture-og-image.mjs [site URL]
import { statSync } from 'node:fs';
import { chromium } from '@playwright/test';
import {
  CALCULATOR_NAME,
  CAPTURE_LOCALE,
  CAPTURE_TIME,
  CAPTURE_TIMEZONE,
  DEFAULT_SITE_URL,
  EFFECTS_SETTLE_MS,
  OG_IMAGE_PATH,
  OG_IMAGE_SIZE,
  TYPED_KEYS
} from './constants.mjs';

const siteUrl = process.argv[2] ?? DEFAULT_SITE_URL;
const browser = await chromium.launch();

try {
  const context = await browser.newContext({
    viewport: OG_IMAGE_SIZE,
    deviceScaleFactor: 1,
    locale: CAPTURE_LOCALE,
    timezoneId: CAPTURE_TIMEZONE
  });
  const page = await context.newPage();

  await page.clock.setFixedTime(new Date(CAPTURE_TIME));
  await page.goto(siteUrl);
  await page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status').waitFor();
  await page.keyboard.type(TYPED_KEYS);
  await page.mouse.move(0, 0);
  // An expression of the page, which runs in the browser, where this Node.js script has no
  // `document`.
  await page.evaluate('document.fonts.ready');
  await page.waitForTimeout(EFFECTS_SETTLE_MS);
  await page.screenshot({ path: OG_IMAGE_PATH });
} finally {
  await browser.close();
}

console.log(`${OG_IMAGE_PATH}: ${statSync(OG_IMAGE_PATH).size} bytes, from ${siteUrl}`);
