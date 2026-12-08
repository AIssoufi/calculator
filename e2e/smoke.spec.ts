import { expect, test, type Page } from '@playwright/test';
import { CALCULATOR_NAME } from './constants';
import { openSettingsPanel } from './utils';

// The example of "How it computes" in docs/engine.md: evaluated from left to right, it gives 20.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

// A classic calculator test: plain JavaScript numbers leave 5.55e-17 when values cancel out.
const CANCELLING_KEYS = '0.1+0.2-0.3=';
const CANCELLING_RESULT = '0';

// 0.1 × 3 is the exact 0.3, not the float 0.30000000000000004, so that this large product of it is
// shown in full rather than as a rounded 3e+11 (#188).
const EXACT_FRACTION_KEYS = '0.1*3=*100000000=*10000=';
const EXACT_FRACTION_RESULT = '300 000 000 000';

// Accessible names of the buttons that enter the same calculation with the mouse.
const CLICKED_KEY_NAMES = ['2', 'Plus', '3', 'Multiplier', '4', 'Égal'];

// The expression that the screen shows above the result once the calculation is entered.
const EXPECTED_EXPRESSION = '2 + 3 × 4 =';

// A first operand and an operator that waits for the second one, which the next digit gives.
const PENDING_KEYS = '5+';
const PENDING_OPERATOR_NAME = 'Plus';
const PENDING_EXPRESSION = '5 +';
const PENDING_OPERATOR = '+';
const SECOND_OPERAND = '5';

// The paths of the API, the sessions and the invitations, which `run_worker_first` of wrangler.jsonc
// sends to the code of the Worker. The solo calculator requests none of them (decision 0015, R12):
// besides its page, `/`, which the Worker serves for the preview of a shared link, it loads static
// files only.
const WORKER_PATH_PATTERN = /^\/(api|session|s)\//;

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

test('keeps the exact value of a result with a fraction, such as 0.1 × 3', async ({ page }) => {
  const { result } = await openCalculator(page);

  await page.keyboard.type(EXACT_FRACTION_KEYS);

  await expect(result).toHaveText(EXACT_FRACTION_RESULT);
});

test('computes with the mouse, and shows the expression above the result', async ({ page }) => {
  const { body, result } = await openCalculator(page);

  for (const name of CLICKED_KEY_NAMES) {
    await body.getByRole('button', { name, exact: true }).click();
  }

  await expect(result).toHaveText(EXPECTED_RESULT);
  await expect(body.locator('.e-screen__expr')).toHaveText(EXPECTED_EXPRESSION);
});

test('shows the pending operator on its key and on the screen, and tells screen readers', async ({
  page
}) => {
  const { body } = await openCalculator(page);
  const pressedKeys = body.getByRole('button', { pressed: true });
  const operator = body.getByRole('button', { name: PENDING_OPERATOR_NAME, exact: true });
  const expression = body.locator('.e-screen__expr');

  await page.keyboard.type(PENDING_KEYS);

  await expect(pressedKeys).toHaveCount(1);
  await expect(operator).toHaveAttribute('aria-pressed', 'true');
  await expect(operator).toHaveClass(/is-armed/);
  await expect(expression).toHaveText(PENDING_EXPRESSION);
  await expect(expression.locator('.op')).toHaveText(PENDING_OPERATOR);

  await page.keyboard.type(SECOND_OPERAND);

  await expect(pressedKeys).toHaveCount(0);
  await expect(operator).toHaveAttribute('aria-pressed', 'false');
  await expect(operator).not.toHaveClass(/is-armed/);
});

test('requests its page and static files only, no other path of the Worker', async ({ page }) => {
  const requestedPaths: string[] = [];

  page.on('request', request => requestedPaths.push(new URL(request.url()).pathname));

  const { result } = await openCalculator(page);

  await page.keyboard.type(TYPED_KEYS);
  await expect(result).toHaveText(EXPECTED_RESULT);
  await openSettingsPanel(page);
  await page.waitForLoadState('networkidle');

  expect(requestedPaths, 'the requests of the page').toContain('/');
  expect(
    requestedPaths.filter(requestedPath => WORKER_PATH_PATTERN.test(requestedPath)),
    'the requests to the other paths of the Worker'
  ).toEqual([]);
});
