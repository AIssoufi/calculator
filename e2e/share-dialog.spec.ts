import { expect, test } from '@playwright/test';
import {
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  SHARE_CHUNK_PATTERN,
  SHARE_DIALOG_NAME,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  SHARE_CAPTURE_VIEWPORT,
  SMALL_PHONE_VIEWPORT,
  VIEWPORTS
} from './constants';
import { getBox, openRowActions, openShareDialog, readTokenColor, stubSystemShare } from './utils';

// This spec shares a calculation of the history (Share mockup, M6): the dialog opened from the
// row action « Partager le calcul », its link, its copies, its image and the share menu of the
// system. The dialog loads on demand, with the rest of the share code.

/** The calculation as « Copier en texte » writes it, the thousands apart with a narrow space. */
const VAT_TEXT = `1${String.fromCodePoint(0x202f)}250 × 12 % = 150 · TVA facture Dupont`;

/** The address prefix of a PNG written in base64, as the image link of the dialog is. */
const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';

/** The first bytes of every PNG file. */
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Reads the bytes of a file from its `data:` address in base64. */
const readDataUrlBytes = (url: string) =>
  Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), character => character.charCodeAt(0));

/** Places of the width and the height of the image in a PNG, in its IHDR chunk. */
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

/** Height of the card of the dialog, as in the Share mockup. */
const SHARE_CARD_HEIGHT = 200;

/** Narrowest the field of the link gets before « Copier le lien » goes under it (journal J112). */
const LINK_FIELD_MIN_WIDTH = 160;

/** Size of the downloaded image (M6). */
const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/**
 * Rows whose link gives back their result (#182): the keys that compute them, the row as the
 * screen writes it, the code of its link and its result. The exact integer of 16 digits, which its
 * writing alone would read as rounded, carries the mark `!`; the full value of a rounded result
 * travels without a mark, as links did before.
 */
const MARKED_LINKS = [
  {
    keys: '123456789*10000000=+123456=+1=',
    expression: '1 234 567 890 123 456 + 1',
    code: '!1234567890123456+1',
    result: '1 234 567 890 123 457'
  },
  {
    keys: '9539234.09*562942408=+1=',
    expression: '5,3700394091e+15 + 1',
    code: '5370039409100289+1',
    result: '5,3700394091e+15'
  }
];

for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('opens from « Partager le calcul », then closes with Escape back to it', async ({
      page
    }) => {
      const { dialog, shareButton } = await openShareDialog(page);

      await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();
      await expect(dialog.getByRole('img', { name: VAT_TEXT })).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dialog).toBeHidden();
      await expect(shareButton).toBeFocused();
    });
  });
}

