import { expect, test, type Page } from '@playwright/test';
import { CALCULATOR_NAME } from './constants';

// The example of "How it computes" in docs/engine.md: evaluated from left to right, it gives 20.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

// A classic calculator test: plain JavaScript numbers leave 5.55e-17 when values cancel out.
const CANCELLING_KEYS = '0.1+0.2-0.3=';
const CANCELLING_RESULT = '0';

// Accessible names of the buttons that enter the same calculation with the mouse.
const CLICKED_KEY_NAMES = ['2', 'Plus', '3', 'Multiplier', '4', 'Égal'];

// The expression that the screen shows above the result once the calculation is entered.
const EXPECTED_EXPRESSION = '2 + 3 × 4 =';

// Opens the app and waits until React has rendered the screen, right after which the keys attach
// their keydown listeners in an effect: a key typed before them would be lost (see #36). Returns
// the body of the calculator and its result.
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const body = page.getByRole('region', { name: CALCULATOR_NAME });
  const result = body.getByRole('status');

  await expect(result).toBeVisible();

  return { body, result };
};

test('computes with the keyboard', async ({ page }) => {
  const { result } = await openCalculator(page);

  await page.keyboard.type(TYPED_KEYS);

  await expect(result).toHaveText(EXPECTED_RESULT);
});

test('shows 0 when close decimal values cancel out', async ({ page }) => {
  const { result } = await openCalculator(page);

  await page.keyboard.type(CANCELLING_KEYS);

  await expect(result).toHaveText(CANCELLING_RESULT);
});

test('computes with the mouse, and shows the expression above the result', async ({ page }) => {
  const { body, result } = await openCalculator(page);

  for (const name of CLICKED_KEY_NAMES) {
    await body.getByRole('button', { name, exact: true }).click();
  }

  await expect(result).toHaveText(EXPECTED_RESULT);
  await expect(body.locator('.e-screen__expr')).toHaveText(EXPECTED_EXPRESSION);
});
