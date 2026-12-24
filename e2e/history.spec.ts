import { expect, test, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  CALCULATOR_NAME,
  CHIP_EDGE_VIEWPORTS,
  DESKTOP_VIEWPORT,
  HISTORY_CHUNK_PATTERN,
  HISTORY_STORAGE_KEY,
  HIT_MIN,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  LAPTOP_WINDOW_VIEWPORTS,
  NARROW_VIEWPORTS,
  SMALL_PHONE_VIEWPORT,
  UNAVAILABLE_TOAST_TEXT,
  VIEWPORTS
} from './constants';
import { getBox, holdsChip, openRowActions, overlap, readTokenColor } from './utils';

/** A version 4 UUID, which `crypto.randomUUID()` makes in the secure context of `localhost`. */
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Rounded results that « Réutiliser » puts back with their full value and their mark, so that the
 * next calculation gives what the keys typed in a row give (#182): the keys that compute the
 * result, the result the screen shows, the keys typed after « Réutiliser », and their result.
 */
const ROUNDED_REUSES = [
  { keys: '1/3=', reused: '0,333333333333', next: '*3', expected: '1' },
  { keys: '1/3=*300000000=', reused: '100 000 000', next: '*1000', expected: '1e+11' }
];

/** The windows where a press on « Historique » leaves Enter to `=` (#456), and how it is pressed. */
const POINTER_PRESSES = [
  { pointer: 'the mouse', viewport: { width: 1440, height: 900 }, hasTouch: false },
  { pointer: 'a finger', viewport: { width: 1180, height: 820 }, hasTouch: true }
];

/** Opens the app and waits until its keys listen to the keyboard (see `smoke.spec.ts`). */
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');
  await expect(result).toBeVisible();

  return result;
};

/** Reads the history the app wrote to the local storage. */
const readStoredHistory = (page: Page) =>
  page.evaluate(key => JSON.parse(window.localStorage.getItem(key) ?? 'null'), HISTORY_STORAGE_KEY);

test('keeps each calculation in the local storage, across visits', async ({ page }) => {
  const result = await openCalculator(page);

  await page.keyboard.type('12+3=');
  await expect(result).toHaveText('15');
  await page.keyboard.type('5=');

  const stored = await readStoredHistory(page);

  expect(stored.version).toBe(1);
  expect(stored.entries).toHaveLength(1);
  expect(stored.entries[0]).toMatchObject({
    expression: [
      { type: 'number', value: '12' },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '3' }
    ],
    result: '15',
    note: '',
    pinned: false,
    deletedAt: null
  });
  expect(stored.entries[0].id).toMatch(UUID_V4_PATTERN);

  await page.reload();
  await openCalculator(page);
  await page.keyboard.type('2*4=');

  const reloaded = await readStoredHistory(page);

  expect(reloaded.entries.map(({ result: value }: { result: string }) => value)).toEqual([
    '8',
    '15'
  ]);
});

test('erases none of the calculations of another tab, even from a tab that missed them', async ({
  context
}) => {
  const staleTab = await context.newPage();
  const otherTab = await context.newPage();

  // The stale tab never hears the writes of the other, as a tab brought back from the cache of the
  // browser by its back button: the listener of the capture phase stops every storage event.
  await staleTab.addInitScript(() => {
    window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
  });

  const staleResult = await openCalculator(staleTab);
  await openCalculator(otherTab);

  await staleTab.keyboard.type('1+1=');
  await expect(staleResult).toHaveText('2');
  await otherTab.keyboard.type('2+2=');
  await staleTab.keyboard.type('3+3=');
  await expect(staleResult).toHaveText('6');

  const stored = await readStoredHistory(staleTab);

  expect(stored.entries.map(({ result: value }: { result: string }) => value)).toEqual([
    '6',
    '4',
    '2'
  ]);
});

test('computes as usual when the storage holds unreadable data', async ({ page }) => {
  await page.addInitScript(key => {
    window.localStorage.setItem(key, '{"version":1,"entries":[{"id":');
  }, HISTORY_STORAGE_KEY);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  const result = await openCalculator(page);
  await page.keyboard.type('7*6=');

  await expect(result).toHaveText('42');
  expect(errors).toEqual([]);
});

