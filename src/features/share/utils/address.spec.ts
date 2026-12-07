import { hasSharedLink } from './address';

describe('hasSharedLink', () => {
  it.each([
    ['the link of the Share mockup', '?c=1250x12%25&n=TVA+facture+Dupont'],
    ['an empty calculation', '?c='],
    ['an unreadable calculation', '?n=TVA&c=abc'],
    ['a query without its ?', 'c=1x2']
  ])('finds a shared calculation in %s', (_case, search) => {
    expect(hasSharedLink(search)).toBe(true);
  });

  it.each([
    ['an empty query', ''],
    ['a note alone', '?n=TVA'],
    ['another parameter', '?calc=1x2'],
    ['undefined', undefined],
    ['a number', 12]
  ])('finds none in %s', (_case, search) => {
    expect(hasSharedLink(search)).toBe(false);
  });
});
