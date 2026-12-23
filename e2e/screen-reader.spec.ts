import { expect, test } from '@playwright/test';
import { lacksRoleOrName, readAnnouncements, readControls, readViolations } from './screen-reader';

// The readers of `screen-reader.ts`, on small pages that hold the mistakes they must find: without
// them, `visitor-path.spec.ts` would pass on a page that a screen reader cannot use.

test.describe('the controls', () => {
  test('are the elements that take the focus, with their role and their name', async ({ page }) => {
    await page.setContent(
      '<title>Page</title><p>Text</p><button>Copy</button><label>Name <input /></label>'
    );

    expect(await readControls(page)).toEqual([
      { role: 'button', name: 'Copy' },
      { role: 'textbox', name: 'Name' }
    ]);
  });

  test('are none on a page without any, or whose controls are hidden or inert', async ({
    page
  }) => {
    await page.setContent('<button hidden>Copy</button><div inert><button>Share</button></div>');

    expect(await readControls(page)).toEqual([]);
  });

  for (const { mistake, html, isFaulty } of [
    { mistake: 'a named button', html: '<button aria-label="Copy"></button>', isFaulty: false },
    { mistake: 'a button without a name', html: '<button><svg></svg></button>', isFaulty: true },
    { mistake: 'a blank name', html: '<button aria-label="  "></button>', isFaulty: true },
    { mistake: 'an element without a role', html: '<div tabindex="0">Copy</div>', isFaulty: true }
  ]) {
    test(`${isFaulty ? 'lack' : 'have'} a role and a name with ${mistake}`, async ({ page }) => {
      await page.setContent(html);
      const controls = await readControls(page);

      expect(controls).toHaveLength(1);
      expect(controls.map(lacksRoleOrName)).toEqual([isFaulty]);
    });
  }
});

test('the announcements are the texts of the live regions alone', async ({ page }) => {
  await page.setContent(`
    <p>Never announced</p>
    <p role="status">Link <b>copied</b></p>
    <div aria-live="polite"></div>
    <div aria-live="off">Silent</div>
    <p role="alert">Failed</p>
    <p role="status" hidden>Hidden</p>
  `);

  expect(await readAnnouncements(page)).toEqual(['Link copied', '', 'Failed']);
});

test('the violations of axe name the rule and the element', async ({ page }) => {
  await page.setContent('<main><h1>Page</h1><button id="copy"></button></main>');

  expect(await readViolations(page)).toContain('button-name (critical): #copy');
});
