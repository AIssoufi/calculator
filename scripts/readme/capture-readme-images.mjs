// Captures the images of the README from a served build of the app, so that they show the real app
// and can be taken again the same way whenever its look changes: the history, the Share dialog,
// the sign-in, three phones, a GIF of the particles, and a session shared by three browsers over
// the real Durable Object, with its dropped connection; then it frames them and composes the
// banner. Serve the build first (`pnpm build && pnpm preview`), or give the address of a
// deployment. The figures, the architecture, the design system, the evolution and the workflow are
// drawn from the pages of `docs/design/refonte-neon/readme/sources/` instead.
// Usage: node scripts/readme/capture-readme-images.mjs [site URL]
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { drawFramedPicture } from './browser-frame.mjs';
import {
  CAPTURE_LOCALE,
  CAPTURE_TIME,
  CAPTURE_TIMEZONE,
  CROP_MARGIN_PX,
  CURSOR_SPOT,
  DEFAULT_SITE_URL,
  DESKTOP_VIEWPORT,
  DIVIDE_KEY_ID,
  EFFECTS_ENGINE_CHUNK_PATTERN,
  EFFECTS_SETTLE_MS,
  ENGINE_START_MS,
  FILES,
  FRAME,
  GIF_FRAME_MS,
  GIF_KEY_MS,
  GIF_LEAD_MS,
  GIF_PALETTE_SAMPLE_STEP,
  GIF_PALETTE_SIZE,
  GIF_TAIL_MS,
  GUEST_KEYS,
  GUEST_NEXT_KEYS,
  HISTORY_ENTRIES,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_VERSION,
  HOST_KEYS,
  KEY_PAUSE_MS,
  MS_PER_SECOND,
  NAMES,
  PEER_KEY_SHOW_MS,
  PHONE_SCALE,
  PHONE_VIEWPORT,
  README_IMAGES_FOLDER,
  SESSION_PEOPLE,
  SESSION_SETTLE_MS,
  VAT_KEYS,
  VAT_NOTE
} from './constants.mjs';
import { encodeGif, pickFramesAtRate } from './gif.mjs';
import {
  BANNER_SIZE,
  buildBannerPage,
  buildDots,
  buildFontFaces,
  buildPhonesPage
} from './templates.mjs';
import { expandBox, scatterDots, toDataUrl, unionBoxes } from './utils.mjs';

/** The fonts of the app that the banner uses, from `public/fonts/`. */
const BANNER_FONTS = [
  {
    family: 'Chakra Petch',
    weight: '600',
    file: 'public/fonts/chakra-petch/chakra-petch-600.woff2'
  },
  { family: 'Sora', weight: '400 600', file: 'public/fonts/sora/sora-400-600.woff2' }
];

/** The tokens of the app, whose colors and radii the composed pages read. */
const TOKENS_FILE = 'src/styles/tokens.css';

/** The sign of the logo of the designer, with its halo, which the title of the banner shows. */
const LOGO_SIGN_FILE = 'docs/design/refonte-neon/logo/calculatrice-signe.svg';

/** How many dots of dust the banner scatters, and the seed that keeps them in place. */
const BANNER_DUST = Object.freeze({ count: 120, seed: 2018 });

/** Colors of the dust of the banner, those of the ambient particles of the app. */
const DUST_COLORS = Object.freeze([
  'var(--ink)',
  'var(--neon-cyan)',
  'var(--neon-magenta)',
  'var(--neon-amber)'
]);

const siteUrl = process.argv[2] ?? DEFAULT_SITE_URL;

/** Opens a browser context in French, at a size, its service workers blocked. */
const openContext = ({ browser, viewport, scale = 1, isPhone = false }) =>
  browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    isMobile: isPhone,
    hasTouch: isPhone,
    locale: CAPTURE_LOCALE,
    timezoneId: CAPTURE_TIMEZONE,
    serviceWorkers: 'block'
  });

/** Opens a page of the site at a path, its clock at the time of the captures. */
const openPage = async ({ context, pathname = '/', history = null }) => {
  const page = await context.newPage();

  if (history) {
    // Runs in the page, whose `globalThis` is its window.
    await page.addInitScript(({ key, value }) => globalThis.localStorage.setItem(key, value), {
      key: HISTORY_STORAGE_KEY,
      value: JSON.stringify({ version: HISTORY_STORAGE_VERSION, entries: history })
    });
  }

  await page.clock.setFixedTime(new Date(CAPTURE_TIME));
  await page.goto(new URL(pathname, siteUrl).href);
  await page.getByRole('region', { name: NAMES.calculator }).waitFor();
  // An expression of the page, which runs in the browser, where this Node.js script has no
  // `document`.
  await page.evaluate('document.fonts.ready');

  return page;
};

