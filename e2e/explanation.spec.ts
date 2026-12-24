import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_SHORT,
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  KEY_SELECTOR,
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  SMALLEST_LANDSCAPE_VIEWPORT,
  SMALL_PHONE_VIEWPORT,
  VIEWPORTS
} from './constants';
import { getBox, overlap, waitForStableLayout } from './utils';

// The explanation of the order of the operations (#413): a button in the top left corner of the
// screen says that the calculator computes from left to right, then offers to tell why a result is
// not the one that the priority of the operations would give.

// The calculation of the ticket, which the priority of the operations would make 14.
const SURPRISING_KEYS = '2+3*4';
const SURPRISING_RESULT = '20';

// What the button says before a calculation, and after a surprising result.
const REST_NAME = 'Calcul de gauche à droite';
const RESULT_NAME = 'Pourquoi ce résultat ?';

// The titles of the explanation, which name it.
const REST_TITLE = 'De gauche à droite';
const RESULT_TITLE = 'Pourquoi 20 ?';

// What the explanation of the calculation of the ticket says, after its rule.
const VISITOR_CAPTION = 'Votre calcul : 2 + 3 × 4';
const VISITOR_STEPS = ['2 + 3 = 5', '5 × 4 = 20'];
const SCIENTIFIC_ANSWER = 'elle afficherait 14.';

const CLOSE_NAME = 'Fermer';
const COPY_NAME = 'Copier le résultat';
const HISTORY_NAME = 'Historique';
const SIGN_NAME = 'Changer de signe';

// The sign key in the calculations below: no key of the keyboard changes the sign.
const SIGN = '±';

// The least height of what a finger presses, `hit-min`, in pixels.
const HIT_MIN = 44;

// Calculations that the priority of the operations would not change, and what ends in an error.
const PLAIN_KEYS = ['2+3=', '2*3+4=', '2/0='];

// The smallest phone, in portrait and in landscape, where the sheet has the least room, then a phone
// just lower than `bp-tall-phone`, where four steps still stand closer, and the phone of the visual
// tests, where they keep the spacing of the design.
const [SMALLEST_PHONE_VIEWPORT] = NARROW_VIEWPORTS;
const [PHONE_VIEWPORT] = VIEWPORTS;
const SHORT_PHONE_VIEWPORT = { width: 360, height: 640 };
const SHEET_VIEWPORTS = [
  SMALLEST_PHONE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT,
  SHORT_PHONE_VIEWPORT,
  PHONE_VIEWPORT
];

// The phones in portrait where the chip of the result shows its whole text, on a line of its own, and
// those where it shares the line of the expression and shows « Pourquoi ? » alone. The second line of
// the footer (#416) takes 44px from the screen of a phone 390px wide: the text is whole from 731px
// high. The low windows follow the layout, not the way they are turned (#454).
const CHIP_TEXT_VIEWPORTS = [
  { viewport: PHONE_VIEWPORT, isWhole: true },
  { viewport: { width: 390, height: 731 }, isWhole: true },
  { viewport: { width: 390, height: 730 }, isWhole: false },
  { viewport: SMALL_PHONE_VIEWPORT, isWhole: false },
  { viewport: SMALLEST_PHONE_VIEWPORT, isWhole: false },
  { viewport: { width: 320, height: 480 }, isWhole: false },
  { viewport: { width: 480, height: 320 }, isWhole: false },
  { viewport: { width: BP_COMPACT, height: BP_SHORT + 1 }, isWhole: false }
];

// Calculations whose steps take the most room: three or four of them, with the longest numbers.
const LONG_CALCULATIONS = [
  { keys: '2+3*4/7=', title: 'Pourquoi 2,85714285714 ?', stepCount: 3 },
  { keys: '2+3*4/7*9=', title: 'Pourquoi 25,7142857143 ?', stepCount: 4 },
  { keys: '100+200*300*400*500=', title: 'Pourquoi 18 000 000 000 ?', stepCount: 4 },
  { keys: '1/3+1/7*3=', title: 'Pourquoi 0,571428571429 ?', stepCount: 4 },
  {
    keys: '123456789+987654321*987654321/123456789*987654321=',
    title: 'Pourquoi 8,77914959122e+18 ?',
    stepCount: 4
  },
  // Long negative numbers, which take a line of their own.
  {
    keys: '176161,161+972791781±*217452,564±*174825,298+2753,9517=',
    title: 'Pourquoi 3,69751589744e+19 ?',
    stepCount: 4
  },
  {
    keys: '9195648±-0,21275*998785,858±*57825865,7*21672541±=',
    title: 'Pourquoi −1,15103017617e+28 ?',
    stepCount: 4
  },
  // The highest explanation at 320 × 568: three lines for each text, and for each step but the
  // first, whose two numbers always hold on one line.
  {
    keys: '12,0017641±/1957841,90±+2013510,49±/37489904,2±/5766,92118±=',
    title: 'Pourquoi −0,00000931312753357 ?',
    stepCount: 4
  }
];

