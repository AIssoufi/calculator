import { setTimeout as wait } from 'node:timers/promises';

import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SETTINGS_NAME,
  SMALLEST_LANDSCAPE_VIEWPORT,
  SOURCE_CODE_URL,
  VIEWPORTS
} from './constants';
import {
  createSessionAsAdam,
  getBox,
  getDemoGuide,
  INVITE_DIALOG_NAME,
  openDemoFromInviter,
  openSettingsPanel,
  overlap,
  routeSession,
  type Box,
  type Point
} from './utils';

// The second press of a double press on a button that closes a screen never reaches what this
// screen covered (decisions of #442 and #446): the calculation keeps its digits, no link opens, and
// the focus stays where the closing put it. Nor does the second press of a double press on a button
// that opens a sheet reach this sheet or its backdrop, which would close it (decision of #459).

/** Delay between the two presses, those of a quick double press, in milliseconds. */
const DOUBLE_PRESS_MS = 170;

/** Delay between the two presses of a slow double press, those of #459, in milliseconds. */
const SLOW_DOUBLE_PRESS_MS = 350;

/** Delay after which a press at the same place counts again, with a margin, in milliseconds. */
const NEW_PRESS_MS = 600;

/** A short phone, on which « Quitter » covers the link to the repository. */
const SHORT_PHONE_VIEWPORT = { width: 360, height: 640 };

/** Windows in which the search of the history goes past the Settings, with a mouse or a finger. */
const HISTORY_SEARCH_CASES = [
  { viewport: { width: 1024, height: 768 }, hasTouch: false },
  { viewport: { width: 1024, height: 768 }, hasTouch: true },
  { viewport: { width: 1366, height: 768 }, hasTouch: false },
  { viewport: { width: 1440, height: 900 }, hasTouch: false }
];

/** The keys of a calculation left unfinished, and what the screen shows of it. */
const UNFINISHED_KEYS = '12+5';
const UNFINISHED_SCREEN = /^\s*12\s*\+\s*5\s*$/;

/** The keys of a calculation whose result has an explanation, and its result. */
const EXPLAINED_KEYS = '2+3*4=';
const EXPLAINED_RESULT = '20';

/** A digit typed next, and what the screen then shows. */
const NEXT_DIGIT = '7';
const CONTINUED_SCREEN = /^\s*12\s*\+\s*57\s*$/;

/** Gives the screen of the calculator, its expression and its result. */
const getScreen = (page: Page): Locator =>
  page.getByRole('region', { name: CALCULATOR_NAME }).locator('.e-screen');

/** Gives a key of the calculator from its name. */
const getKey = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true });

/** Gives the link to the repository, at the foot of the page. */
const getSourceLink = (page: Page): Locator => page.getByRole('link', { name: 'Code source' });

/** Gives the body of the page, which holds the focus when nothing else does. */
const getBody = (page: Page): Locator => page.locator('body');

/** Gives the button that opens the Settings, which takes the focus back when they close. */
const getSettingsButton = (page: Page): Locator =>
  page.getByRole('button', { name: SETTINGS_NAME });

/** Gives the button that led to the demonstration, which takes the focus back after it. */
const getInviteButton = (page: Page): Locator =>
  page.getByRole('button', { name: INVITE_DIALOG_NAME });

/** Opens the calculator, and leaves a calculation unfinished. */
const startUnfinishedCalculation = async (page: Page) => {
  await page.goto('/');
  await page.keyboard.type(UNFINISHED_KEYS);
  await expect(getScreen(page)).toHaveText(UNFINISHED_SCREEN);
};

/** Opens the calculator, and waits for the guard of the presses, which loads after the page. */
const openWithGuard = async (page: Page) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
};

/** Opens the demonstration, and gives the button that leaves it. */
const openDemo = async (page: Page) => {
  await openDemoFromInviter(page);

  return getDemoGuide(page).getByRole('button', { name: 'Quitter la démonstration' });
};

/** Opens the Settings, and gives the button that closes them. */
const openSettings = async (page: Page) => {
  const { dialog } = await openSettingsPanel(page);

  return dialog.getByRole('button', { name: 'Fermer' });
};

/** Meets the page of the unavailable sessions, and gives its link to the calculator alone. */
const openUnavailableSessions = async (page: Page) => {
  await routeSession({
    page,
    answer: () => [{ type: 'closed', reason: 'unavailable', retryAt: Date.UTC(2026, 11, 24) }]
  });
  await createSessionAsAdam(page);

  return page.getByRole('link', { name: 'Calculer seul' });
};

/** Parameters of {@link getSharedPoint}. */
interface GetSharedPointParams {
  /** Box of the button, or of the part of the backdrop, that closes the screen. */
  closing: Box;
  /** Box of what this screen covers. */
  covered: Box;
}

/** Gives the middle of the area that what closes a screen shares with what this screen covers. */
const getSharedPoint = ({ closing, covered }: GetSharedPointParams): Point => {
  const left = Math.max(closing.x, covered.x);
  const right = Math.min(closing.x + closing.width, covered.x + covered.width);
  const top = Math.max(closing.y, covered.y);
  const bottom = Math.min(closing.y + closing.height, covered.y + covered.height);

  expect(
    overlap({ first: closing, second: covered }),
    'what closes the screen covers the element'
  ).toBe(true);

  return { x: (left + right) / 2, y: (top + bottom) / 2 };
};