/** Types keys one by one, as a person does, so that each plays its effect. */
const typeKeys = async ({ page, keys }) => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(KEY_PAUSE_MS);
  }
};

/** The clip of a screenshot around parts of the page, with a margin. */
const clipAround = async ({ page, locators }) => {
  const boxes = await Promise.all(locators.map(locator => locator.boundingBox()));

  return expandBox({
    box: unionBoxes(boxes.filter(Boolean)),
    margin: CROP_MARGIN_PX,
    bounds: page.viewportSize()
  });
};

/** Frames a capture, or a part of it, in the workbench, and returns the framed PNG or its pixels. */
const frame = async ({ workbench, png, crop = null, format }) =>
  workbench.evaluate(drawFramedPicture, {
    url: toDataUrl({ bytes: png, type: 'image/png' }),
    crop,
    frame: FRAME,
    format
  });

/** Writes an image of the README, and says its size. */
const writeImage = async ({ name, bytes }) => {
  const file = path.join(README_IMAGES_FOLDER, name);

  await writeFile(file, bytes);
  console.log(`${file}: ${(await stat(file)).size} bytes`);
};

/** Frames the parts of a page and writes them as an image of the Features table. */
const writeFramedCapture = async ({ workbench, page, locators, name }) => {
  const png = await page.screenshot({ clip: await clipAround({ page, locators }) });
  const { data } = await frame({ workbench, png, format: 'png' });

  await writeImage({ name, bytes: Buffer.from(data, 'base64') });
};

/** The calculator of a page. */
const getCalculator = page => page.getByRole('region', { name: NAMES.calculator });

/** Opens the actions of the VAT calculation of the Share mockup, in a history panel or sheet. */
const openVatRow = history =>
  history
    .getByRole('listitem')
    .filter({ hasText: VAT_NOTE })
    .getByRole('button', { expanded: false })
    .first()
    .click();

/**
 * Waits for the particle engine of the context, which the app loads on demand once the page shows.
 * The fixed clock of the page hides its resource timings, so the wait listens to the network of the
 * context: call it before the page opens, and await it once the page is open.
 */
const waitForEffectsEngine = context =>
  context.waitForEvent('response', response =>
    EFFECTS_ENGINE_CHUNK_PATTERN.test(new URL(response.url()).pathname)
  );

/** The history, the Share dialog and the sign-in, on a laptop with three calculations. */
const captureDesktopScreens = async ({ browser, workbench }) => {
  const context = await openContext({ browser, viewport: DESKTOP_VIEWPORT });
  const engineLoaded = waitForEffectsEngine(context);
  const page = await openPage({ context, history: HISTORY_ENTRIES });
  const panel = page.getByRole('complementary', { name: NAMES.historyPanel });

  // The history and the ambient dust come with chunks of their own, which a deployment far away
  // serves after the calculator shows.
  await panel.getByRole('listitem').filter({ hasText: VAT_NOTE }).waitFor();
  await engineLoaded;
  await page.waitForTimeout(ENGINE_START_MS);
  await page.mouse.move(0, 0);
  await writeFramedCapture({
    workbench,
    page,
    locators: [getCalculator(page), panel],
    name: FILES.history
  });

  await openVatRow(panel);
  await panel.getByRole('button', { name: NAMES.shareRow }).click();

  const shareDialog = page.getByRole('dialog', { name: NAMES.shareDialog });

  await shareDialog.waitFor();
  await page.waitForTimeout(EFFECTS_SETTLE_MS);
  await writeFramedCapture({ workbench, page, locators: [shareDialog], name: FILES.share });
  await page.keyboard.press('Escape');

  await page
    .getByRole('navigation', { name: NAMES.tools })
    .getByRole('button', { name: NAMES.signIn })
    .click();

  const signInDialog = page.getByRole('dialog', { name: NAMES.signIn });

  await signInDialog.waitFor();
  await page.waitForTimeout(EFFECTS_SETTLE_MS);
  await writeFramedCapture({ workbench, page, locators: [signInDialog], name: FILES.account });
  await context.close();
};

/** The two solo phones of the composition: a calculation that bursts, and the history sheet. */
const capturePhoneScreens = async ({ browser }) => {
  const context = await openContext({
    browser,
    viewport: PHONE_VIEWPORT,
    scale: PHONE_SCALE,
    isPhone: true
  });
  const calculatorPage = await openPage({ context });

  await typeKeys({ page: calculatorPage, keys: VAT_KEYS });

  const calculation = await calculatorPage.screenshot();

  await calculatorPage.close();

  const historyPage = await openPage({ context, history: HISTORY_ENTRIES });

  await historyPage.getByRole('button', { name: NAMES.historyButton }).click();

  const sheet = historyPage.getByRole('dialog', { name: NAMES.historyPanel });

  await sheet.waitFor();
  await openVatRow(sheet);
  await historyPage.waitForTimeout(EFFECTS_SETTLE_MS);

  const history = await historyPage.screenshot();

  await context.close();

  return { calculation, history };
};

