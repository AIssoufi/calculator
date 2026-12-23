import { expect, test, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  HIT_MIN,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SESSION_ADDRESS,
  SMALLEST_LANDSCAPE_VIEWPORT,
  VIEWPORTS
} from './constants';
import {
  HOST_NAME_LABEL,
  INVITE_DIALOG_NAME,
  getBox,
  getDemoGuide,
  openDemoFromInviter,
  recordFlagEdges,
  routeSession,
  seedHistory,
  waitForStableLayout
} from './utils';

// The demonstration of a shared session (#414): two invented people calculate together in four
// moments, for a visitor who has nobody to share a session with. It opens from Inviter and from the
// page of the unavailable sessions, calls no server, and gives back the calculation and the history
// as they were. `offline.spec.ts` opens it without a network.

/** The heading of the demonstration, which says that its people are not real. */
const DEMO_TITLE = 'Démonstration · participants fictifs';

/** The sentence of each moment, and the result that the shared screen ends on. */
const MOMENTS = [
  {
    sentence: 'Pythagore et Hypatie, chacun sur son écran, partagent la même calculatrice.',
    result: '0'
  },
  {
    sentence: 'Pythagore tape 48 + 36, puis =. Hypatie voit chaque touche et le résultat, 84.',
    result: '84'
  },
  {
    sentence: 'Hypatie continue : ÷ 4, puis =. L’écran de Pythagore affiche 21 aussi.',
    result: '21'
  },
  {
    sentence: 'Les deux calculs restent dans l’historique de chacun. On peut être jusqu’à quatre.',
    result: '21'
  }
];

/** The keys of a calculation that the visitor leaves unfinished, and what the screen shows of it. */
const UNFINISHED_KEYS = '12+7';
const UNFINISHED_RESULT = '7';

/** A phone in portrait, from which the ticket asks to reach the demonstration. */
const PHONE_VIEWPORT = VIEWPORTS[0];

/**
 * How long a test waits for the result of a moment, in milliseconds: the longest one plays for
 * almost five seconds, the wait that Playwright gives by default.
 */
const MOMENT_TIMEOUT_MS = 15_000;

/** The routes of the Worker: its API, and the sockets of the sessions. */
const WORKER_PATH_PATTERN = /^\/(api|session)\//;

/** The rows of the history of the session, in the picture of the demonstration. */
const HISTORY_ROW_SELECTOR = '.demo-history .e-hist-item';

/** Half a pixel, by which the layout may round a box out of the window. */
const LAYOUT_TOLERANCE = 0.5;

/** The heading of the demonstration. */
const getTitle = (page: Page) => page.getByRole('heading', { level: 1, name: DEMO_TITLE });

/** The button that opens Inviter, on the calculator of the visitor. */
const getInviteButton = (page: Page) => page.getByRole('button', { name: 'Calculer à plusieurs' });

/** The result on the only calculator of the page: that of the visitor, or of the demonstration. */
const getResult = (page: Page) => page.locator(RESULT_SELECTOR);

/** Records the requests and the sockets that a page opens to the Worker, from now on. */
const watchWorkerCalls = (page: Page): string[] => {
  const calls: string[] = [];
  const record = (url: string) => {
    if (WORKER_PATH_PATTERN.test(new URL(url).pathname)) {
      calls.push(url);
    }
  };

  page.on('request', request => record(request.url()));
  page.on('websocket', socket => record(socket.url()));

  return calls;
};

/** What the visitor must find again: their screen, and their history as the browser keeps it. */
const readVisitorState = async (page: Page) => ({
  screen: await page.getByRole('region', { name: CALCULATOR_NAME }).innerText(),
  storage: await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort())),
  address: page.url()
});

/** Opens the calculator with one calculation in the history and another one unfinished. */
const startUnfinishedCalculation = async (page: Page) => {
  await seedHistory(page);
  await page.goto('/');
  await expect(getResult(page)).toHaveText('0');
  await page.keyboard.type(UNFINISHED_KEYS);
  await expect(getResult(page)).toHaveText(UNFINISHED_RESULT);

  return readVisitorState(page);
};

/** Checks that the visitor is back on their calculator, which nothing changed. */
const expectVisitorState = async (
  page: Page,
  state: Awaited<ReturnType<typeof readVisitorState>>
) => {
  await expect(getTitle(page)).toBeHidden();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(getInviteButton(page)).toBeFocused();
  expect(await readVisitorState(page)).toEqual(state);
};