// Integers of 16 digits, which show whole: in landscape, their steps pass the height of the smallest
// phone, and the sheet scrolls.
const SCROLLING_CALCULATION = {
  keys: '40997410,4±*41734492,5±+1000000,00±*1,00000000±+10000000,0±=',
  title: 'Pourquoi −1 711 006 125 858 222 ?'
};

// Opens the app and waits until the button, which loads on demand, shows on the screen.
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const body = page.getByRole('region', { name: CALCULATOR_NAME });
  const button = body.getByRole('button', { name: REST_NAME });

  await expect(button).toBeVisible();

  return {
    body,
    result: body.getByRole('status'),
    restButton: button,
    resultButton: body.getByRole('button', { name: RESULT_NAME })
  };
};

// Types a calculation with the keyboard, and presses the sign key of the page for each `±`.
const typeCalculation = async ({ page, keys }: { page: Page; keys: string }) => {
  const [firstKeys, ...nextKeys] = keys.split(SIGN);

  await page.keyboard.type(firstKeys);

  for (const followingKeys of nextKeys) {
    await page.getByRole('button', { name: SIGN_NAME }).click();
    await page.keyboard.type(followingKeys);
  }
};

// Gives the boxes of the keys, once the layout of the page stays put.
const getKeyBoxes = async (page: Page) => {
  await waitForStableLayout(page);

  return Promise.all((await page.locator(KEY_SELECTOR).all()).map(getBox));
};

// Checks that no text of a sheet passes its width, nor the page the width of the window.
const expectNothingCutSideways = async ({ page, sheet }: { page: Page; sheet: Locator }) => {
  const cutElements = await sheet.evaluate(element =>
    [element, ...element.querySelectorAll('*')]
      .filter(({ scrollWidth, clientWidth }) => clientWidth > 0 && scrollWidth > clientWidth)
      .map(({ className }) => className)
  );

  expect(cutElements, 'the elements whose text passes their width').toEqual([]);
  expect(await overflowsWidth(page)).toBe(false);
};

// Checks that every part of a sheet shows whole, without scrolling, and that no text passes its width.
const expectWholeSheet = async ({ page, sheet }: { page: Page; sheet: Locator }) => {
  await waitForStableLayout(page);

  const parts = [
    sheet.getByRole('heading', { level: 2 }),
    sheet.getByRole('button', { name: CLOSE_NAME }),
    ...(await sheet.getByRole('paragraph').all()),
    ...(await sheet.getByRole('listitem').all())
  ];

  for (const part of parts) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }

  await expectNothingCutSideways({ page, sheet });
};

// Gives the results of the steps that break in the middle, on two lines.
const getBrokenResults = (sheet: Locator) =>
  sheet
    .getByRole('listitem')
    .getByRole('strong')
    .evaluateAll(results =>
      results
        .filter(result => {
          const text = document.createRange();
          text.selectNodeContents(result);

          return text.getClientRects().length > 1;
        })
        .map(({ textContent }) => textContent)
    );

// Tells whether the page passes the width of the window.
const overflowsWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

