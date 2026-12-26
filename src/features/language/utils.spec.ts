import { choosePageLanguage } from './utils';

/** Host name of a preview of a pull request, where the page follows the browser. */
const PREVIEW_HOSTNAME = 'calc-491-calculator.example.workers.dev';

/** Host names of the live site: its own, and its technical address at Cloudflare. */
const LIVE_HOSTNAMES = ['calculator.issoufi.fr', 'calculator.example.workers.dev'];

describe('choosePageLanguage', () => {
  it.each(['fr', 'fr-FR', 'fr-CA', 'FR', 'fr_FR'])('opens in French for %j', browserLanguage => {
    expect(choosePageLanguage({ hostname: PREVIEW_HOSTNAME, browserLanguage })).toBe('fr');
  });

  it.each(['en', 'en-US', 'en-GB', 'de-CH', 'ar', 'zh-Hant-TW', 'frr', 'fry-NL', 'C'])(
    'opens in English for %j, which is not French',
    browserLanguage => {
      expect(choosePageLanguage({ hostname: PREVIEW_HOSTNAME, browserLanguage })).toBe('en');
    }
  );

  it.each(['', undefined, null, 12, ['en']])(
    'opens in French for a browser that gives %j as its language',
    browserLanguage => {
      expect(choosePageLanguage({ hostname: PREVIEW_HOSTNAME, browserLanguage })).toBe('fr');
    }
  );

  describe.each(LIVE_HOSTNAMES)('on the live site, at %s', hostname => {
    it.each(['en-US', 'fr-FR', 'de'])('stays in French for %j', browserLanguage => {
      expect(choosePageLanguage({ hostname, browserLanguage })).toBe('fr');
    });
  });

  it.each([
    'localhost',
    '127.0.0.1',
    '',
    'calculator',
    'preview.calculator.issoufi.fr',
    'my-calculator.example.workers.dev'
  ])('follows the browser on the host %j', hostname => {
    expect(choosePageLanguage({ hostname, browserLanguage: 'en-US' })).toBe('en');
  });
});