/** Enters the session of an invitation link under a first name. */
const joinSession = async ({ page, url, name }) => {
  await page.goto(url);
  await page.getByRole('textbox', { name: NAMES.guestName }).fill(name);
  await page.getByRole('button', { name: NAMES.join }).click();
  await getCalculator(page).waitFor();
};

/**
 * Ends the session of the captures for everyone once the host is back online, so that a capture
 * of a deployment leaves no session behind it.
 */
const endSession = async ({ context, host, banner }) => {
  await context.setOffline(false);
  // The page tries the connection again by itself within a few seconds, as its banner counts.
  await banner.waitFor({ state: 'hidden' });
  await host.getByRole('button', { name: NAMES.inviteAgain, exact: true }).click();

  const invite = host.getByRole('dialog', { name: NAMES.invite });

  await invite.getByRole('button', { name: NAMES.endSession }).click();
  await invite.getByRole('button', { name: NAMES.confirmEnd, exact: true }).click();
  await host.waitForURL(url => new URL(url).pathname === '/');
};

/**
 * A session of three browsers on the real Durable Object: Adam's laptop, where Sarah's cursor
 * rests on ÷, Karim's phone, where Sarah types, and Adam's laptop once its connection drops.
 */
const captureSession = async ({ browser, workbench }) => {
  const hostContext = await openContext({ browser, viewport: DESKTOP_VIEWPORT });
  const guestContext = await openContext({ browser, viewport: DESKTOP_VIEWPORT });
  const phoneContext = await openContext({
    browser,
    viewport: PHONE_VIEWPORT,
    scale: PHONE_SCALE,
    isPhone: true
  });
  const host = await openPage({ context: hostContext });

  await host.getByRole('button', { name: NAMES.invite }).click();

  const invite = host.getByRole('dialog', { name: NAMES.invite });
  const hostName = invite.getByRole('textbox', { name: NAMES.hostName });

  await hostName.fill(SESSION_PEOPLE.host);
  await hostName.press('Enter');
  await host.waitForURL(/\/s\/[\w-]{22}$/);
  await invite.getByRole('button', { name: NAMES.copyLink }).waitFor();

  const url = host.url();
  const guest = await guestContext.newPage();
  const phone = await phoneContext.newPage();

  for (const page of [guest, phone]) {
    await page.clock.setFixedTime(new Date(CAPTURE_TIME));
  }

  await joinSession({ page: guest, url, name: SESSION_PEOPLE.guest });
  await joinSession({ page: phone, url, name: SESSION_PEOPLE.phone });
  // Inviter stays open on the page of the host, which lists the guests as they come in.
  await invite.getByRole('button', { name: NAMES.close }).click();
  await invite.waitFor({ state: 'hidden' });
  await host.waitForTimeout(SESSION_SETTLE_MS);
  await typeKeys({ page: host, keys: HOST_KEYS });
  await host.waitForTimeout(SESSION_SETTLE_MS);
  await typeKeys({ page: guest, keys: GUEST_KEYS });

  const divideKey = guest.locator(`[data-key-id="${DIVIDE_KEY_ID}"]`);
  const divideBox = await divideKey.boundingBox();

  await host.mouse.move(0, 0);
  await guest.mouse.move(
    divideBox.x + divideBox.width * CURSOR_SPOT.x,
    divideBox.y + divideBox.height * CURSOR_SPOT.y,
    { steps: 8 }
  );
  await host.waitForTimeout(EFFECTS_SETTLE_MS);

  const sessionPanel = host.getByRole('complementary', { name: NAMES.sessionPanel });
  const laptop = await host.screenshot();

  await writeFramedCapture({
    workbench,
    page: host,
    locators: [getCalculator(host), sessionPanel],
    name: FILES.liveSession
  });

  await divideKey.click();
  await typeKeys({ page: guest, keys: GUEST_NEXT_KEYS.slice(1) });
  await phone.waitForTimeout(PEER_KEY_SHOW_MS);

  const typing = await phone.screenshot();

  await host.waitForTimeout(EFFECTS_SETTLE_MS);
  await hostContext.setOffline(true);

  const banner = host.getByRole('alert');

  await banner.waitFor();
  await host.waitForTimeout(SESSION_SETTLE_MS);
  await writeFramedCapture({
    workbench,
    page: host,
    locators: [banner, getCalculator(host), sessionPanel],
    name: FILES.offline
  });

  await endSession({ context: hostContext, host, banner });
  await Promise.all([hostContext.close(), guestContext.close(), phoneContext.close()]);

  return { laptop, typing };
};