for (const viewport of [
  ...VIEWPORTS,
  ...NARROW_VIEWPORTS,
  SMALL_PHONE_VIEWPORT,
  LANDSCAPE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT
]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the button covers no key nor the result, and moves neither', async ({ page }) => {
      const { body, result, restButton, resultButton } = await openCalculator(page);
      const keyBoxes = await getKeyBoxes(page);
      const restBox = await getBox(restButton);

      expect(restBox.height).toBeGreaterThanOrEqual(HIT_MIN);
      expect(keyBoxes.filter(key => overlap({ first: restBox, second: key }))).toEqual([]);

      await page.keyboard.type(SURPRISING_KEYS);

      await expect(restButton).toBeHidden();
      await expect(resultButton).toBeHidden();
      expect(await getKeyBoxes(page), 'the keys while typing').toEqual(keyBoxes);

      await page.keyboard.press('Enter');

      await expect(result).toHaveText(SURPRISING_RESULT);
      await expect(resultButton).toBeVisible();
      expect(await getKeyBoxes(page), 'the keys after =').toEqual(keyBoxes);

      const resultBox = await getBox(resultButton);
      const readBoxes = await Promise.all([
        getBox(result),
        getBox(body.locator('.e-screen__expr'))
      ]);

      expect(resultBox.height).toBeGreaterThanOrEqual(HIT_MIN);
      expect(
        [...keyBoxes, ...readBoxes].filter(box => overlap({ first: resultBox, second: box }))
      ).toEqual([]);
      expect(await overflowsWidth(page)).toBe(false);
    });
  });
}

for (const { viewport, isWhole } of CHIP_TEXT_VIEWPORTS) {
  test.describe(`the chip of the result at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test(`shows its text ${isWhole ? 'whole' : 'shortened'}, and keeps its whole name`, async ({
      page
    }) => {
      const { resultButton } = await openCalculator(page);

      await page.keyboard.type(`${SURPRISING_KEYS}=`);
      await expect(resultButton).toHaveAccessibleName(RESULT_NAME);
      await waitForStableLayout(page);

      const { shownWidth, textWidth } = await resultButton
        .locator('.explanation-button__detail')
        .evaluate(({ clientWidth, scrollWidth }) => ({
          shownWidth: clientWidth,
          textWidth: scrollWidth
        }));

      expect(textWidth, 'the width of « ce résultat »').toBeGreaterThan(0);
      expect(shownWidth, 'the part of « ce résultat » that shows').toBe(isWhole ? textWidth : 0);
    });
  });
}

for (const viewport of SHEET_VIEWPORTS) {
  test.describe(`in the sheet at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the sheet shows the whole explanation, without scrolling', async ({ page }) => {
      const { resultButton } = await openCalculator(page);

      await page.keyboard.type(`${SURPRISING_KEYS}=`);
      await resultButton.click();

      const sheet = page.getByRole('dialog', { name: RESULT_TITLE });

      await expect(sheet.getByRole('heading', { level: 2 })).toHaveText(RESULT_TITLE);
      await expect(sheet).toContainText(VISITOR_CAPTION);
      await expect(sheet.getByRole('listitem')).toHaveText(VISITOR_STEPS);
      await expect(sheet).toContainText(SCIENTIFIC_ANSWER);
      await expectWholeSheet({ page, sheet });
    });

    for (const { keys, title, stepCount } of LONG_CALCULATIONS) {
      test(`the sheet shows ${keys} whole, without breaking a result`, async ({ page }) => {
        const { resultButton } = await openCalculator(page);

        await typeCalculation({ page, keys });
        await resultButton.click();

        const sheet = page.getByRole('dialog', { name: title });

        await expect(sheet.getByRole('listitem')).toHaveCount(stepCount);
        await expectWholeSheet({ page, sheet });
        expect(await getBrokenResults(sheet)).toEqual([]);
      });
    }
  });
}

test('the sheet scrolls to its last line where a calculation is too high', async ({ page }) => {
  const { keys, title } = SCROLLING_CALCULATION;

  await page.setViewportSize(SMALLEST_LANDSCAPE_VIEWPORT);
  const { resultButton } = await openCalculator(page);

  await typeCalculation({ page, keys });
  await resultButton.click();

  const sheet = page.getByRole('dialog', { name: title });
  const lastText = sheet.getByRole('paragraph').last();

  await expect(sheet.getByRole('listitem')).toHaveCount(4);
  await expect(lastText).not.toBeInViewport({ ratio: 1 });

  // « Fermer » holds the focus: the keys scroll the explanation around it.
  await page.keyboard.press('End');

  await expect(lastText).toBeInViewport({ ratio: 1 });
  await expectNothingCutSideways({ page, sheet });
  expect(await getBrokenResults(sheet)).toEqual([]);
});