/** Parameters of {@link pressAt}. */
interface PressAtParams extends Point {
  /** The page to press. */
  page: Page;
  /** Whether a finger presses, rather than the mouse. */
  hasTouch: boolean;
}

/** Parameters of {@link pressTwice}. */
interface PressTwiceParams {
  /** Presses once. */
  press: () => Promise<void>;
  /** Delay between the two presses, in milliseconds. @default DOUBLE_PRESS_MS */
  delayMs?: number;
}

/**
 * Presses twice in a row. The second press starts at a set delay after the start of the first, not
 * after its end, so that a slow page never makes the double press a slow one.
 */
const pressTwice = ({ press, delayMs = DOUBLE_PRESS_MS }: PressTwiceParams) =>
  Promise.all([press(), wait(delayMs).then(press)]);

/** Presses a point of the page with a finger or the mouse. */
const pressAt = ({ page, hasTouch, x, y }: PressAtParams) =>
  hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

/**
 * Each button that closes a screen, over a key or a link of the calculator that it covers, and what
 * holds the focus once the screen is closed.
 */
const CLOSINGS = [
  {
    name: '« Calculer seul » of the unavailable sessions, over a digit',
    viewport: NARROW_VIEWPORTS[0],
    hasTouch: true,
    getCovered: (page: Page) => getKey(page, '6'),
    open: openUnavailableSessions,
    getFocused: getBody
  },
  {
    name: '« Fermer » of the Settings, over an operator',
    viewport: SMALLEST_LANDSCAPE_VIEWPORT,
    hasTouch: false,
    getCovered: (page: Page) => getKey(page, 'Multiplier'),
    open: openSettings,
    getFocused: getSettingsButton
  },
  {
    name: '« Quitter » of the demonstration, over a digit',
    viewport: NARROW_VIEWPORTS[0],
    hasTouch: false,
    getCovered: (page: Page) => getKey(page, '0'),
    open: openDemo,
    getFocused: getInviteButton
  },
  {
    name: '« Quitter » of the demonstration, over the link to the repository',
    viewport: SHORT_PHONE_VIEWPORT,
    hasTouch: true,
    getCovered: getSourceLink,
    open: openDemo,
    getFocused: getInviteButton
  }
];

for (const { name, viewport, hasTouch, getCovered, open, getFocused } of CLOSINGS) {
  test.describe(name, () => {
    test.use({ viewport, hasTouch });

    test(`a double press leaves the calculation as it was, at ${viewport.width}x${viewport.height}`, async ({
      page,
      context
    }) => {
      await context.route(SOURCE_CODE_URL, route => route.abort());
      await startUnfinishedCalculation(page);

      const covered = await getBox(getCovered(page));
      const closeButton = await open(page);
      const { x, y } = getSharedPoint({ closing: await getBox(closeButton), covered });

      await pressTwice({ press: () => pressAt({ page, hasTouch, x, y }) });

      await expect(closeButton).toBeHidden();
      await expect(getScreen(page)).toHaveText(UNFINISHED_SCREEN);

      // The ignored press takes no focus, and a digit still goes to the calculation. The page of the
      // link, which would open meanwhile, shows by then.
      await expect(getFocused(page)).toBeFocused();
      await page.keyboard.press(NEXT_DIGIT);

      await expect(getScreen(page)).toHaveText(CONTINUED_SCREEN);
      expect(context.pages(), 'the pages of the browser').toEqual([page]);
    });
  });
}

/** Each button that opens a sheet on a phone, with the name of its sheet. */
const OPENINGS = [
  { button: SETTINGS_NAME, sheet: SETTINGS_NAME },
  { button: 'Historique', sheet: 'Historique' },
  { button: 'Pourquoi ce résultat ?', sheet: 'Pourquoi 20 ?' }
];

/** The phones of #459, one pressed with a finger, the other with the mouse. */
const SHEET_PHONES = [
  { viewport: VIEWPORTS[0], hasTouch: true },
  { viewport: NARROW_VIEWPORTS[0], hasTouch: false }
];

