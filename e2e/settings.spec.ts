import { expect, test, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_SHORT,
  BURST_WATCH_MS,
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  EFFECTS_STORAGE_KEY,
  HIT_MIN,
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  SETTINGS_CHUNK_PATTERN,
  SETTINGS_NAME,
  SHORTCUTS_NAME,
  VIEWPORTS
} from './constants';
import { getBox, holdEscape, openSettingsPanel, waitForSettingsPanel, watchCanvas } from './utils';

// This spec opens the Settings panel (Settings mockup): « Effets » and its preview burst, the list
// of the keyboard shortcuts, the buttons of the header and `?`. The panel loads on demand.

/** The canvas of the bursts of the page, under the panel and its scrim. */
const PAGE_FX_CANVAS = '.app > .e-particles--fx';

/** The canvas of the preview burst, inside the panel, above its scrim. */
const PREVIEW_CANVAS = 'dialog .e-particles--fx';

/** The phone of `VIEWPORTS`, where the panel is a sheet. */
const PHONE_VIEWPORT = VIEWPORTS[0];

/** How far a drag moves the sheet down, more than a quarter of its height. */
const CLOSING_DRAG_PX = 300;

/** The body of the panel, which scrolls under its header. */
const BODY_SELECTOR = '.settings__body';

/** Rounding allowed between the edges of the body and of the panel, in CSS pixels. */
const EDGE_TOLERANCE_PX = 1;

/**
 * Room the body leaves beside the segmented control, at least the 12px blur of the brightest
 * shadow of glow-cyan, which the pressed segment wears.
 */
const GLOW_ROOM_PX = 12;

/** Distance from the left edge of the window of a press on the scrim, beside the modal. */
const SCRIM_PRESS_X = 10;

/** Steps of the drag, so that the sheet follows the pointer as under a finger. */
const DRAG_STEPS = 10;

/** Width of the panel as a modal, the frame of the Settings mockup. */
const MODAL_WIDTH = 432;

/** Opens the calculator, and waits until React has rendered the screen and its shortcuts. */
const openCalculator = async (page: Page) => {
  await page.goto('/');
  await expect(page.getByRole('status').first()).toBeVisible();
};

/** Gives the segment of a setting in the panel. */
const getSegment = ({ page, name }: { page: Page; name: string }) =>
  page.getByRole('group', { name: 'Effets' }).getByRole('button', { name });

/** Keeps a value under the key of the effects before the page loads, as an earlier visit did. */
const storeEffectsSetting = async ({ page, value }: { page: Page; value: string }) => {
  await page.addInitScript(
    ({ key, stored }) => {
      window.localStorage.setItem(key, stored);
    },
    { key: EFFECTS_STORAGE_KEY, stored: value }
  );
};

/** Makes the browser tell a platform, such as `MacIntel`, before the page loads. */
const stubPlatform = async ({ page, platform }: { page: Page; platform: string }) => {
  await page.addInitScript(value => {
    Object.defineProperty(Navigator.prototype, 'platform', { get: () => value });
  }, platform);
};

for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('opens from « Réglages », then closes with Escape back to it', async ({ page }) => {
      await openCalculator(page);
      const { dialog, settingsButton } = await openSettingsPanel(page);

      await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();
      await expect(dialog.getByRole('group', { name: 'Effets' })).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dialog).toHaveCount(0);
      await expect(settingsButton).toBeFocused();
    });
  });
}