test.describe('on the desktop of the captures', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('copies a link that opens the calculation and its note again', async ({
    page,
    context,
    baseURL
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { dialog } = await openShareDialog(page);
    const link = new URL(SHARED_VAT_ADDRESS, baseURL).href;

    await expect(dialog.getByRole('textbox', { name: 'Lien du calcul' })).toHaveValue(link);

    await dialog.getByRole('button', { name: 'Copier le lien' }).click();

    await expect(dialog.locator('.e-toast')).toHaveText('Lien copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);

    await page.goto(link);

    const card = page.getByRole('region', { name: SHARED_CARD_NAME });

    await expect(card).toContainText('1 250 × 12 % = 150');
    await expect(card).toContainText('TVA facture Dupont');
  });

  test('shares 1 ÷ 3 = then × 3 = with a link that gives 1 (Q59)', async ({
    page,
    context,
    baseURL
  }) => {
    await page.goto('/');

    const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');

    await expect(result).toBeVisible();
    await page.keyboard.type('1/3=');
    await expect(result).toHaveText('0,333333333333');
    await page.keyboard.type('*3=');
    await expect(result).toHaveText('1');

    // The panel of the desktop is open from the start, with the newest row first.
    const row = page.locator('.history-row__summary').first();

    await expect(row).toContainText('0,333333333333 × 3');
    await expect(row).toContainText('= 1');
    await row.click();
    await page.getByRole('button', { name: 'Partager le calcul' }).click();

    const dialog = page.getByRole('dialog', { name: SHARE_DIALOG_NAME });
    const linkField = dialog.getByRole('textbox', { name: 'Lien du calcul' });

    await expect(dialog.getByRole('img', { name: '0,333333333333 × 3 = 1' })).toBeVisible();
    await expect(linkField).toHaveValue(new URL('?c=0.3333333333333333x3', baseURL).href);

    const receiver = await context.newPage();

    await receiver.goto(await linkField.inputValue());

    await expect(receiver.getByRole('region', { name: SHARED_CARD_NAME })).toContainText(
      '0,333333333333 × 3 = 1'
    );
    await expect(
      receiver.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
    ).toHaveText('1');
  });

  for (const { keys, expression, code, result } of MARKED_LINKS) {
    test(`shares ${expression} = with ?c=${code}, which gives ${result} (#182)`, async ({
      page,
      context,
      baseURL
    }) => {
      await page.goto('/');

      const status = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');

      await expect(status).toBeVisible();
      await page.keyboard.type(keys);
      await expect(status).toHaveText(result);

      // The panel of the desktop is open from the start, with the newest row first.
      const row = page.locator('.history-row__summary').first();

      await expect(row).toContainText(expression);
      await row.click();
      await page.getByRole('button', { name: 'Partager le calcul' }).click();

      const linkField = page
        .getByRole('dialog', { name: SHARE_DIALOG_NAME })
        .getByRole('textbox', { name: 'Lien du calcul' });

      await expect(linkField).toHaveValue(new URL(`?c=${code}`, baseURL).href);

      const receiver = await context.newPage();

      await receiver.goto(await linkField.inputValue());

      await expect(receiver.getByRole('region', { name: SHARED_CARD_NAME })).toContainText(
        `${expression} = ${result}`
      );
      await expect(
        receiver.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
      ).toHaveText(result);
    });
  }

  test('leaves the note out of the link with « Inclure la note »', async ({ page, baseURL }) => {
    const { dialog } = await openShareDialog(page);

    await dialog.getByRole('switch', { name: 'Inclure la note' }).click();

    await expect(dialog.getByRole('textbox', { name: 'Lien du calcul' })).toHaveValue(
      new URL('?c=1250x12%25', baseURL).href
    );
  });

  test('copies the calculation as text', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { dialog } = await openShareDialog(page);

    await dialog.getByRole('button', { name: 'Copier en texte' }).click();

    await expect(dialog.locator('.e-toast')).toHaveText('Copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(VAT_TEXT);
  });

  test('downloads the image as calcul-150.png, a PNG of 1,200 × 630, without a blob address', async ({
    page
  }) => {
    const policyViolations: string[] = [];

    page.on('console', message => {
      if (message.text().includes('Content Security Policy')) {
        policyViolations.push(message.text());
      }
    });
    const { dialog } = await openShareDialog(page);
    const downloading = page.waitForEvent('download');

    await dialog.getByRole('button', { name: 'Télécharger l’image' }).click();

    const download = await downloading;
    // The image is the address of the link, which the browser saves as it is.
    const image = readDataUrlBytes(download.url());
    const imageView = new DataView(image.buffer);

    expect(download.suggestedFilename()).toBe('calcul-150.png');
    expect(download.url().startsWith(PNG_DATA_URL_PREFIX)).toBe(true);
    expect(await download.failure()).toBeNull();
    expect([...image.subarray(0, PNG_SIGNATURE.length)]).toEqual(PNG_SIGNATURE);
    expect({
      width: imageView.getUint32(PNG_WIDTH_OFFSET),
      height: imageView.getUint32(PNG_HEIGHT_OFFSET)
    }).toEqual(SHARE_IMAGE_SIZE);
    await expect(dialog.locator('.e-toast')).toHaveText('Image enregistrée');
    expect(policyViolations).toEqual([]);
  });

  test('offers no « Partager… » where the browser has no share menu', async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'share');
    });
    const { dialog } = await openShareDialog(page);

    await expect(dialog.getByRole('button', { name: 'Télécharger l’image' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Partager…' })).toHaveCount(0);
  });

  test('opens the share menu of the system with the calculation and its link', async ({
    page,
    baseURL
  }) => {
    await stubSystemShare(page);
    const { dialog } = await openShareDialog(page);

    await dialog.getByRole('button', { name: 'Partager…' }).click();

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { sharedData?: ShareData[] }).sharedData)
      )
      .toEqual([
        { title: 'Calcul partagé', text: VAT_TEXT, url: new URL(SHARED_VAT_ADDRESS, baseURL).href }
      ]);
  });

  test('loads the share code only once a calculation is shared', async ({ page }) => {
    const chunkRequests: string[] = [];

    page.on('request', request => {
      if (SHARE_CHUNK_PATTERN.test(new URL(request.url()).pathname)) {
        chunkRequests.push(request.url());
      }
    });
    const shareButton = await openRowActions(page);

    expect(chunkRequests, 'the share code before sharing').toEqual([]);

    await shareButton.click();

    await expect(page.getByRole('dialog', { name: SHARE_DIALOG_NAME })).toBeVisible();
    expect(chunkRequests.length, 'the share code once sharing').toBeGreaterThan(0);
  });

  test('says « Partage indisponible » with « Recharger » when the dialog fails to load', async ({
    page
  }) => {
    await page.route(SHARE_CHUNK_PATTERN, route => route.abort());
    const shareButton = await openRowActions(page);

    await shareButton.click();

    const toast = page.locator('.e-toast');

    await expect(toast).toHaveText('Partage indisponibleRecharger');
    await expect(toast).toHaveClass(/e-toast--error/);
    await expect(page.getByRole('dialog', { name: SHARE_DIALOG_NAME })).toHaveCount(0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: VIEWPORTS[0] });

  test('opens above the history sheet, with one toast, and closes back to the sheet', async ({
    page,
    context
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { dialog } = await openShareDialog(page);
    const sheet = page.getByRole('dialog', { name: /^Historique/ });

    await dialog.getByRole('button', { name: 'Copier en texte' }).click();

    await expect(dialog.locator('.e-toast')).toHaveText('Copié');
    await expect(page.locator('.e-toast:visible')).toHaveCount(1);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    await expect(dialog).toBeHidden();
    await expect(sheet).toBeVisible();
  });
});

