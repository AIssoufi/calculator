import { expect, test } from '@playwright/test';
import { CLOSED_SESSION_KEPT_MS } from '../worker/session/constants';
import {
  ACCOUNT_PATH,
  AUTHOR_URL,
  ENGLISH_PRIVACY_PATH,
  NARROW_VIEWPORTS,
  PRIVACY_PATH,
  SOURCE_CODE_URL
} from './constants';

// The privacy policy in English (#500), which makes the promises of the French page, neither more
// nor less. `account.spec.ts` checks the French one, and `worker/session/privacyPage.spec.ts`
// compares the two files.

// How long a session that ended keeps who hosted it, in hours: the page cannot drift from the code.
const CLOSED_SESSION_KEPT_HOURS = CLOSED_SESSION_KEPT_MS / (60 * 60_000);

// The sections, in the order of the French page, each with its whole text.
const SECTIONS = [
  {
    title: 'Without an account',
    text:
      'Nothing leaves your device. The history, the notes and the settings are saved in your browser ' +
      'and disappear if you clear its data.'
  },
  {
    title: 'With an account',
    text:
      'We keep your email address, the first name shown in the sessions, your calculations, your notes and, if you turn this on, your settings. ' +
      'With Google or GitHub, we only retrieve your name and your email address. ' +
      'We keep neither your profile photo nor your IP address.'
  },
  {
    title: 'Calculating together',
    text:
      'During a session, your first name, the position of your cursor and the keys you press are sent live to the other participants. ' +
      `When the session is over, it keeps for ${CLOSED_SESSION_KEPT_HOURS} hours the first name of its host, the reason for its end and the time it ended, ` +
      'to inform the guests who arrive late, as well as the time of its last activity, then everything is deleted. ' +
      'Nothing else is kept there, neither the first names of the guests nor the calculations: ' +
      'the calculations made together stay in the history of each person, on their device or in their account.'
  },
  {
    title: 'Calculations shared by link',
    text: 'The calculation and its note are contained in the address of the link. We do not save them.'
  },
  {
    title: 'Cookies',
    text:
      'Only the cookies needed for your sign-in, set when you sign in. Without an account, no cookies. ' +
      'No advertising, no audience measurement.'
  },
  {
    title: 'Hosting and retention',
    text:
      'The data is hosted by Cloudflare, Inc. (United States), on its worldwide network. ' +
      'When your account is deleted, the data is erased from our servers within 30 days.'
  },
  {
    title: 'Your rights',
    text:
      'You can export your history or delete your account from My account. ' +
      'The data controller is Issoufi Adam, who can be reached at contact@issoufi.fr. ' +
      'For any question: contact@issoufi.fr.'
  }
];

// The date of the last change, the one of the French page.
const UPDATE = { datetime: '2026-12-22', label: 'December 22, 2026' };

// Every link of the page, in order. Each language is named in itself, for the reader who looks for it:
// « Français » is the only French word of the page (#502).
const LINKS = [
  { name: 'Back to the calculator', href: '/' },
  { name: 'Français', href: PRIVACY_PATH },
  { name: 'My account', href: ACCOUNT_PATH },
  { name: 'contact@issoufi.fr', href: 'mailto:contact@issoufi.fr' },
  { name: 'Project overview', href: `${SOURCE_CODE_URL}#readme` },
  { name: 'Source code', href: SOURCE_CODE_URL },
  { name: 'By Issoufi Adam', href: AUTHOR_URL }
];

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('says in English, section by section, what the French page says', async ({ page }) => {
    const response = await page.goto(ENGLISH_PRIVACY_PATH);

    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Privacy policy | Calculator');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy policy');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(
      SECTIONS.map(({ title }) => title)
    );

    for (const { title, text } of SECTIONS) {
      await expect(page.getByRole('region', { name: title }).locator('p')).toHaveText(text);
    }
  });

  test('gives the date of the French page', async ({ page }) => {
    for (const path of [PRIVACY_PATH, ENGLISH_PRIVACY_PATH]) {
      await page.goto(path);
      await expect(page.locator('time')).toHaveAttribute('datetime', UPDATE.datetime);
    }

    await expect(page.locator('.privacy-page__date')).toHaveText(`Updated: ${UPDATE.label}`);
  });

  test('names its links in English, but for the French page', async ({ page }) => {
    await page.goto(ENGLISH_PRIVACY_PATH);

    const links = page.getByRole('link');

    await expect(links).toHaveCount(LINKS.length);

    for (const [index, { name, href }] of LINKS.entries()) {
      await expect(links.nth(index)).toHaveAccessibleName(name);
      await expect(links.nth(index)).toHaveAttribute('href', href);
    }
  });

  test('goes from one language to the other and back', async ({ page }) => {
    await page.goto(PRIVACY_PATH);

    const toEnglish = page.getByRole('link', { name: 'English', exact: true });

    await expect(toEnglish).toHaveAttribute('lang', 'en');
    await expect(toEnglish).toHaveAttribute('hreflang', 'en');
    await toEnglish.click();
    await expect(page).toHaveURL(new RegExp(`${ENGLISH_PRIVACY_PATH}$`));

    const toFrench = page.getByRole('link', { name: 'Français', exact: true });

    await expect(toFrench).toHaveAttribute('lang', 'fr');
    await expect(toFrench).toHaveAttribute('hreflang', 'fr');
    await toFrench.click();
    await expect(page).toHaveURL(new RegExp(`${PRIVACY_PATH}$`));
  });
});

test('runs no script and sets no cookie', async ({ page, context }) => {
  const response = await page.goto(ENGLISH_PRIVACY_PATH);

  expect(response?.headers()).not.toHaveProperty('set-cookie');
  await expect(page.locator('script')).toHaveCount(0);
  expect(await context.cookies()).toEqual([]);
});

for (const viewport of NARROW_VIEWPORTS) {
  for (const path of [PRIVACY_PATH, ENGLISH_PRIVACY_PATH]) {
    test(`${path} fits a window of ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(path);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
    });
  }
}