// « Raccourcis clavier » shows where a keyboard is likely, wider than bp-compact and higher than
// bp-short; « Réglages » shows everywhere, both at least hit-min.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('shows « Réglages », and « Raccourcis clavier » where a keyboard is likely', async ({
      page
    }) => {
      await openCalculator(page);
      const settingsButton = page.getByRole('button', { name: SETTINGS_NAME });
      const shortcutsButton = page.getByRole('button', { name: SHORTCUTS_NAME });
      const hasKeyboard = viewport.width > BP_COMPACT && viewport.height > BP_SHORT;
      const settingsBox = await getBox(settingsButton);

      await expect(shortcutsButton).toBeVisible({ visible: hasKeyboard });
      expect(settingsBox.width).toBeGreaterThanOrEqual(HIT_MIN);
      expect(settingsBox.height).toBeGreaterThanOrEqual(HIT_MIN);
    });

    test('holds the panel and its three segments inside the window', async ({ page }) => {
      await openCalculator(page);
      const { dialog } = await openSettingsPanel(page);
      const dialogBox = await getBox(dialog);
      const segments = dialog.getByRole('group', { name: 'Effets' }).getByRole('button');

      expect(dialogBox.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(viewport.width);
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(viewport.height);

      for (const segment of await segments.all()) {
        const segmentBox = await getBox(segment);

        expect(segmentBox.height).toBeGreaterThanOrEqual(HIT_MIN);
        expect(segmentBox.x + segmentBox.width).toBeLessThanOrEqual(dialogBox.x + dialogBox.width);
      }
    });

    test('scrolls a body as wide as the panel, which never cuts a glow or an outline', async ({
      page
    }) => {
      await openCalculator(page);
      const { dialog } = await openSettingsPanel(page);
      const dialogBox = await getBox(dialog);
      const bodyBox = await getBox(dialog.locator(BODY_SELECTOR));
      const pillBox = await getBox(dialog.getByRole('group', { name: 'Effets' }));

      expect(Math.abs(bodyBox.x - dialogBox.x)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
      expect(Math.abs(bodyBox.width - dialogBox.width)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
      expect(pillBox.x - bodyBox.x).toBeGreaterThanOrEqual(GLOW_ROOM_PX);
    });
  });
}

