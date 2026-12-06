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