for (const { viewport, hasTouch } of SHEET_PHONES) {
  test.describe(`a button that opens a sheet, at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch });

    for (const { button, sheet } of OPENINGS) {
      test(`a double press on « ${button} » leaves the sheet open, and a later press beside it closes it`, async ({
        page
      }) => {
        await openWithGuard(page);
        await page.keyboard.type(EXPLAINED_KEYS);
        await expect(page.locator(RESULT_SELECTOR)).toHaveText(EXPLAINED_RESULT);

        const opener = await getBox(page.getByRole('button', { name: button, exact: true }));
        const x = opener.x + opener.width / 2;
        const y = opener.y + opener.height / 2;
        const pressOpener = () => pressAt({ page, hasTouch, x, y });
        const dialog = page.getByRole('dialog', { name: sheet });

        await pressTwice({ press: pressOpener, delayMs: SLOW_DOUBLE_PRESS_MS });
        await wait(NEW_PRESS_MS);

        await expect(dialog).toBeVisible();

        // The backdrop of the sheet covers its button.
        await pressOpener();

        await expect(dialog).toBeHidden();
        await expect(page.locator(RESULT_SELECTOR)).toHaveText(EXPLAINED_RESULT);
      });
    }
  });
}

test.describe('the sheet of the history, which loads the first time it opens', () => {
  test.use({ viewport: VIEWPORTS[0], hasTouch: true });

  test('a double press that ends before it shows leaves it open', async ({ page }) => {
    await openWithGuard(page);

    const { x, y, width, height } = await getBox(page.getByRole('button', { name: 'Historique' }));

    await pressTwice({
      press: () => pressAt({ page, hasTouch: true, x: x + width / 2, y: y + height / 2 })
    });
    await wait(NEW_PRESS_MS);

    await expect(page.getByRole('dialog', { name: 'Historique' })).toBeVisible();
  });
});

for (const { viewport, hasTouch } of HISTORY_SEARCH_CASES) {
  const pointer = hasTouch ? 'a finger' : 'the mouse';

  test.describe(`beside the Settings, over the search of the history, with ${pointer}`, () => {
    test.use({ viewport, hasTouch });

    test(`a double press keeps the focus on « Réglages », at ${viewport.width}x${viewport.height}`, async ({
      page
    }) => {
      await startUnfinishedCalculation(page);

      const search = page.getByRole('searchbox');
      const covered = await getBox(search);
      const { dialog, settingsButton } = await openSettingsPanel(page);
      const panel = await getBox(dialog);
      // The backdrop, on the right of the panel: a press there closes the panel, as « Fermer » does.
      const panelRight = panel.x + panel.width;
      const backdrop = { ...panel, x: panelRight, width: viewport.width - panelRight };
      const point = getSharedPoint({ closing: backdrop, covered });

      await pressTwice({ press: () => pressAt({ page, hasTouch, ...point }) });

      await expect(dialog).toBeHidden();
      await expect(settingsButton).toBeFocused();

      await page.keyboard.press(NEXT_DIGIT);

      await expect(getScreen(page)).toHaveText(CONTINUED_SCREEN);
      await expect(search).toHaveValue('');
    });
  });
}

test.describe('in a small window on its side, with a finger', () => {
  test.use({ viewport: SMALLEST_LANDSCAPE_VIEWPORT, hasTouch: true });

  test('an ignored press does not light the key up', async ({ page }) => {
    await startUnfinishedCalculation(page);

    const key = getKey(page, 'Multiplier');
    const covered = await getBox(key);
    const { dialog, settingsButton } = await openSettingsPanel(page);
    const closing = await getBox(dialog.getByRole('button', { name: 'Fermer' }));
    const point = getSharedPoint({ closing, covered });

    await pressTwice({ press: () => pressAt({ page, hasTouch: true, ...point }) });

    await expect(dialog).toBeHidden();
    await expect(settingsButton).toBeFocused();
    expect(await key.evaluate(element => element.matches(':hover')), 'the key is lit').toBe(false);
  });
});

test.describe('in a small window on its side', () => {
  test.use({ viewport: SMALLEST_LANDSCAPE_VIEWPORT });

  test('a key held down by an ignored press does not look pressed', async ({ page }) => {
    await startUnfinishedCalculation(page);

    const key = getKey(page, 'Multiplier');
    const covered = await getBox(key);
    const { dialog, settingsButton } = await openSettingsPanel(page);
    const closing = await getBox(dialog.getByRole('button', { name: 'Fermer' }));
    const { x, y } = getSharedPoint({ closing, covered });

    await Promise.all([
      page.mouse.click(x, y),
      wait(DOUBLE_PRESS_MS).then(() => page.mouse.down())
    ]);

    // The browser holds the key down all the same, and its look has the time to change.
    const isHeld = await key.evaluate(async element => {
      await Promise.all(element.getAnimations().map(({ finished }) => finished));

      return element.matches(':active');
    });
    expect(isHeld, 'the mouse holds the key down').toBe(true);
    await expect(key).toHaveCSS('transform', 'none');

    await page.mouse.up();

    await expect(settingsButton).toBeFocused();
    await expect(getScreen(page)).toHaveText(UNFINISHED_SCREEN);
  });

  test('a key away from the closed panel answers at once', async ({ page }) => {
    await startUnfinishedCalculation(page);

    const key = await getBox(getKey(page, '7'));
    const close = await getBox(await openSettings(page));

    await page.mouse.click(close.x + close.width / 2, close.y + close.height / 2);
    await page.mouse.click(key.x + key.width / 2, key.y + key.height / 2);

    await expect(page.locator(RESULT_SELECTOR)).toHaveText('57');
  });

  test('three quick presses on a key all count', async ({ page }) => {
    await page.goto('/');

    await getKey(page, '1').click({ clickCount: 3 });

    await expect(page.locator(RESULT_SELECTOR)).toHaveText('111');
  });
});
