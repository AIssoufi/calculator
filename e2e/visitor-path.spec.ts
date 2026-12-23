import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  AUTHOR_URL,
  CALCULATOR_NAME,
  DEMO_MOMENTS,
  DEMO_MOMENT_TIMEOUT_MS,
  DEMO_TITLE,
  DESKTOP_VIEWPORT,
  FOOTER_LINKS,
  RESULT_SELECTOR,
  SHARE_DIALOG_NAME,
  VIEWPORTS
} from './constants';
import { lacksRoleOrName, readAnnouncements, readControls, readViolations } from './screen-reader';
import { getDemoGuide, openDemoFromInviter, waitForStableLayout } from './utils';

// The acceptance of the lot « Comprendre le projet en deux minutes » (#418): somebody who does not
// know the project opens it on their phone, makes a calculation, reads why `2 + 3 × 4` gives `20`,
// sees alone what a shared session looks like, then finds who made it and what it is. The other
// specs check each of these screens in depth: this one checks that they follow one another.

/** The phone of the visitor. */
const [PHONE_VIEWPORT] = VIEWPORTS;

/** The first calculation of the visitor, by the names of its keys, and its result. */
const FIRST_KEYS = ['1', '2', 'Multiplier', '3', 'Égal'];
const FIRST_RESULT = '36';

/** The calculation of the ticket, which the priority of the operations would make 14. */
const SURPRISING_KEYS = ['2', 'Plus', '3', 'Multiplier', '4', 'Égal'];
const SURPRISING_TEXT = '2+3*4=';
const SURPRISING_RESULT = '20';

/** What the explanation of this calculation says. */
const EXPLANATION_TITLE = 'Pourquoi 20 ?';
const EXPLANATION_STEPS = ['2 + 3 = 5', '5 × 4 = 20'];

/** The query of the link of this calculation. */
const SHARED_QUERY = '?c=2+3x4';

/** What the toast says once the link is in the clipboard. */
const COPIED_MESSAGE = 'Lien copié';

/** The most presses of Tab that a control may ask for: more than a whole turn of the page. */
const MAX_TAB_COUNT = 60;

/**
 * The screens of the keyboard test. The history is a sheet on a phone, which its shortcut opens, and
 * a panel already open beside the calculator on a desktop.
 */
const KEYBOARD_SCREENS = [
  { name: 'a phone', viewport: PHONE_VIEWPORT, historyShortcut: 'h' },
  { name: 'a desktop', viewport: DESKTOP_VIEWPORT, historyShortcut: null }
];

const getResult = (page: Page) => page.locator(RESULT_SELECTOR);

/** Parameters of {@link tapKeys}. */
interface TapKeysParams {
  /** The page of the test. */
  page: Page;
  /** The accessible names of the keys, in order. */
  names: readonly string[];
}

const tapKeys = async ({ page, names }: TapKeysParams) => {
  const calculator = page.getByRole('region', { name: CALCULATOR_NAME });

  for (const name of names) {
    await calculator.getByRole('button', { name, exact: true }).tap();
  }
};

/** Parameters of {@link checkScreen}. */
interface CheckScreenParams {
  /** The page of the test. */
  page: Page;
  /** What the page shows, for the message of a failure. */
  screen: string;
}

/**
 * Checks what a screen reader needs on a screen of the path. A failure does not stop the path, so
 * that one run lists what is wrong on every screen.
 */
const checkScreen = async ({ page, screen }: CheckScreenParams) => {
  await waitForStableLayout(page);

  const controls = await readControls(page);
  const violations = await readViolations(page);

  expect.soft(controls, `the controls of ${screen}`).not.toEqual([]);
  expect
    .soft(controls.filter(lacksRoleOrName), `the controls of ${screen} without a role or a name`)
    .toEqual([]);
  expect.soft(violations, `the axe violations of ${screen}`).toEqual([]);
};

/** Parameters of {@link checkFooterLink}. */
interface CheckFooterLinkParams {
  /** The page of the test. */
  page: Page;
  /** The link of the footer. */
  link: (typeof FOOTER_LINKS)[number];
}

/** Taps a link of the footer, whose website the test answers for, then comes back. */
const checkFooterLink = async ({ page, link }: CheckFooterLinkParams) => {
  await page.route(
    url => url.origin === new URL(link.href).origin,
    route => route.fulfill({ contentType: 'text/html', body: '' })
  );
  await page.getByRole('contentinfo').getByRole('link', { name: link.name }).tap();
  await expect(page).toHaveURL(link.href);
  await page.goBack();
  await expect(getResult(page)).toBeVisible();
};

/** Parameters of {@link reachWithTab}. */
interface ReachWithTabParams {
  /** The page of the test. */
  page: Page;
  /** The control to reach. */
  control: Locator;
}

