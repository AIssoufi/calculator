import { setTimeout as wait } from 'node:timers/promises';

import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SMALLEST_LANDSCAPE_VIEWPORT,
  SOURCE_CODE_URL
} from './constants';
import {
  createSessionAsAdam,
  getBox,
  getDemoGuide,
  openDemoFromInviter,
  openSettingsPanel,
  overlap,
  routeSession,
  type Box,
  type Point
} from './utils';

// The second press of a double press on a button that closes a screen never reaches what this
// screen covered (decision of #442): the calculation keeps its digits, and no link opens.

/** Delay between the two presses, those of a quick double press, in milliseconds. */
const DOUBLE_PRESS_MS = 170;

/** A short phone, on which « Quitter » covers the link to the repository. */
const SHORT_PHONE_VIEWPORT = { width: 360, height: 640 };

/** The keys of a calculation left unfinished, and what the screen shows of it. */
const UNFINISHED_KEYS = '12+5';
const UNFINISHED_SCREEN = /^\s*12\s*\+\s*5\s*$/;

/** Gives the screen of the calculator, its expression and its result. */
const getScreen = (page: Page): Locator =>
  page.getByRole('region', { name: CALCULATOR_NAME }).locator('.e-screen');

/** Gives a key of the calculator from its name. */
const getKey = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true });

/** Gives the link to the repository, at the foot of the page. */
const getSourceLink = (page: Page): Locator =>
  page.getByRole('link', { name: 'Code source sur GitHub' });

/** Opens the calculator, and leaves a calculation unfinished. */
const startUnfinishedCalculation = async (page: Page) => {
  await page.goto('/');
  await page.keyboard.type(UNFINISHED_KEYS);
  await expect(getScreen(page)).toHaveText(UNFINISHED_SCREEN);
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
  /** Box of the button that closes the screen. */
  closing: Box;
  /** Box of what this screen covers. */
  covered: Box;
}

/** Gives the middle of the area that a button shares with what its screen covers. */
const getSharedPoint = ({ closing, covered }: GetSharedPointParams): Point => {
  const left = Math.max(closing.x, covered.x);
  const right = Math.min(closing.x + closing.width, covered.x + covered.width);
  const top = Math.max(closing.y, covered.y);
  const bottom = Math.min(closing.y + closing.height, covered.y + covered.height);

  expect(overlap({ first: closing, second: covered }), 'the button covers the element').toBe(true);

  return { x: (left + right) / 2, y: (top + bottom) / 2 };
};

/**
 * Presses twice in a row. The second press starts at a set delay after the start of the first, not
 * after its end, so that a slow page never makes the double press a slow one.
 */
const pressTwice = (press: () => Promise<void>) =>
  Promise.all([press(), wait(DOUBLE_PRESS_MS).then(press)]);

/** Each button that closes a screen, over a key or a link of the calculator that it covers. */
const CLOSINGS = [
  {
    name: '« Calculer seul » of the unavailable sessions, over a digit',
    viewport: NARROW_VIEWPORTS[0],
    hasTouch: true,
    getCovered: (page: Page) => getKey(page, '6'),
    open: openUnavailableSessions
  },
  {
    name: '« Fermer » of the Settings, over an operator',
    viewport: SMALLEST_LANDSCAPE_VIEWPORT,
    hasTouch: false,
    getCovered: (page: Page) => getKey(page, 'Multiplier'),
    open: openSettings
  },
  {
    name: '« Quitter » of the demonstration, over a digit',
    viewport: NARROW_VIEWPORTS[0],
    hasTouch: false,
    getCovered: (page: Page) => getKey(page, '0'),
    open: openDemo
  },
  {
    name: '« Quitter » of the demonstration, over the link to the repository',
    viewport: SHORT_PHONE_VIEWPORT,
    hasTouch: true,
    getCovered: getSourceLink,
    open: openDemo
  }
];

for (const { name, viewport, hasTouch, getCovered, open } of CLOSINGS) {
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

      await pressTwice(() => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)));

      await expect(closeButton).toBeHidden();
      await expect(getScreen(page)).toHaveText(UNFINISHED_SCREEN);

      // Enter still means `=`: the ignored press left no focus on the key. The page of the link,
      // which would open meanwhile, shows by then.
      await page.keyboard.press('Enter');

      await expect(page.locator(RESULT_SELECTOR)).toHaveText('17');
      expect(context.pages(), 'the pages of the browser').toEqual([page]);
    });
  });
}

test.describe('in a small window on its side', () => {
  test.use({ viewport: SMALLEST_LANDSCAPE_VIEWPORT });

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