test('computes as usual when the browser refuses the storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      }
    });
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  const result = await openCalculator(page);
  await page.keyboard.type('7*6=');

  await expect(result).toHaveText('42');
  expect(errors).toEqual([]);
});

/** The phone of `VIEWPORTS`, where the history is a sheet. */
const PHONE_VIEWPORT = VIEWPORTS[0];

/** How far a drag moves the sheet down, more than a quarter of its height. */
const CLOSING_DRAG_PX = 300;

/** Steps of the drag, so that the sheet follows the pointer as under a finger. */
const DRAG_STEPS = 10;

/** Accessible name of the key `=`. */
const EQUALS_NAME = 'Égal';

/** Token of the background of a row of the history at rest. */
const ROW_BACKGROUND_TOKEN = '--bg-200';

/** Token of the background of a row of the history under the pointer. */
const HOVERED_ROW_BACKGROUND_TOKEN = '--bg-300';

/** Token of the color of the time of a row at rest. */
const TIME_COLOR_TOKEN = '--ink-faint';

/** Token of the color of the time of a row under the pointer or selected. */
const HOVERED_TIME_COLOR_TOKEN = '--ink-muted';

/** A note of 60 characters, the longest the field takes, wider than the screen of a phone. */
const LONGEST_NOTE = 'Factures du plombier pour la salle de bains du premier étage';

/** Longest wait for a toast with an action to go: `dur-undo` (5 s), and a margin. */
const TOAST_WITH_ACTION_TIMEOUT_MS = 8000;

/** The sizes that the acceptance criteria of #140 name: the chip shows at the first only. */
const CHIP_CRITERIA_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 640 }
];

/** Every size of the layout tests, where the chip under the result must leave the keys still. */
const CHIP_VIEWPORTS = [
  ...VIEWPORTS,
  ...LAPTOP_WINDOW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  ...NARROW_VIEWPORTS,
  SMALL_PHONE_VIEWPORT,
  ...CHIP_EDGE_VIEWPORTS,
  ...CHIP_CRITERIA_VIEWPORTS
];

/** Tells whether a phone in portrait is just high enough for the chip, which a pixel less hides. */
const isLowestPhoneHoldingChip = ({ width, height }: { width: number; height: number }) => {
  const hidesAPixelLower = !holdsChip({ width, height: height - 1 });

  return width <= BP_COMPACT && holdsChip({ width, height }) && hidesAPixelLower;
};

/** Parameters of {@link addNote}. */
interface AddNoteParams {
  /** The page of a phone, after `=`, whose screen shows the chip. */
  page: Page;
  /** The note to save. */
  note: string;
}

/** Saves a note from the chip « Ajouter une note » of a phone, then closes the sheet. */
const addNote = async ({ page, note }: AddNoteParams) => {
  const sheet = page.getByRole('dialog', { name: 'Historique' });

  await page.getByRole('button', { name: 'Ajouter une note' }).click();
  await sheet.getByRole('textbox', { name: 'Note du calcul' }).fill(note);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
};

/** Presses of Tab from the search field to « Épingler » of the first row. */
const TAB_STOPS_TO_PIN = 6;

for (const viewport of CHIP_VIEWPORTS) {
  const shown = holdsChip(viewport) ? 'shows' : 'hides';

  test(`${shown} « Ajouter une note » after =, keys still, at ${viewport.width} × ${viewport.height}`, async ({
    page
  }) => {
    await page.setViewportSize(viewport);
    await openCalculator(page);
    const calculator = page.getByRole('region', { name: CALCULATOR_NAME });
    const keys = calculator.locator('.e-keys');
    const chip = calculator.getByRole('button', { name: 'Ajouter une note' });

    await page.keyboard.type('12+3');
    const before = await keys.boundingBox();
    await page.keyboard.press('=');

    await expect(calculator.getByRole('status')).toHaveText('15');
    expect(await keys.boundingBox()).toEqual(before);

    if (!holdsChip(viewport)) {
      await expect(chip).toBeHidden();
      return;
    }

    await expect(chip).toBeVisible();
    const screenBox = await calculator.locator('.e-screen').boundingBox();
    const chipBox = await chip.boundingBox();
    if (!screenBox || !chipBox) throw new Error('the screen and the chip are shown');
    expect(chipBox.y + chipBox.height).toBeLessThanOrEqual(screenBox.y + screenBox.height);
  });
}