/** Presses Tab until a control has the focus, as somebody without a mouse does. */
const reachWithTab = async ({ page, control }: ReachWithTabParams) => {
  await expect(control).toBeVisible();

  for (let count = 0; count < MAX_TAB_COUNT; count += 1) {
    await page.keyboard.press('Tab');

    if (await control.evaluate(element => element === document.activeElement)) {
      return;
    }
  }

  await expect(control, `reached within ${MAX_TAB_COUNT} presses of Tab`).toBeFocused();
};

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_VIEWPORT, isMobile: true, hasTouch: true });

  test('a visitor calculates, reads why, sees a shared session, then finds the author and the project', async ({
    page
  }) => {
    // Axe reads six screens, and the moments of the demonstration play one after the other.
    test.slow();

    await test.step('the first page', async () => {
      await page.goto('/');
      await expect(getResult(page)).toHaveText('0');
      expect(await readAnnouncements(page), 'the result, before any key').toContain('0');
      await checkScreen({ page, screen: 'the first page' });
    });

    await test.step('a calculation', async () => {
      await tapKeys({ page, names: FIRST_KEYS });
      await expect(getResult(page)).toHaveText(FIRST_RESULT);
      expect(await readAnnouncements(page), 'the result').toContain(FIRST_RESULT);
    });

    await test.step('2 + 3 × 4, and why it gives 20', async () => {
      await tapKeys({ page, names: SURPRISING_KEYS });
      await expect(getResult(page)).toHaveText(SURPRISING_RESULT);
      expect(await readAnnouncements(page), 'the result').toContain(SURPRISING_RESULT);
      await checkScreen({ page, screen: 'the result' });

      await page.getByRole('button', { name: 'Pourquoi ce résultat ?' }).tap();
      const explanation = page.getByRole('dialog', { name: EXPLANATION_TITLE });

      await expect(explanation.getByRole('listitem')).toHaveText(EXPLANATION_STEPS);
      await checkScreen({ page, screen: 'the explanation' });

      await explanation.getByRole('button', { name: 'Fermer' }).tap();
      await expect(explanation).toBeHidden();
    });

    await test.step('a shared session, seen alone', async () => {
      await openDemoFromInviter(page);
      await expect(page.getByRole('heading', { level: 1, name: DEMO_TITLE })).toBeVisible();

      const guide = getDemoGuide(page);
      const nextButton = guide.getByRole('button', { name: 'Suivant' });

      for (const [index, { sentence, result }] of DEMO_MOMENTS.entries()) {
        const isLast = index === DEMO_MOMENTS.length - 1;

        await expect(guide.getByRole('status')).toHaveText(sentence);
        expect(await readAnnouncements(page), 'the sentence of the moment').toContain(sentence);
        await expect(getResult(page)).toHaveText(result, { timeout: DEMO_MOMENT_TIMEOUT_MS });

        if (!isLast) {
          await nextButton.tap();
        }
      }

      await checkScreen({ page, screen: 'the end of the demonstration' });

      await guide.getByRole('button', { name: 'Quitter la démonstration' }).tap();
      await expect(getResult(page), 'the calculation, given back').toHaveText(SURPRISING_RESULT);
      await checkScreen({ page, screen: 'the calculator after the demonstration' });
    });

    await test.step('the author, and the presentation of the project', async () => {
      const presentation = FOOTER_LINKS.find(({ href }) => href.endsWith('#readme'));
      const author = FOOTER_LINKS.find(({ href }) => href === AUTHOR_URL);

      for (const link of [author, presentation]) {
        if (!link) {
          throw new Error('The footer has no link to the author or to the presentation.');
        }

        await checkFooterLink({ page, link });
      }
    });
  });

  test('the invitation that leads to the shared session suits a screen reader', async ({
    page
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Calculer à plusieurs' }).tap();
    await expect(page.getByRole('button', { name: 'Voir une démonstration' })).toBeVisible();

    await checkScreen({ page, screen: 'Inviter' });
  });
});

for (const { name, viewport, historyShortcut } of KEYBOARD_SCREENS) {
  test.describe(`with the keyboard alone, on ${name}`, () => {
    test.use({ viewport });

    test('a calculation goes from typing to sharing', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto('/');
      await expect(getResult(page)).toHaveText('0');

      await page.keyboard.type(SURPRISING_TEXT);
      await expect(getResult(page)).toHaveText(SURPRISING_RESULT);

      if (historyShortcut) {
        await page.keyboard.press(historyShortcut);
      }

      await reachWithTab({ page, control: page.locator('.history-row__summary') });
      await page.keyboard.press('Enter');
      const shareButton = page.getByRole('button', { name: 'Partager le calcul' });

      await reachWithTab({ page, control: shareButton });
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: SHARE_DIALOG_NAME });

      await expect(dialog).toBeVisible();
      await checkScreen({ page, screen: 'the Share dialog' });
      // The region stands empty before its message: a region that came with it might stay silent.
      expect(await readAnnouncements(page), 'the messages, before the copy').toContain('');

      await reachWithTab({
        page,
        control: dialog.getByRole('button', { name: 'Copier le lien' })
      });
      await page.keyboard.press('Enter');
      await expect(dialog.getByText(COPIED_MESSAGE)).toBeVisible();
      expect(await readAnnouncements(page), 'the message of the copy').toContain(COPIED_MESSAGE);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        new URL(SHARED_QUERY, page.url()).href
      );

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(shareButton, 'the focus, given back').toBeFocused();
    });
  });
}