test.describe('on the desktop of the captures', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('opens as a modal 432px wide, in the middle of the window', async ({ page }) => {
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);
    const box = await getBox(dialog);

    expect(box.width).toBeCloseTo(MODAL_WIDTH, 0);
    expect(box.x + box.width / 2).toBeCloseTo(DESKTOP_VIEWPORT.width / 2, 0);
    expect(box.y + box.height / 2).toBeCloseTo(DESKTOP_VIEWPORT.height / 2, 0);
  });

  test('closes with « Fermer », and with a press beside it', async ({ page }) => {
    await openCalculator(page);
    const { dialog, settingsButton } = await openSettingsPanel(page);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(settingsButton).toBeFocused();

    await openSettingsPanel(page);
    await page.mouse.click(SCRIM_PRESS_X, DESKTOP_VIEWPORT.height / 2);

    await expect(dialog).toHaveCount(0);
  });

  test('opens on the list of the shortcuts from « Raccourcis clavier »', async ({ page }) => {
    await openCalculator(page);
    const shortcutsButton = page.getByRole('button', { name: SHORTCUTS_NAME });

    await expect(shortcutsButton).toHaveAttribute('title', 'Raccourcis  ?');
    await expect(shortcutsButton).toHaveAttribute('aria-keyshortcuts', '?');

    await shortcutsButton.click();

    const dialog = page.getByRole('dialog', { name: SETTINGS_NAME });

    await expect(dialog.getByRole('heading', { name: SHORTCUTS_NAME })).toBeInViewport();
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(shortcutsButton).toBeFocused();
  });

  test('keeps the effects chosen for the next visit', async ({ page }) => {
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);

    await getSegment({ page, name: 'Doux' }).click();

    await expect(getSegment({ page, name: 'Doux' })).toHaveAttribute('aria-pressed', 'true');
    await expect(getSegment({ page, name: 'Plein' })).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(key => localStorage.getItem(key), EFFECTS_STORAGE_KEY)).toBe('soft');

    await page.reload();
    await expect(page.getByRole('status').first()).toBeVisible();
    await openSettingsPanel(page);

    await expect(dialog.getByRole('button', { name: 'Doux' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  test('loads the settings code only once the panel opens', async ({ page }) => {
    const chunkRequests: string[] = [];

    page.on('request', request => {
      if (SETTINGS_CHUNK_PATTERN.test(new URL(request.url()).pathname)) {
        chunkRequests.push(request.url());
      }
    });
    await openCalculator(page);

    expect(chunkRequests, 'the settings code before the panel opens').toEqual([]);

    await openSettingsPanel(page);

    expect(chunkRequests.length, 'the settings code once it opens').toBeGreaterThan(0);
  });

  test('says « Réglages indisponibles » with « Recharger » when the panel fails to load', async ({
    page
  }) => {
    await page.route(SETTINGS_CHUNK_PATTERN, route => route.abort());
    await openCalculator(page);

    await page.getByRole('button', { name: SETTINGS_NAME }).click();

    const toast = page.locator('.e-toast');

    await expect(toast).toHaveText('Réglages indisponiblesRecharger');
    await expect(toast).toHaveClass(/e-toast--error/);
    await expect(page.getByRole('dialog', { name: SETTINGS_NAME })).toHaveCount(0);
  });

  test('reads ⌘ + C for the copy on a Mac', async ({ page }) => {
    await stubPlatform({ page, platform: 'MacIntel' });
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);
    const copyRow = dialog.locator('.shortcut-list__row', { hasText: 'Copier le résultat' });

    await expect(copyRow.getByRole('definition')).toHaveText('Commande+C');
    await expect(copyRow.locator('.e-kbd--icon svg')).toBeVisible();
  });

  test('reads Ctrl + C for the copy elsewhere', async ({ page }) => {
    await stubPlatform({ page, platform: 'Win32' });
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);
    const copyRow = dialog.locator('.shortcut-list__row', { hasText: 'Copier le résultat' });

    await expect(copyRow.getByRole('definition')).toHaveText('Ctrl+C');
  });

  test('rings a segment in forced colors only once it has the focus', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openCalculator(page);
    await openSettingsPanel(page);
    const full = getSegment({ page, name: 'Plein' });
    const soft = getSegment({ page, name: 'Doux' });

    await full.click();

    await expect(soft).toHaveCSS('outline-style', 'none');
    await expect(full).toHaveCSS('forced-color-adjust', 'none');
    await expect(full).toHaveCSS('box-shadow', 'none');

    await soft.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');

    await expect(soft).toBeFocused();
    await expect(soft).toHaveCSS('outline-style', 'solid');
  });
});

test.describe('before any choice', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  for (const { reducedMotion, pressed } of [
    { reducedMotion: 'no-preference', pressed: 'Plein' },
    { reducedMotion: 'reduce', pressed: 'Désactivés' }
  ] as const) {
    test(`presses ${pressed} when the system motion is ${reducedMotion}, a corrupt value too`, async ({
      page
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openCalculator(page);
      await openSettingsPanel(page);

      await expect(getSegment({ page, name: pressed })).toHaveAttribute('aria-pressed', 'true');

      await storeEffectsSetting({ page, value: 'loud' });
      await page.reload();
      await expect(page.getByRole('status').first()).toBeVisible();
      await openSettingsPanel(page);

      await expect(getSegment({ page, name: pressed })).toHaveAttribute('aria-pressed', 'true');
    });
  }
});

test.describe('the preview burst', () => {
  test.use({ viewport: DESKTOP_VIEWPORT, reducedMotion: 'reduce' });

  test('plays on a canvas of the modal panel, at the setting chosen, even with less motion', async ({
    page
  }) => {
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);

    // The browser draws a modal dialog, its canvas included, in the top layer above its scrim.
    await expect(dialog.locator('canvas.e-particles--fx')).toHaveCount(1);
    expect(await dialog.evaluate(element => element.matches(':modal'))).toBe(true);

    await getSegment({ page, name: 'Désactivés' }).click();
    const off = await watchCanvas({ page, selector: PREVIEW_CANVAS, durationMs: BURST_WATCH_MS });

    await getSegment({ page, name: 'Plein' }).click();
    const full = await watchCanvas({ page, selector: PREVIEW_CANVAS, durationMs: BURST_WATCH_MS });

    expect(off.anywhere, 'the preview of Désactivés').toBe(0);
    expect(full.anywhere, 'the preview of Plein').toBeGreaterThan(0);
  });
});