test.describe('on a phone, without a second person nor an account', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('shows two invented people calculate together, and leaves everything as it was', async ({
    page
  }) => {
    const state = await startUnfinishedCalculation(page);
    const workerCalls = watchWorkerCalls(page);

    await openDemoFromInviter(page);
    await expect(getTitle(page)).toBeFocused();

    const guide = getDemoGuide(page);

    for (const [index, { sentence, result }] of MOMENTS.entries()) {
      await expect(guide.getByRole('status')).toHaveText(sentence);
      await expect(guide.getByText(`${index + 1} sur ${MOMENTS.length}`)).toBeVisible();
      await expect(getResult(page)).toHaveText(result, { timeout: MOMENT_TIMEOUT_MS });

      if (index < MOMENTS.length - 1) {
        await guide.getByRole('button', { name: 'Suivant' }).click();
      }
    }

    // Each row starts with the initial of who made the calculation, the newest first.
    await expect(page.locator(HISTORY_ROW_SELECTOR)).toHaveText([
      /^H84 ÷ 4.*21$/,
      /^P48 \+ 36.*84$/
    ]);

    await guide.getByRole('button', { name: 'Revoir' }).click();
    await expect(guide.getByRole('status')).toHaveText(MOMENTS[0].sentence);
    await expect(getResult(page)).toHaveText(MOMENTS[0].result);

    await guide.getByRole('button', { name: 'Quitter la démonstration' }).click();
    await expectVisitorState(page, state);
    expect(workerCalls, 'the calls to the Worker').toEqual([]);
  });

  test('leaves with the Back button of the browser, in the middle of a moment', async ({
    page
  }) => {
    const state = await startUnfinishedCalculation(page);

    await openDemoFromInviter(page);
    await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();
    await page.goBack();

    await expectVisitorState(page, state);
  });

  test('answers a press on its picture with a word, and computes nothing', async ({ page }) => {
    const state = await startUnfinishedCalculation(page);

    await openDemoFromInviter(page);
    await page.getByText('8', { exact: true }).click({ force: true });
    await expect(page.getByText('Vous regardez une démonstration')).toBeVisible();
    await page.keyboard.type('5');
    await expect(getResult(page)).toHaveText(MOMENTS[0].result);

    await getDemoGuide(page).getByRole('button', { name: 'Quitter la démonstration' }).click();
    await expectVisitorState(page, state);
  });
});

