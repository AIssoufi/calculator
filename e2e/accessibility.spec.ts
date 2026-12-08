import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  LANDSCAPE_VIEWPORT,
  NOT_FOUND_PATH,
  SERVICE_UNAVAILABLE_PATH,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  VIEWPORTS
} from './constants';
import { holdsChip, openSettingsPanel, openShareDialog, stubSystemShare } from './utils';

// The rules of WCAG 2.0, 2.1 and 2.2 at levels A and AA, with the best practices of axe. axe 4.14
// has no `wcag22a` tag, and `wcag21a` holds the 2.1 level A rule `label-content-name-mismatch`.
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/**
 * Runs axe on the page.
 *
 * @param page - Page of the test, as it shows now.
 * @returns Each rule broken, with its impact and the selectors of its elements.
 */
const readViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

  return violations.map(
    ({ id, impact, nodes }) =>
      `${id} (${impact ?? 'unknown impact'}): ${nodes.map(node => node.target.join(' ')).join(', ')}`
  );
};

// The calculator, and the error pages as `vite preview` serves them (see `not-found.spec.ts`).
// Each has a layout of its own for a phone in landscape.
const PAGES = [
  {
    name: 'the calculator',
    route: '/',
    readyRole: 'status',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the not found page',
    route: NOT_FOUND_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the page of a service unavailable',
    route: SERVICE_UNAVAILABLE_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  }
] as const;

for (const { name, route, readyRole, viewports } of PAGES) {
  for (const viewport of viewports) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });

      test(`${name} has no axe violation`, async ({ page }) => {
        await page.goto(route);
        await expect(page.getByRole(readyRole).first()).toBeVisible();

        expect(await readViolations(page), `the axe violations of ${route}`).toEqual([]);
      });
    });
  }
}

// The card of a calculation received by link, with its note, above the body.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the card of a shared calculation has no axe violation', async ({ page }) => {
      await page.goto(SHARED_VAT_ADDRESS);
      await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the card').toEqual([]);
    });
  });
}

// The Share dialog of a calculation with its note, all its actions shown, « Partager… » included.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the Share dialog has no axe violation', async ({ page }) => {
      await stubSystemShare(page);
      const { dialog } = await openShareDialog(page);

      await expect(dialog.getByRole('button', { name: 'Partager…' })).toBeVisible();
      expect(await readViolations(page), 'the axe violations of the dialog').toEqual([]);
    });
  });
}

// The Settings panel: a modal where the history is a panel beside the body, a sheet elsewhere.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the Settings panel has no axe violation', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();
      await openSettingsPanel(page);

      expect(await readViolations(page), 'the axe violations of the panel').toEqual([]);
    });
  });
}

// The history with calculations, a pinned one and a selected row showing its actions: in the panel
// beside the body where the window is wide and high enough, in the sheet elsewhere.
for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the history has no axe violation', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();
      await page.keyboard.type('12+3=');
      await page.keyboard.type('48*3+12=');

      const historyButton = page.getByRole('button', { name: 'Historique' });
      const opensSheet = (await historyButton.getAttribute('aria-pressed')) === 'false';
      if (opensSheet) {
        await historyButton.click();
      }
      const history = opensSheet
        ? page.getByRole('dialog', { name: 'Historique' })
        : page.getByRole('complementary', { name: 'Historique' });
      await history.getByRole('button', { expanded: false }).first().click();
      await history.getByRole('button', { name: 'Épingler' }).click();
      await expect(history.getByRole('heading', { level: 3 }).first()).toHaveText('Épinglés');

      expect(await readViolations(page), 'the axe violations of the history').toEqual([]);
    });

    // The chip under the result, the field of the note, then the note under the result: where the
    // screen holds the chip (question Q51).
    test('the note of a calculation has no axe violation', async ({ page }) => {
      test.skip(!holdsChip(viewport), 'the screen holds no chip at this size');
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();
      await page.keyboard.type('12+3=');
      const chip = page.getByRole('button', { name: 'Ajouter une note' });
      await expect(chip).toBeVisible();
      const withChip = await readViolations(page);

      await chip.click();
      await expect(page.getByRole('textbox', { name: 'Note du calcul' })).toBeFocused();
      const withField = await readViolations(page);

      await page.keyboard.type('TVA facture');
      await page.keyboard.press('Enter');
      // The sheet of a phone covers the screen; Escape on the panel would clear the calculator.
      const sheet = page.getByRole('dialog', { name: 'Historique' });
      if (await sheet.isVisible()) {
        await page.keyboard.press('Escape');
      }
      await expect(
        page.getByRole('region', { name: 'Calculatrice' }).getByText('TVA facture')
      ).toBeVisible();
      const withNote = await readViolations(page);

      expect({ withChip, withField, withNote }).toEqual({
        withChip: [],
        withField: [],
        withNote: []
      });
    });
  });
}
