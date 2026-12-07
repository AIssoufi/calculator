import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LANDSCAPE_VIEWPORT, VIEWPORTS } from './constants';

// The rules of WCAG 2.0, 2.1 and 2.2 at levels A and AA, with the best practices of axe. axe 4.14
// has no `wcag22a` tag, and `wcag21a` holds the 2.1 level A rule `label-content-name-mismatch`.
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

// The calculator, and the not found page as `vite preview` serves it (see `not-found.spec.ts`).
// The calculator has a layout of its own for a phone in landscape.
const PAGES = [
  {
    name: 'the calculator',
    route: '/',
    readyRole: 'status',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  { name: 'the not found page', route: '/404.html', readyRole: 'heading', viewports: VIEWPORTS }
] as const;

for (const { name, route, readyRole, viewports } of PAGES) {
  for (const viewport of viewports) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });

      test(`${name} has no axe violation`, async ({ page }) => {
        await page.goto(route);
        await expect(page.getByRole(readyRole).first()).toBeVisible();

        const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        // Each rule with its impact and the selectors of the elements that break it.
        const violationSummaries = violations.map(
          ({ id, impact, nodes }) =>
            `${id} (${impact ?? 'unknown impact'}): ${nodes.map(node => node.target.join(' ')).join(', ')}`
        );

        expect(violationSummaries, `the axe violations of ${route}`).toEqual([]);
      });
    });
  }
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

      const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      // Each rule with its impact and the selectors of the elements that break it.
      const violationSummaries = violations.map(
        ({ id, impact, nodes }) =>
          `${id} (${impact ?? 'unknown impact'}): ${nodes.map(node => node.target.join(' ')).join(', ')}`
      );

      expect(violationSummaries, 'the axe violations of the history').toEqual([]);
    });
  });
}