test('is reached, followed and left with the keyboard alone', async ({ page }) => {
  const state = await startUnfinishedCalculation(page);

  await getInviteButton(page).focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: INVITE_DIALOG_NAME });
  const link = dialog.getByRole('button', { name: 'Voir une démonstration' });

  await expect(dialog.getByRole('textbox', { name: HOST_NAME_LABEL })).toBeFocused();
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused({ timeout: 100 });
  }, 'Tab reaches « Voir une démonstration »').toPass();
  await page.keyboard.press('Enter');
  await expect(getTitle(page)).toBeFocused();

  const guide = getDemoGuide(page);
  const leaveButton = guide.getByRole('button', { name: 'Quitter la démonstration' });

  await page.keyboard.press('Tab');
  await expect(leaveButton).toBeFocused();
  await page.keyboard.press('Tab');

  for (const { sentence } of MOMENTS.slice(1)) {
    await expect(guide.getByRole('button', { name: 'Suivant' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(guide.getByRole('status')).toHaveText(sentence);
  }

  await expect(guide.getByRole('button', { name: 'Revoir' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(leaveButton).toBeFocused();
  await page.keyboard.press('Enter');

  await expectVisitorState(page, state);
});

test('opens from the page of the sessions that the daily limit closed', async ({ page }) => {
  await routeSession({
    page,
    answer: () => [{ type: 'closed', reason: 'unavailable', retryAt: Date.UTC(2026, 11, 9) }]
  });
  await page.goto(SESSION_ADDRESS);

  const link = page.getByRole('button', { name: 'Voir une démonstration' });

  // The size of the text of the page, 15/22 (decision of #414).
  await expect(link).toHaveCSS('font-size', '15px');
  await expect(link).toHaveCSS('line-height', '22px');

  const workerCalls = watchWorkerCalls(page);

  await link.click();
  await expect(getTitle(page)).toBeFocused();
  await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();
  await expect(getResult(page)).toHaveText(MOMENTS[1].result, { timeout: MOMENT_TIMEOUT_MS });
  await getDemoGuide(page).getByRole('button', { name: 'Quitter la démonstration' }).click();

  await expect(page).toHaveURL('/');
  await expect(getInviteButton(page)).toBeFocused();
  expect(workerCalls, 'the calls to the Worker').toEqual([]);
});

test.describe('in a window of 320px with a mouse', () => {
  test.use({ viewport: NARROW_VIEWPORTS[0] });

  test('keeps the names of the cursors in the window, at rest and on their way', async ({
    page
  }) => {
    await page.goto('/');
    await openDemoFromInviter(page);

    const readFlagEdges = await recordFlagEdges(page);

    for (const { result } of MOMENTS.slice(1)) {
      await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();
      await expect(getResult(page)).toHaveText(result, { timeout: MOMENT_TIMEOUT_MS });
    }

    const { frameCount, sideCount, left, right, pageWidth } = await readFlagEdges();

    expect(frameCount, 'the frames with a name').toBeGreaterThan(0);
    expect(sideCount, 'the sides that the names took').toBe(2);
    expect(left).toBeGreaterThanOrEqual(-LAYOUT_TOLERANCE);
    expect(right).toBeLessThanOrEqual(NARROW_VIEWPORTS[0].width + LAYOUT_TOLERANCE);
    expect(pageWidth, 'the widest that the page got').toBe(NARROW_VIEWPORTS[0].width);
  });
});

for (const viewport of [NARROW_VIEWPORTS[0], SMALLEST_LANDSCAPE_VIEWPORT]) {
  test.describe(`in a window of ${viewport.width}x${viewport.height} with a mouse`, () => {
    test.use({ viewport, reducedMotion: 'reduce' });

    test('keeps the names of the cursors above the card of the guide', async ({ page }) => {
      await page.goto('/');
      await openDemoFromInviter(page);

      for (const { result } of MOMENTS.slice(1)) {
        await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();
        await expect(getResult(page)).toHaveText(result);

        const card = await getBox(getDemoGuide(page));

        for (const flag of await page.locator('.demo .e-cursor__flag').all()) {
          const { y, height } = await getBox(flag);

          expect(y + height, 'the bottom of the name').toBeLessThanOrEqual(card.y);
        }
      }
    });
  });
}

test.describe('with less motion', () => {
  test.use({ viewport: LAPTOP_VIEWPORT, reducedMotion: 'reduce' });

  test('shows the end of each moment at once, without a canvas', async ({ page }) => {
    await page.goto('/');
    await openDemoFromInviter(page);

    for (const { result } of MOMENTS.slice(1)) {
      await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();
      // Read once, without waiting: a moment that played would still show its start.
      expect(await getResult(page).innerText()).toBe(result);
    }

    await expect(page.locator('canvas')).toHaveCount(0);
  });
});

// The pill, the sentence and both buttons stay in sight together at each moment, without scrolling.
for (const viewport of [
  ...VIEWPORTS,
  ...NARROW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT
]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, reducedMotion: 'reduce' });

    test('shows its title, its sentence and its buttons without scrolling', async ({ page }) => {
      await page.goto('/');
      await openDemoFromInviter(page);

      const guide = getDemoGuide(page);
      const leaveButton = guide.getByRole('button', { name: 'Quitter la démonstration' });

      await expect(leaveButton.locator('svg'), 'the exit icon').toBeVisible();

      for (const [index, { sentence }] of MOMENTS.entries()) {
        const isLast = index === MOMENTS.length - 1;
        const nextButton = guide.getByRole('button', { name: isLast ? 'Revoir' : 'Suivant' });

        await expect(guide.getByRole('status')).toHaveText(sentence);
        await waitForStableLayout(page);

        for (const part of [getTitle(page), guide.getByRole('status'), leaveButton, nextButton]) {
          const { x, y, width, height } = await getBox(part);

          expect(x, 'the left of the part').toBeGreaterThanOrEqual(-LAYOUT_TOLERANCE);
          expect(y, 'the top of the part').toBeGreaterThanOrEqual(-LAYOUT_TOLERANCE);
          expect(x + width).toBeLessThanOrEqual(viewport.width + LAYOUT_TOLERANCE);
          expect(y + height).toBeLessThanOrEqual(viewport.height + LAYOUT_TOLERANCE);
        }

        for (const button of [leaveButton, nextButton]) {
          expect((await getBox(button)).height).toBeGreaterThanOrEqual(HIT_MIN);
        }

        if (!isLast) {
          await nextButton.click();
        }
      }

      expect(await page.evaluate(() => scrollY), 'the scroll of the page').toBe(0);
    });
  });
}