// The screen of a phone measures its own room (#415): the saved note leaves the keys as still as
// the chip did, and hides in its turn when the window loses the last pixel it needs.
for (const { width, height } of CHIP_EDGE_VIEWPORTS.filter(isLowestPhoneHoldingChip)) {
  test(`shows the note under the result, keys still, down to ${width} × ${height}`, async ({
    page
  }) => {
    const calculator = page.getByRole('region', { name: CALCULATOR_NAME });
    const keys = calculator.locator('.e-keys');
    const note = calculator.getByText(LONGEST_NOTE);
    const lowerViewport = { width, height: height - 1 };

    await page.setViewportSize(lowerViewport);
    await openCalculator(page);
    const lowerKeys = await getBox(keys);
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await getBox(keys)).y).toBe(lowerKeys.y + 1);
    const keysBox = await getBox(keys);

    await page.keyboard.type('12+3=');
    await addNote({ page, note: LONGEST_NOTE });

    await expect(note).toBeVisible();
    expect(await getBox(keys), 'the keys under the note').toEqual(keysBox);

    await page.setViewportSize(lowerViewport);

    await expect(note).toBeHidden();
    expect(await getBox(keys), 'the keys once the note hides').toEqual(lowerKeys);
  });
}

test.describe('on a desktop', () => {
  test.use({ viewport: LAPTOP_VIEWPORT });

  test('shows each calculation in the panel, which stays closed once closed', async ({ page }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const historyButton = page.getByRole('button', { name: 'Historique' });

    await page.keyboard.type('12+3=');

    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Historique 1');
    await expect(panel.getByRole('listitem')).toContainText('= 15');
    await expect(historyButton).toHaveAttribute('aria-pressed', 'true');

    await historyButton.click();

    await expect(panel).toHaveCount(0);

    await page.reload();
    await openCalculator(page);

    await expect(panel).toHaveCount(0);
    await expect(historyButton).toHaveAttribute('aria-pressed', 'false');

    await historyButton.click();

    await expect(panel.getByRole('listitem')).toContainText('= 15');
  });

  test('keeps the focus on « Historique » pressed with the keyboard', async ({ page }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const historyButton = page.getByRole('button', { name: 'Historique' });

    await historyButton.focus();
    await page.keyboard.press('Enter');

    await expect(panel).toHaveCount(0);
    await expect(historyButton).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(panel).toBeVisible();
    await expect(historyButton).toBeFocused();
  });

  test('lights a row on hover, and opens its actions on a press only', async ({ page }) => {
    await openCalculator(page);
    const row = page.getByRole('complementary', { name: 'Historique' }).getByRole('listitem');
    const copy = row.getByRole('button', { name: 'Copier le résultat' });
    const time = row.locator('.e-hist-item__time');

    await page.keyboard.type('12+3=');

    await expect(copy).toBeHidden();
    await expect(row).toHaveCSS(
      'background-color',
      await readTokenColor({ page, token: ROW_BACKGROUND_TOKEN })
    );
    await expect(time).toHaveCSS('color', await readTokenColor({ page, token: TIME_COLOR_TOKEN }));

    await row.hover();

    await expect(copy).toBeHidden();
    await expect(row).toHaveCSS(
      'background-color',
      await readTokenColor({ page, token: HOVERED_ROW_BACKGROUND_TOKEN })
    );
    // ink-faint would read at 4.2:1 only on bg-300.
    await expect(time).toHaveCSS(
      'color',
      await readTokenColor({ page, token: HOVERED_TIME_COLOR_TOKEN })
    );

    await row.getByRole('button', { expanded: false }).click();

    await expect(copy).toBeVisible();
    await expect(row).toHaveClass(/is-selected/);
  });

  test('says when the history fails to load, keeps the calculator working, and reloads', async ({
    page
  }) => {
    await page.route(HISTORY_CHUNK_PATTERN, route => route.abort());
    const result = await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const historyButton = page.getByRole('button', { name: 'Historique' });
    const toast = page.locator('.e-toast');

    // The toast shows once the import of the chunk has failed. The test does not count the
    // requests of the chunk: the import fails with the preload of the build, or with a request of
    // its own when it starts once the preload has failed (#190).
    await expect(toast).toHaveText(UNAVAILABLE_TOAST_TEXT);
    await expect(toast).toHaveClass(/e-toast--error/);
    await page.keyboard.type('12+3=');

    await expect(result).toHaveText('15');
    await expect(panel.getByRole('heading')).toHaveCount(0);

    // The toast goes after dur-undo; each new opening of the history fails and says so again.
    await expect(toast).toHaveCount(0, { timeout: TOAST_WITH_ACTION_TIMEOUT_MS });
    await historyButton.click();
    await historyButton.click();
    await page.keyboard.type('*2=');

    await expect(result).toHaveText('30');
    await expect(panel.getByRole('heading')).toHaveCount(0);
    await expect(toast).toHaveText(UNAVAILABLE_TOAST_TEXT);

    await page.unroute(HISTORY_CHUNK_PATTERN);
    await Promise.all([
      page.waitForEvent('load'),
      toast.getByRole('button', { name: 'Recharger' }).click()
    ]);

    await expect(panel.getByRole('heading', { name: 'Historique 2' })).toBeVisible();
    await expect(toast).toHaveCount(0);
  });

  test('deletes a calculation, which « Annuler » puts back', async ({ page }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    await panel.getByRole('button', { expanded: false }).click();
    await panel.getByRole('button', { name: 'Supprimer le calcul' }).click();

    await expect(panel.getByText("Aucun calcul pour l'instant")).toBeVisible();
    await expect(page.getByText('Calcul supprimé')).toBeVisible();

    await page.getByRole('button', { name: 'Annuler' }).click();

    await expect(panel.getByRole('listitem')).toContainText('= 15');
    await expect(page.getByText('Calcul supprimé')).toHaveCount(0);
  });

  test('copies the result of a calculation as a spreadsheet reads it back, and says so', async ({
    page,
    context
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });

    // 0 − 1 250,25 × 2, left to right: −2 500,5, which the row shows in French.
    await page.keyboard.type('0-1250.25*2=');
    await panel.getByRole('button', { expanded: false }).click();
    await panel.getByRole('button', { name: 'Copier le résultat' }).click();

    await expect(page.getByText('Copié')).toBeVisible();
    await expect(panel.locator('.e-hist-item__result')).toHaveText('= \u22122\u202F500,5');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('-2500,5');
  });

  test('types nothing in the calculator from the search field', async ({ page }) => {
    const result = await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    await page.keyboard.type('48*3+12=');
    await panel.getByRole('searchbox').click();
    await page.keyboard.type('48');
    await page.keyboard.press('Enter');

    await expect(result).toHaveText('156');
    await expect(panel.getByRole('listitem')).toHaveCount(1);
    await expect(panel.getByRole('listitem')).toContainText('= 156');
  });

  test('pins a row from the keyboard, which moves to « Épinglés » with the focus', async ({
    page
  }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    await page.keyboard.type('4+4=');
    await panel.getByRole('searchbox').click();
    // The row of 4 + 4, then « Réutiliser », « Copier », « Note », « Partager » and « Épingler ».
    for (let stop = 0; stop < TAB_STOPS_TO_PIN; stop += 1) {
      await page.keyboard.press('Tab');
    }

    await expect(panel.getByRole('button', { name: 'Épingler' }).first()).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(panel.getByRole('heading', { level: 3 }).first()).toHaveText('Épinglés');
    await expect(panel.getByRole('button', { name: 'Désépingler' })).toBeFocused();
  });

  test('reuses a result, which the next calculation continues', async ({ page }) => {
    const result = await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const expression = page
      .getByRole('region', { name: CALCULATOR_NAME })
      .locator('.e-screen__expr');

    await page.keyboard.type('12+3=');
    await page.keyboard.type('2*4=');
    await panel
      .getByRole('listitem')
      .filter({ hasText: '= 15' })
      .getByRole('button', { expanded: false })
      .click();
    await panel.getByRole('button', { name: 'Réutiliser le résultat' }).click();

    await expect(result).toHaveText('15');
    await expect(expression).toHaveText('');
    // `=` takes the focus, so that Enter computes rather than pressing « Réutiliser » again.
    await expect(page.getByRole('button', { name: 'Égal' })).toBeFocused();

    await page.keyboard.type('*2');
    await page.keyboard.press('Enter');

    await expect(result).toHaveText('30');
  });

  for (const { keys, reused, next, expected } of ROUNDED_REUSES) {
    test(`reuses ${reused} with its full value, then ${next} gives ${expected} (#182)`, async ({
      page
    }) => {
      const result = await openCalculator(page);
      const panel = page.getByRole('complementary', { name: 'Historique' });
      const expression = page
        .getByRole('region', { name: CALCULATOR_NAME })
        .locator('.e-screen__expr');

      await page.keyboard.type(keys);
      await expect(result).toHaveText(reused);
      // The newest row comes first: the calculation that gave the rounded result.
      await panel.getByRole('listitem').first().getByRole('button', { expanded: false }).click();
      await panel.getByRole('button', { name: 'Réutiliser le résultat' }).click();

      // The screen shows the same result before and after « Réutiliser »: the empty expression
      // and the focus on `=` say that the result is put back.
      await expect(expression).toHaveText('');
      await expect(page.getByRole('button', { name: 'Égal' })).toBeFocused();
      await expect(result).toHaveText(reused);

      await page.keyboard.type(next);
      await page.keyboard.press('Enter');

      await expect(result).toHaveText(expected);
    });
  }

  test('adds a note from the chip under the result, which then shows it', async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const result = await openCalculator(page);
    const calculator = page.getByRole('region', { name: CALCULATOR_NAME });
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    const chip = calculator.getByRole('button', { name: 'Ajouter une note' });
    const chipBox = await chip.boundingBox();
    const screenBox = await calculator.locator('.e-screen').boundingBox();
    await chip.click();

    await expect(panel.getByRole('textbox', { name: 'Note du calcul' })).toBeFocused();

    await page.keyboard.type('TVA facture 1');
    await page.keyboard.press('Enter');

    await expect(page.getByText('Note enregistrée')).toBeVisible();
    await expect(calculator.getByText('TVA facture 1')).toBeVisible();
    // The note takes the place of the chip, at its height, so that nothing moves.
    const noteBox = await calculator.locator('.e-screen__note').boundingBox();
    expect(noteBox?.y).toBe(chipBox?.y);
    expect(noteBox?.height).toBe(chipBox?.height);
    expect(await calculator.locator('.e-screen').boundingBox()).toEqual(screenBox);
    await expect(panel.getByText('TVA facture 1')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Ajouter ou modifier la note' })).toBeFocused();
    await expect(result).toHaveText('15');
    expect((await readStoredHistory(page)).entries[0].note).toBe('TVA facture 1');
  });

  test('opens the closed panel on the field of the note', async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await page.getByRole('button', { name: 'Historique' }).click();
    await page.keyboard.type('12+3=');
    await page.getByRole('button', { name: 'Ajouter une note' }).click();

    await expect(panel.getByRole('textbox', { name: 'Note du calcul' })).toBeFocused();
  });

  test('lets the pointer press a row lower down after a deletion', async ({ page }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const rows = panel.getByRole('listitem');

    await page.keyboard.type('1+1=');
    await page.keyboard.type('2+2=');
    await page.keyboard.type('3+3=');
    await rows.first().getByRole('button', { expanded: false }).click();
    await panel.getByRole('button', { name: 'Supprimer le calcul' }).click();
    await rows.last().getByRole('button', { expanded: false }).click();

    await expect(rows).toHaveCount(2);
    await expect(rows.last().getByRole('button', { expanded: true })).toContainText('= 2');
  });

  test('lets the pointer press a row lower down after a deletion from the keyboard', async ({
    page
  }) => {
    await openCalculator(page);
    const panel = page.getByRole('complementary', { name: 'Historique' });
    const rows = panel.getByRole('listitem');

    await page.keyboard.type('1+1=');
    await page.keyboard.type('2+2=');
    await page.keyboard.type('3+3=');
    await rows.first().getByRole('button', { expanded: false }).click();
    await panel.getByRole('button', { name: 'Supprimer le calcul' }).press('Enter');

    await expect(rows.first().getByRole('button', { name: 'Copier le résultat' })).toBeVisible();

    await rows.last().getByRole('button', { expanded: false }).click();

    await expect(rows.last().getByRole('button', { expanded: true })).toContainText('= 2');
  });

  for (const viewport of LAPTOP_WINDOW_VIEWPORTS) {
    test(`shows the toast clear of the keys at ${viewport.width} × ${viewport.height}`, async ({
      page
    }) => {
      await page.setViewportSize(viewport);
      await openCalculator(page);
      const panel = page.getByRole('complementary', { name: 'Historique' });

      await page.keyboard.type('12+3=');
      await panel.getByRole('button', { expanded: false }).click();
      await panel.getByRole('button', { name: 'Supprimer le calcul' }).click();

      const toast = await page.locator('.e-toast').boundingBox();
      const calculator = await page.getByRole('region', { name: CALCULATOR_NAME }).boundingBox();
      if (!toast || !calculator) throw new Error('the toast and the calculator are shown');

      expect(overlap({ first: toast, second: calculator })).toBe(false);
      await expect(page.getByRole('button', { name: EQUALS_NAME })).toBeVisible();
    });
  }
});