test.describe('with the effects on', () => {
  test.use({ viewport: DESKTOP_VIEWPORT, reducedMotion: 'no-preference' });

  test('stops the bursts of the keys once Désactivés is chosen', async ({ page }) => {
    await openCalculator(page);
    const { dialog } = await openSettingsPanel(page);

    await getSegment({ page, name: 'Désactivés' }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: '7', exact: true }).click();

    const burst = await watchCanvas({ page, selector: PAGE_FX_CANVAS, durationMs: BURST_WATCH_MS });

    expect(burst.anywhere, 'the burst of the digit').toBe(0);
  });
});

test.describe('?', () => {
  test('opens the list of the shortcuts, closes with Escape, and the typing goes on', async ({
    page
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openCalculator(page);
    const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');
    const dialog = page.getByRole('dialog', { name: SETTINGS_NAME });

    await page.keyboard.type('7');
    await page.keyboard.press('?');

    await expect(dialog.getByRole('heading', { name: SHORTCUTS_NAME })).toBeInViewport();
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(dialog).toHaveCount(0);

    await page.keyboard.type('8');

    await expect(result).toHaveText('78');
  });

  test('closes with a held Escape, which leaves the result alone (#458)', async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openCalculator(page);
    const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');

    await page.keyboard.type('2+3*4=');
    await page.keyboard.press('?');
    const dialog = await waitForSettingsPanel(page);

    await holdEscape(page);

    await expect(dialog).toHaveCount(0);
    await expect(result).toHaveText('20');

    await page.keyboard.press('Escape');

    await expect(result).toHaveText('0');
  });

  // Too low for the whole panel, a phone in landscape scrolls its body alone, to the list: the
  // title and « Fermer » stay in sight.
  test('scrolls the body alone to the list in landscape, the header in sight', async ({ page }) => {
    await page.setViewportSize(LANDSCAPE_VIEWPORT);
    await openCalculator(page);
    await page.keyboard.press('?');

    // The sheet rises: its boxes move until it stands in place.
    const dialog = await waitForSettingsPanel(page);
    const heading = dialog.getByRole('heading', { name: SHORTCUTS_NAME });

    await expect(heading).toBeInViewport();
    await expect(dialog.getByRole('heading', { name: SETTINGS_NAME })).toBeInViewport();
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeInViewport();
    expect((await getBox(heading)).y).toBeCloseTo(
      (await getBox(dialog.locator(BODY_SELECTOR))).y,
      0
    );
  });

  test('types ? in the search of the history sheet rather than opening the panel', async ({
    page
  }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await openCalculator(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.getByRole('button', { name: 'Historique' }).click();
    await sheet.getByRole('searchbox').click();
    await page.keyboard.type('?');

    await expect(sheet.getByRole('searchbox')).toHaveValue('?');
    await expect(page.getByRole('dialog', { name: SETTINGS_NAME })).toHaveCount(0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('rises as a sheet, which a drag downwards closes', async ({ page }) => {
    await openCalculator(page);
    const { dialog, settingsButton } = await openSettingsPanel(page);
    const box = await getBox(dialog);

    expect(box.width).toBe(PHONE_VIEWPORT.width);
    expect(box.y + box.height).toBeCloseTo(PHONE_VIEWPORT.height, 0);

    const handle = await getBox(dialog.locator('.e-sheet__handle'));
    const x = handle.x + handle.width / 2;
    const y = handle.y + handle.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + CLOSING_DRAG_PX, { steps: DRAG_STEPS });
    await page.mouse.up();

    await expect(dialog).toHaveCount(0);
    await expect(settingsButton).toBeFocused();
  });
});