// Only four steps stand closer under `bp-tall-phone`: three keep their height there.
for (const { viewport, keys, title, stepCount } of [
  {
    viewport: SHORT_PHONE_VIEWPORT,
    keys: '2+3*4/7=',
    title: 'Pourquoi 2,85714285714 ?',
    stepCount: 3
  },
  {
    viewport: PHONE_VIEWPORT,
    keys: '2+3*4/7*9=',
    title: 'Pourquoi 25,7142857143 ?',
    stepCount: 4
  }
]) {
  test(`${stepCount} steps keep the height of a finger at ${viewport.width}x${viewport.height}`, async ({
    page
  }) => {
    await page.setViewportSize(viewport);
    const { resultButton } = await openCalculator(page);

    await page.keyboard.type(keys);
    await resultButton.click();

    const steps = page.getByRole('dialog', { name: title }).getByRole('listitem');

    await expect(steps).toHaveCount(stepCount);
    await waitForStableLayout(page);

    for (const step of await steps.all()) {
      expect((await getBox(step)).height).toBeGreaterThanOrEqual(HIT_MIN);
    }
  });
}

test.describe('with the keyboard alone', () => {
  test('opens, reads and leaves the sheet of a phone, effects reduced', async ({ page }) => {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { body, result, resultButton } = await openCalculator(page);

    await page.keyboard.type(`${SURPRISING_KEYS}=`);
    await body.getByRole('button', { name: COPY_NAME }).focus();
    await page.keyboard.press('Shift+Tab');

    await expect(resultButton).toBeFocused();

    await page.keyboard.press('Enter');

    const sheet = page.getByRole('dialog', { name: RESULT_TITLE });

    await expect(sheet.getByRole('button', { name: CLOSE_NAME })).toBeFocused();

    // The keys of the calculator wait while the sheet is open.
    await page.keyboard.type('7');
    await page.keyboard.press('Escape');

    await expect(sheet).toBeHidden();
    await expect(resultButton).toBeFocused();
    await expect(result).toHaveText(SURPRISING_RESULT);
  });

  test('opens and leaves the panel of the desktop, where Escape stays C', async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const { result, resultButton, restButton } = await openCalculator(page);

    await page.keyboard.type(`${SURPRISING_KEYS}=`);
    await resultButton.focus();
    await page.keyboard.press('Enter');

    const panel = page.getByRole('complementary', { name: RESULT_TITLE });
    const closeButton = panel.getByRole('button', { name: CLOSE_NAME });

    await expect(closeButton).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(result).toHaveText('0');
    await expect(panel).toBeVisible();

    await closeButton.press('Enter');

    await expect(panel).toBeHidden();
    await expect(restButton).toBeFocused();
    await expect(page.getByRole('complementary', { name: HISTORY_NAME })).toBeVisible();
  });
});

test.describe('beside the calculator of the desktop', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('takes the place of the history, and the calculation goes on', async ({ page }) => {
    const { result, resultButton } = await openCalculator(page);
    const history = page.getByRole('complementary', { name: HISTORY_NAME });
    const panel = page.getByRole('complementary', { name: RESULT_TITLE });

    await page.keyboard.type(`${SURPRISING_KEYS}=`);
    await resultButton.click();

    await expect(panel.getByRole('listitem')).toHaveText(VISITOR_STEPS);
    await expect(history).toBeHidden();

    await page.keyboard.type('7+1');
    await page.keyboard.press('Enter');

    await expect(result).toHaveText('8');
    await expect(panel).toBeVisible();

    await page.keyboard.press('h');

    await expect(panel).toBeHidden();
    await expect(history).toBeVisible();
  });

  test('tells the rule with an example before any calculation', async ({ page }) => {
    const { restButton } = await openCalculator(page);

    await restButton.click();

    const panel = page.getByRole('complementary', { name: REST_TITLE });

    await expect(panel).toContainText('Exemple : 2 + 3 × 4');
    await expect(panel.getByRole('listitem')).toHaveText(VISITOR_STEPS);
  });

  test('leaves a result that the priority would not change alone', async ({ page }) => {
    const { body, restButton, resultButton } = await openCalculator(page);

    for (const keys of PLAIN_KEYS) {
      await page.keyboard.type(keys);

      await expect(body.locator('.e-screen__expr')).toContainText('=');
      await expect(resultButton, `the button after ${keys}`).toBeHidden();
      await expect(restButton, `the button after ${keys}`).toBeHidden();
    }
  });
});