// Lower than its content, the dialog scrolls, and its card keeps the height of the Share mockup.
for (const viewport of [LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the card 200px high and scrolls to the last action', async ({ page }) => {
      const { dialog } = await openShareDialog(page);
      const card = await getBox(dialog.getByRole('img'));
      const dialogBox = await getBox(dialog);
      const download = dialog.getByRole('button', { name: 'Télécharger l’image' });

      expect(card.height, 'the height of the card').toBeCloseTo(SHARE_CARD_HEIGHT, 0);
      expect(dialogBox.y + dialogBox.height, 'the bottom of the dialog').toBeLessThanOrEqual(
        viewport.height
      );

      await download.scrollIntoViewIfNeeded();

      await expect(download).toBeInViewport();
    });
  });
}

// On a phone, the field of the link keeps room for its start: « Copier le lien » goes under it
// where both do not fit on one line (journal J112).
for (const viewport of [...VIEWPORTS, SMALL_PHONE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the field of the link 160px wide at least, « Copier le lien » beside or under it', async ({
      page,
      context
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const { dialog } = await openShareDialog(page);
      const field = await getBox(dialog.getByRole('textbox', { name: 'Lien du calcul' }));
      const copyLink = await getBox(dialog.getByRole('button', { name: 'Copier le lien' }));
      const isUnderField = copyLink.y >= field.y + field.height;
      const isBesideField = copyLink.x >= field.x + field.width;

      expect(field.width, 'the width of the field').toBeGreaterThanOrEqual(LINK_FIELD_MIN_WIDTH);
      expect(isUnderField || isBesideField, '« Copier le lien » apart from the field').toBe(true);
    });
  });
}

test.describe('the switch « Inclure la note »', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('adds a neon-cyan ring to its glow on keyboard focus, while on (Q46)', async ({ page }) => {
    const { dialog } = await openShareDialog(page);
    const noteSwitch = dialog.getByRole('switch', { name: 'Inclure la note' });
    const cyan = await readTokenColor({ page, token: '--neon-cyan' });

    await page.keyboard.press('Tab');

    await expect(noteSwitch).toBeFocused();
    await expect(noteSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(noteSwitch).toHaveCSS('outline-color', cyan);
  });

  test('keeps its thumb visible in forced colors, off as on', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const { dialog } = await openShareDialog(page);
    const noteSwitch = dialog.getByRole('switch', { name: 'Inclure la note' });
    const readColors = () =>
      noteSwitch.evaluate(element => ({
        thumb: getComputedStyle(element, '::after').backgroundColor,
        track: getComputedStyle(element).backgroundColor
      }));

    const on = await readColors();

    await noteSwitch.click();

    await expect(noteSwitch).toHaveAttribute('aria-checked', 'false');
    const off = await readColors();

    expect(on.thumb, 'the thumb of the switch on').not.toBe(on.track);
    expect(off.thumb, 'the thumb of the switch off').not.toBe(off.track);
    expect(off.thumb, 'the thumb off, apart from the thumb on').not.toBe(on.thumb);
  });
});

// « Inclure la note » changes the line under the actions, never the box of the dialog, which would
// move the switch under the pointer (journal J121).
for (const viewport of [...VIEWPORTS, SHARE_CAPTURE_VIEWPORT]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps its box while « Inclure la note » toggles', async ({ page }) => {
      const { dialog } = await openShareDialog(page);
      const noteSwitch = dialog.getByRole('switch', { name: 'Inclure la note' });
      const boxWithNote = await getBox(dialog);

      await noteSwitch.click();

      await expect(noteSwitch).toHaveAttribute('aria-checked', 'false');
      await expect(
        dialog.getByText('Le lien contient le calcul, rien d’autre.', { exact: false })
      ).toBeVisible();
      expect(await getBox(dialog), 'the box without the note').toEqual(boxWithNote);

      await noteSwitch.click();

      await expect(noteSwitch).toHaveAttribute('aria-checked', 'true');
      expect(await getBox(dialog), 'the box with the note again').toEqual(boxWithNote);
    });
  });
}