/**
 * Films a page in real time with the screencast of Chromium while a scene plays: the particles
 * run on the time of the browser, which a fake clock would not keep in step with the keys.
 *
 * @returns The screencast frames, each a PNG of the viewport in base64 and its time in ms.
 */
const filmPage = async ({ context, page, scene }) => {
  const session = await context.newCDPSession(page);
  const shots = [];

  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    shots.push({ data, time: metadata.timestamp * MS_PER_SECOND });
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await session.send('Page.startScreencast', { format: 'png' });
  await scene();
  await session.send('Page.stopScreencast');
  await session.detach();

  return shots;
};

/**
 * The GIF of the particles: `1250 × 12 % =` typed on the calculator of a laptop, filmed in real
 * time. The history already holds calculations, so that its panel is open and the calculator
 * stays in place when the result lands in it.
 */
const captureParticles = async ({ browser, workbench }) => {
  const context = await openContext({ browser, viewport: DESKTOP_VIEWPORT });
  const engineLoaded = waitForEffectsEngine(context);
  const page = await openPage({ context, history: HISTORY_ENTRIES });

  await engineLoaded;
  await page.waitForTimeout(ENGINE_START_MS);
  await page.mouse.move(0, 0);

  const clip = await clipAround({ page, locators: [getCalculator(page)] });
  const shots = await filmPage({
    context,
    page,
    scene: async () => {
      await page.waitForTimeout(GIF_LEAD_MS);

      for (const key of VAT_KEYS) {
        await page.keyboard.press(key);
        await page.waitForTimeout(GIF_KEY_MS);
      }

      await page.waitForTimeout(GIF_TAIL_MS);
    }
  });

  await context.close();

  const frames = [];

  for (const index of pickFramesAtRate({
    times: shots.map(({ time }) => time),
    intervalMs: GIF_FRAME_MS
  })) {
    frames.push(
      await frame({
        workbench,
        png: Buffer.from(shots[index].data, 'base64'),
        crop: clip,
        format: 'rgba'
      })
    );
  }

  const [{ width, height }] = frames;

  await writeImage({
    name: FILES.particles,
    bytes: encodeGif({
      frames: frames.map(({ data }) => new Uint8Array(Buffer.from(data, 'base64'))),
      width,
      height,
      frameMs: GIF_FRAME_MS,
      paletteSize: GIF_PALETTE_SIZE,
      sampleStep: GIF_PALETTE_SAMPLE_STEP
    })
  });
};

/** Shows a composed page in the workbench and writes its frame, at twice its density. */
const writeComposedPage = async ({ workbench, html, name }) => {
  await workbench.setContent(html);
  await workbench.evaluate('document.fonts.ready');
  await writeImage({ name, bytes: await workbench.locator('#c').screenshot() });
};

/** The phones and the banner, composed from the captures with the tokens and fonts of the app. */
const writeCompositions = async ({ workbench, phones, session }) => {
  const tokens = await readFile(TOKENS_FILE, 'utf8');
  const fonts = await Promise.all(
    BANNER_FONTS.map(async ({ family, weight, file }) => ({
      family,
      weight,
      url: toDataUrl({ bytes: await readFile(file), type: 'font/woff2' })
    }))
  );
  const image = png => toDataUrl({ bytes: png, type: 'image/png' });

  await writeComposedPage({
    workbench,
    html: buildPhonesPage({
      tokens,
      images: [phones.calculation, phones.history, session.typing].map(image)
    }),
    name: FILES.mobile
  });
  await writeComposedPage({
    workbench,
    html: buildBannerPage({
      tokens,
      fontFaces: buildFontFaces(fonts),
      logoSignImage: toDataUrl({ bytes: await readFile(LOGO_SIGN_FILE), type: 'image/svg+xml' }),
      laptopImage: image(session.laptop),
      phoneImage: image(session.typing),
      dust: buildDots(scatterDots({ ...BANNER_DUST, ...BANNER_SIZE, colors: DUST_COLORS }))
    }),
    name: FILES.banner
  });
};

const browser = await chromium.launch();

try {
  const workbenchContext = await browser.newContext({ deviceScaleFactor: 2 });
  const workbench = await workbenchContext.newPage();

  await captureDesktopScreens({ browser, workbench });

  const phones = await capturePhoneScreens({ browser });
  const session = await captureSession({ browser, workbench });

  await captureParticles({ browser, workbench });
  await writeCompositions({ workbench, phones, session });
} finally {
  await browser.close();
}

console.log(`from ${siteUrl}`);
