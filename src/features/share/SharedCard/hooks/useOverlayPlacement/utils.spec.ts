import { getOverlayTop } from './utils';

/** The header of a phone in portrait, from the padding of the page down to 64px. */
const PHONE_HEADER = { top: 8, bottom: 64 };

/** The header of a laptop window and of landscape, 44px high. */
const LOW_HEADER = { top: 8, bottom: 52 };

/** Height of the card with its buttons on one line, and on two. */
const CARD_HEIGHT = 174;
const WRAPPED_CARD_HEIGHT = 226;

/** `space-2`, the room between the card and the header, and the card and the keys. */
const GAP = 8;

/** The screen and the keys of a phone of 375 × 667, the keys 16px under the screen. */
const SMALL_PHONE_SCREEN = { top: 72, bottom: 231 };
const SMALL_PHONE_KEYS = { top: 247, bottom: 611 };

/** A phone in landscape of 844 × 390, the keys beside the screen. */
const LANDSCAPE_SCREEN = { top: 52, bottom: 294 };
const LANDSCAPE_KEYS = { top: 8, bottom: 382 };

/** A screen 6px lower than the card, whose bottom leaves the card under the header of a phone. */
const SHORT_SCREEN = { top: 72, bottom: 240 };

describe('getOverlayTop', () => {
  it('lays the card at the top of a screen higher than it (390 × 820)', () => {
    expect(
      getOverlayTop({
        screen: { top: 72, bottom: 384 },
        header: PHONE_HEADER,
        keys: { top: 400, bottom: 812 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(72);
  });

  it.each([
    ['844 × 390', { top: 52, bottom: 294 }, { top: 192, bottom: 214 }, CARD_HEIGHT, 8],
    ['896 × 414', { top: 52, bottom: 318 }, { top: 216, bottom: 238 }, CARD_HEIGHT, 8],
    ['932 × 430', { top: 52, bottom: 378 }, { top: 276, bottom: 298 }, CARD_HEIGHT, 60],
    ['640 × 400', { top: 52, bottom: 304 }, { top: 202, bottom: 224 }, WRAPPED_CARD_HEIGHT, 8],
    ['568 × 320', { top: 60, bottom: 208 }, { top: 106, bottom: 128 }, WRAPPED_CARD_HEIGHT, 8]
  ])(
    'leaves the expression clear, the keys beside the screen (landscape, %s)',
    (_name, screen, expression, cardHeight, expectedTop) => {
      expect(
        getOverlayTop({
          screen,
          header: LOW_HEADER,
          keys: LANDSCAPE_KEYS,
          expression,
          cardHeight,
          gap: GAP
        })
      ).toBe(expectedTop);
    }
  );

  it('stays under the header in landscape when it ends space-2 above the expression', () => {
    const top = LOW_HEADER.bottom + GAP + CARD_HEIGHT + GAP;

    expect(
      getOverlayTop({
        screen: LANDSCAPE_SCREEN,
        header: LOW_HEADER,
        keys: LANDSCAPE_KEYS,
        expression: { top, bottom: top + 22 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(LOW_HEADER.bottom + GAP);
  });

  it('starts at the top of the header in landscape when it would cover a pixel of it', () => {
    const top = LOW_HEADER.bottom + CARD_HEIGHT + GAP - 1;

    expect(
      getOverlayTop({
        screen: LANDSCAPE_SCREEN,
        header: LOW_HEADER,
        keys: LANDSCAPE_KEYS,
        expression: { top, bottom: top + 22 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(LOW_HEADER.top);
  });

  it('leaves clear the place of an empty expression, which has no height', () => {
    expect(
      getOverlayTop({
        screen: LANDSCAPE_SCREEN,
        header: LOW_HEADER,
        keys: LANDSCAPE_KEYS,
        expression: { top: 214, bottom: 214 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(LOW_HEADER.top);
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is not measured', { top: Number.NaN, bottom: Number.NaN }]
  ])('ends with the screen in landscape when the expression %s', (_name, expression) => {
    expect(
      getOverlayTop({
        screen: LANDSCAPE_SCREEN,
        header: LOW_HEADER,
        keys: LANDSCAPE_KEYS,
        expression,
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(LOW_HEADER.bottom + GAP);
  });

  it('covers the expression in portrait, where the keys sit under the screen', () => {
    expect(
      getOverlayTop({
        screen: { top: 72, bottom: 384 },
        header: PHONE_HEADER,
        keys: { top: 400, bottom: 812 },
        expression: { top: 200, bottom: 222 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(72);
  });

  it('ends the card space-2 above the keys when it is higher than the screen (375 × 667)', () => {
    expect(
      getOverlayTop({
        screen: SMALL_PHONE_SCREEN,
        header: PHONE_HEADER,
        keys: SMALL_PHONE_KEYS,
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(SMALL_PHONE_KEYS.top - GAP - CARD_HEIGHT);
  });

  it('ends the card with the screen without the keys', () => {
    expect(
      getOverlayTop({
        screen: SHORT_SCREEN,
        header: PHONE_HEADER,
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(SHORT_SCREEN.bottom - CARD_HEIGHT);
  });

  it('ends the card with the screen when the keys are not measured', () => {
    expect(
      getOverlayTop({
        screen: SHORT_SCREEN,
        header: PHONE_HEADER,
        keys: { top: Number.NaN, bottom: Number.NaN },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(SHORT_SCREEN.bottom - CARD_HEIGHT);
  });

  it('never ends the card above the bottom of the screen, the keys right under it', () => {
    expect(
      getOverlayTop({
        screen: SHORT_SCREEN,
        header: PHONE_HEADER,
        keys: { top: 244, bottom: 608 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(SHORT_SCREEN.bottom - CARD_HEIGHT);
  });

  it('starts at the top of the header when it rises over it (1280 × 633)', () => {
    expect(
      getOverlayTop({
        screen: { top: 68, bottom: 190 },
        header: LOW_HEADER,
        keys: { top: 206, bottom: 582 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(LOW_HEADER.top);
  });

  it('stays under the header when it ends space-2 above the keys right at its bottom', () => {
    expect(
      getOverlayTop({
        screen: SMALL_PHONE_SCREEN,
        header: PHONE_HEADER,
        keys: { top: PHONE_HEADER.bottom + CARD_HEIGHT + GAP, bottom: 600 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(PHONE_HEADER.bottom);
  });

  it('starts at the top of the header when it would cover a single pixel of it', () => {
    expect(
      getOverlayTop({
        screen: SMALL_PHONE_SCREEN,
        header: PHONE_HEADER,
        keys: { top: PHONE_HEADER.bottom + CARD_HEIGHT + GAP - 1, bottom: 600 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(PHONE_HEADER.top);
  });

  it('never rises above the top of the header, though it covers the keys (320 × 568)', () => {
    expect(
      getOverlayTop({
        screen: { top: 72, bottom: 174 },
        header: PHONE_HEADER,
        keys: { top: 190, bottom: 558 },
        cardHeight: WRAPPED_CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(PHONE_HEADER.top);
  });

  it('lays the card at the top of the screen when it fills the room down to the keys', () => {
    expect(
      getOverlayTop({
        screen: SMALL_PHONE_SCREEN,
        header: PHONE_HEADER,
        keys: { top: 72 + CARD_HEIGHT + GAP, bottom: 600 },
        cardHeight: CARD_HEIGHT,
        gap: GAP
      })
    ).toBe(72);
  });

  it('lays a card of no height at the top of the screen', () => {
    expect(
      getOverlayTop({
        screen: { top: 72, bottom: 384 },
        header: PHONE_HEADER,
        cardHeight: 0,
        gap: GAP
      })
    ).toBe(72);
  });

  it('keeps no room under the header nor above the keys when the gap is not a number', () => {
    expect(
      getOverlayTop({
        screen: { top: 52, bottom: 338 },
        header: LOW_HEADER,
        cardHeight: CARD_HEIGHT,
        gap: Number.NaN
      })
    ).toBe(52);
    expect(
      getOverlayTop({
        screen: { top: 68, bottom: 190 },
        header: LOW_HEADER,
        keys: { top: 240, bottom: 616 },
        cardHeight: CARD_HEIGHT,
        gap: Number.NaN
      })
    ).toBe(240 - CARD_HEIGHT);
  });

  it.each([
    ['a screen without a top', { top: Number.NaN, bottom: 384 }, PHONE_HEADER, CARD_HEIGHT],
    ['a screen without a bottom', { top: 72, bottom: Infinity }, PHONE_HEADER, CARD_HEIGHT],
    [
      'a header without a top',
      { top: 72, bottom: 384 },
      { top: Number.NaN, bottom: 64 },
      CARD_HEIGHT
    ],
    ['a card without a height', { top: 72, bottom: 384 }, PHONE_HEADER, Number.NaN],
    ['a card of a negative height', { top: 72, bottom: 384 }, PHONE_HEADER, -1]
  ])('gives null for %s', (_name, screen, header, cardHeight) => {
    expect(getOverlayTop({ screen, header, cardHeight, gap: GAP })).toBeNull();
  });
});