for (const { pointer, viewport, hasTouch } of POINTER_PRESSES) {
  test.describe(`« Historique » pressed with ${pointer}, at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport, hasTouch });

    test('closes and opens the panel, and leaves Enter to = (#456)', async ({ page }) => {
      const result = await openCalculator(page);
      const panel = page.getByRole('complementary', { name: 'Historique' });
      const historyButton = page.getByRole('button', { name: 'Historique' });
      const press = () => (hasTouch ? historyButton.tap() : historyButton.click());

      await expect(panel).toBeVisible();

      await press();
      await expect(panel).toHaveCount(0);
      await page.keyboard.type('6*7');
      await page.keyboard.press('Enter');

      await expect(result).toHaveText('42');
      await expect(panel).toHaveCount(0);

      await press();
      await expect(panel).toBeVisible();
      await page.keyboard.type('7+1');
      await page.keyboard.press('Enter');

      await expect(result).toHaveText('8');
      await expect(panel).toBeVisible();
    });
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('opens the history in a sheet, which Escape closes, giving the focus back', async ({
    page
  }) => {
    const result = await openCalculator(page);
    const historyButton = page.getByRole('button', { name: 'Historique' });
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.keyboard.type('12+3=');

    await expect(page.getByRole('complementary')).toHaveCount(0);

    await historyButton.click();

    await expect(sheet.getByRole('listitem')).toContainText('= 15');
    await expect(sheet.getByRole('button', { name: 'Fermer' })).toBeFocused();

    await page.keyboard.press('7');

    await expect(result).toHaveText('15');

    await page.keyboard.press('Escape');

    await expect(sheet).toHaveCount(0);
    await expect(historyButton).toBeFocused();
  });

  test('says when the sheet fails to load, and keeps the calculator working', async ({ page }) => {
    await page.route(HISTORY_CHUNK_PATTERN, route => route.abort());
    const result = await openCalculator(page);
    const toast = page.locator('.e-toast');

    await page.keyboard.type('12+3=');
    await page.getByRole('button', { name: 'Historique' }).click();

    await expect(toast).toHaveText(UNAVAILABLE_TOAST_TEXT);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.keyboard.type('*2=');

    await expect(result).toHaveText('30');
  });

  test('hides the toast of the sheet with it, clear of the keys', async ({ page }) => {
    await openCalculator(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    await page.getByRole('button', { name: 'Historique' }).click();
    await sheet.getByRole('button', { expanded: false }).click();
    await sheet.getByRole('button', { name: 'Supprimer le calcul' }).click();

    await expect(sheet.getByText('Calcul supprimé')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(sheet).toHaveCount(0);
    await expect(page.getByText('Calcul supprimé')).toHaveCount(0);
  });

  test('closes the sheet once a result is reused, so that the screen shows it', async ({
    page
  }) => {
    const result = await openCalculator(page);
    const historyButton = page.getByRole('button', { name: 'Historique' });
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.keyboard.type('12+3=');
    await page.keyboard.type('2*4=');
    await historyButton.click();
    await sheet
      .getByRole('listitem')
      .filter({ hasText: '= 15' })
      .getByRole('button', { expanded: false })
      .click();
    await sheet.getByRole('button', { name: 'Réutiliser le résultat' }).click();

    await expect(sheet).toHaveCount(0);
    await expect(result).toHaveText('15');
    // `=` takes the focus, rather than « Historique », which Enter would open again.
    await expect(page.getByRole('button', { name: 'Égal' })).toBeFocused();

    await page.keyboard.type('*2');
    await page.keyboard.press('Enter');

    await expect(sheet).toHaveCount(0);
    await expect(result).toHaveText('30');
  });

  test('opens the sheet on the field of the note, which Escape closes alone', async ({ page }) => {
    await openCalculator(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });
    const field = sheet.getByRole('textbox', { name: 'Note du calcul' });
    const chip = page.getByRole('button', { name: 'Ajouter une note' });

    await page.keyboard.type('12+3=');
    await chip.focus();
    await page.keyboard.press('Enter');

    await expect(field).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(field).toHaveCount(0);
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Ajouter ou modifier la note' })).toBeFocused();

    // The chip still shows, without a note: it takes the focus back.
    await page.keyboard.press('Escape');

    await expect(sheet).toHaveCount(0);
    await expect(chip).toBeFocused();
  });

  test('cuts a long note under the result with « … », inside the screen', async ({ page }) => {
    await openCalculator(page);
    const calculator = page.getByRole('region', { name: CALCULATOR_NAME });
    const note = calculator.locator('.e-screen__note');

    await page.keyboard.type('12+3=');
    await addNote({ page, note: LONGEST_NOTE });

    await expect(note).toHaveText(LONGEST_NOTE);
    const screenBox = await calculator.locator('.e-screen').boundingBox();
    const noteBox = await note.boundingBox();
    if (!screenBox || !noteBox) throw new Error('the screen and the note are shown');
    expect(noteBox.x).toBeGreaterThanOrEqual(screenBox.x);
    expect(noteBox.x + noteBox.width).toBeLessThanOrEqual(screenBox.x + screenBox.width);
    // The note is wider than its box, which shows « … » at its end.
    expect(await note.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  });

  test('closes the sheet with « Fermer » or a drag downwards', async ({ page }) => {
    await openCalculator(page);
    const historyButton = page.getByRole('button', { name: 'Historique' });
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await historyButton.click();
    await sheet.getByRole('button', { name: 'Fermer' }).click();

    await expect(sheet).toHaveCount(0);
    await expect(historyButton).toBeFocused();

    await historyButton.click();
    // The handle is measured once the sheet has risen, so that the press falls on it.
    await sheet.evaluate(element =>
      Promise.all(element.getAnimations().map(animation => animation.finished))
    );
    const handle = await sheet.locator('.e-sheet__handle').boundingBox();
    if (!handle) throw new Error('the handle is shown');
    const x = handle.x + handle.width / 2;
    const y = handle.y + handle.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + CLOSING_DRAG_PX, { steps: DRAG_STEPS });
    await page.mouse.up();

    await expect(sheet).toHaveCount(0);
  });
});

// The six actions of a row, « Partager » included, keep hit-min at every size: in one line where
// they fit, « Supprimer » apart on the right, and « Supprimer » on the next line, on the right, on
// a phone narrower than the six.
for (const viewport of [
  ...VIEWPORTS,
  ...NARROW_VIEWPORTS,
  SMALL_PHONE_VIEWPORT,
  LANDSCAPE_VIEWPORT,
  ...LAPTOP_WINDOW_VIEWPORTS
]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps every action of a row hit-min wide, « Supprimer » apart on the right', async ({
      page
    }) => {
      await openRowActions(page);

      const actions = page.locator('.e-hist-item__actions').first();
      const buttons = await Promise.all(
        (await actions.getByRole('button').all()).map(button => getBox(button))
      );
      const actionsBox = await getBox(actions);
      const pin = buttons[buttons.length - 2];
      const remove = buttons[buttons.length - 1];

      expect(buttons, 'the six actions').toHaveLength(6);

      for (const [index, box] of buttons.entries()) {
        expect(box.width, `the width of action ${index + 1}`).toBeGreaterThanOrEqual(HIT_MIN);
        expect(box.height, `the height of action ${index + 1}`).toBeGreaterThanOrEqual(HIT_MIN);
      }

      expect(remove.x + remove.width, 'the right of « Supprimer »').toBeCloseTo(
        actionsBox.x + actionsBox.width,
        0
      );
      const isOnNextLine = remove.y > pin.y;
      const isRightOfPin = remove.x > pin.x + pin.width;

      expect(isOnNextLine || isRightOfPin, '« Supprimer » after « Épingler »').toBe(true);
    });
  });
}
