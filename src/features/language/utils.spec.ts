import type { Language } from './types';
import { canChooseLanguage, choosePageLanguage, isLanguage } from './utils';

/** Host name of a preview of a pull request, where the page follows the browser. */
const PREVIEW_HOSTNAME = 'calc-491-calculator.example.workers.dev';

/** Host names of the live site: its own, and its technical address at Cloudflare. */
const LIVE_HOSTNAMES = ['calculator.issoufi.fr', 'calculator.example.workers.dev'];

describe('isLanguage', () => {
  it.each(['fr', 'en'])('knows %j', value => {
    expect(isLanguage(value)).toBe(true);
  });

  it.each(['', 'FR', 'en-US', ' fr', 'de', 'toString', null, undefined, 0, ['fr'], {}])(
    'refuses %j',
    value => {
      expect(isLanguage(value)).toBe(false);
    }
  );
});

describe('canChooseLanguage', () => {
  it.each(LIVE_HOSTNAMES)('offers no choice on the live site, at %s', hostname => {
    expect(canChooseLanguage(hostname)).toBe(false);
  });

  it.each([PREVIEW_HOSTNAME, 'localhost', '127.0.0.1', ''])('offers the choice at %j', hostname => {
    expect(canChooseLanguage(hostname)).toBe(true);
  });
});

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

    it('stays in French whatever a person chose', () => {
      expect(choosePageLanguage({ hostname, browserLanguage: 'en-US', chosenLanguage: 'en' })).toBe(
        'fr'
      );
    });
  });

  it.each<{ chosenLanguage: Language; browserLanguage: unknown }>([
    { chosenLanguage: 'en', browserLanguage: 'fr-FR' },
    { chosenLanguage: 'fr', browserLanguage: 'en-US' },
    { chosenLanguage: 'en', browserLanguage: undefined }
  ])(
    'opens in the language chosen, $chosenLanguage, for a browser in $browserLanguage',
    ({ chosenLanguage, browserLanguage }) => {
      expect(
        choosePageLanguage({ hostname: PREVIEW_HOSTNAME, browserLanguage, chosenLanguage })
      ).toBe(chosenLanguage);
    }
  );

  it('follows the browser without a choice', () => {
    expect(
      choosePageLanguage({
        hostname: PREVIEW_HOSTNAME,
        browserLanguage: 'en-US',
        chosenLanguage: null
      })
    ).toBe('en');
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
