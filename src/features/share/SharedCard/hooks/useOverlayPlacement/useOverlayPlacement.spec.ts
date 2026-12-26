import { renderHook } from '@testing-library/react';

import { CARD_TOP_PROPERTY, OVER_HEADER_ATTRIBUTE } from './constants';
import { useOverlayPlacement } from './useOverlayPlacement';

/** A box of the page, as `getBoundingClientRect` gives it. */
interface Box {
  top: number;
  height: number;
}

/** Options of {@link renderPage}. */
interface RenderPageOptions {
  /** Whether the styles lay the card above the body rather than over the screen. */
  isAbove?: boolean;
  /** Whether the page has its header. */
  hasHeader?: boolean;
  /** Whether the keypad is in the landmark. */
  hasKeys?: boolean;
  /** Whether the card shows. */
  isShown?: boolean;
  /** The box of the screen. @default { top: 68, height: 122 } */
  screenBox?: Box;
  /** The box of the keys. @default { top: 206, height: 376 } */
  keysBox?: Box;
  /** The box of the expression, in the screen. @default { top: 84, height: 22 } */
  expressionBox?: Box;
}

/** The screen and the keys of a laptop window of 1280 × 633. */
const LAPTOP_SCREEN_BOX = { top: 68, height: 122 };
const LAPTOP_KEYS_BOX = { top: 206, height: 376 };
const LAPTOP_EXPRESSION_BOX = { top: 84, height: 22 };

/** The screen, the keys beside it and the expression of a wide phone in landscape, 932 × 430. */
const LANDSCAPE_PAGE = {
  screenBox: { top: 52, height: 326 },
  keysBox: { top: 8, height: 414 },
  expressionBox: { top: 276, height: 22 }
};

/** The expression of a phone of 844 × 390, too high for the card to stay under the header. */
const HIGH_EXPRESSION_BOX = { top: 192, height: 22 };

/** A screen of 162px, from 68 to 230, which leaves the card under the header. */
const TALL_SCREEN_BOX = { top: 68, height: 162 };

/** Gives an element of the page the box that the layout would give it. */
const setBox = ({ element, box }: { element: Element; box: Box }) => {
  element.getBoundingClientRect = () => new DOMRect(0, box.top, 0, box.height);
};

/** A ResizeObserver whose callbacks the test calls, since jsdom has none. */
const createResizeObserverStub = () => {
  const callbacks: (() => void)[] = [];
  const observe = vi.fn();
  const disconnect = vi.fn();
  const ResizeObserverStub = vi.fn(function ResizeObserver(callback: () => void) {
    callbacks.push(callback);

    return { observe, disconnect, unobserve: vi.fn() };
  });

  return { ResizeObserverStub, callbacks, observe, disconnect };
};

/**
 * Lays out the page of a laptop window of 1280 × 633: the header from 8 to 52, the main landmark
 * from 52, its screen from 68 to 190 unless `screenBox`, its expression from 84 unless
 * `expressionBox`, its keys from 206 unless `keysBox`, and the card, 174px high, over the page
 * unless `isAbove`.
 */
const renderPage = ({
  isAbove = false,
  hasHeader = true,
  hasKeys = true,
  isShown = true,
  screenBox = LAPTOP_SCREEN_BOX,
  keysBox = LAPTOP_KEYS_BOX,
  expressionBox = LAPTOP_EXPRESSION_BOX
}: RenderPageOptions = {}) => {
  document.body.innerHTML = `
    <div class="app">
      ${hasHeader ? '<header class="header"></header>' : ''}
      <main>
        <section></section>
        <div class="e-screen"><div class="e-screen__expr"></div></div>
        ${hasKeys ? '<div class="e-keys"></div>' : ''}
      </main>
    </div>`;

  const card = document.querySelector('section') as HTMLElement;
  const landmark = document.querySelector('main') as HTMLElement;
  const screen = document.querySelector('.e-screen') as HTMLElement;
  const expression = document.querySelector('.e-screen__expr') as HTMLElement;
  const keys = document.querySelector('.e-keys');
  const header = document.querySelector('header');

  card.style.position = isAbove ? 'static' : 'absolute';
  card.style.setProperty('--space-2', '8px');
  setBox({ element: card, box: { top: 0, height: 174 } });
  setBox({ element: landmark, box: { top: 52, height: 538 } });
  setBox({ element: screen, box: screenBox });
  setBox({ element: expression, box: expressionBox });

  if (keys) {
    setBox({ element: keys, box: keysBox });
  }

  if (header) {
    setBox({ element: header, box: { top: 8, height: 44 } });
  }

  const hook = renderHook(
    ({ isCardShown }) => useOverlayPlacement({ cardRef: { current: card }, isShown: isCardShown }),
    { initialProps: { isCardShown: isShown } }
  );

  return { card, screen, expression, keys, ...hook };
};

/** Reads the place that the hook gives the card. */
const readTop = (card: HTMLElement) => card.style.getPropertyValue(CARD_TOP_PROPERTY);

/** Whether the hook marks the card as risen over the header. */
const isMarkedOverHeader = (card: HTMLElement) => card.hasAttribute(OVER_HEADER_ATTRIBUTE);

describe('useOverlayPlacement', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('starts the card at the top of the header when it rises over it, and marks it', () => {
    const { card } = renderPage();

    // Space-2 above the keys, the card would start at 24, over the header: it starts at 8, the
    // landmark from 52.
    expect(readTop(card)).toBe('-44px');
    expect(isMarkedOverHeader(card)).toBe(true);
  });

  it('ends the card space-2 above the keys, under the header, without marking it', () => {
    const { card } = renderPage({
      screenBox: TALL_SCREEN_BOX,
      keysBox: { top: 246, height: 376 }
    });

    // The card from 64 to 238, the landmark from 52.
    expect(readTop(card)).toBe('12px');
    expect(isMarkedOverHeader(card)).toBe(false);
  });

  it('ends the card with the screen without the keys', () => {
    const { card } = renderPage({ hasKeys: false, screenBox: TALL_SCREEN_BOX });

    // The card from 56 to 230, the landmark from 52.
    expect(readTop(card)).toBe('4px');
  });

  it('keeps the card under the header in landscape, clear of the expression', () => {
    const { card } = renderPage(LANDSCAPE_PAGE);

    // The card from 60 to 234, the landmark from 52.
    expect(readTop(card)).toBe('8px');
    expect(isMarkedOverHeader(card)).toBe(false);
  });

  it('starts the card at the top of the header in landscape rather than on the expression', () => {
    const { card } = renderPage({ ...LANDSCAPE_PAGE, expressionBox: HIGH_EXPRESSION_BOX });

    expect(readTop(card)).toBe('-44px');
    expect(isMarkedOverHeader(card)).toBe(true);
  });

  it('never watches the expression, and reads it again once the window changes size', () => {
    const { ResizeObserverStub, observe } = createResizeObserverStub();

    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    const { card, expression } = renderPage(LANDSCAPE_PAGE);

    setBox({ element: expression, box: HIGH_EXPRESSION_BOX });

    expect(observe).not.toHaveBeenCalledWith(expression);
    expect(readTop(card), 'the card while typing').toBe('8px');

    window.dispatchEvent(new Event('resize'));

    expect(readTop(card), 'the card after a resize').toBe('-44px');
  });

  it('follows the window when it changes size, and unmarks the card under the header', () => {
    const { card, screen, keys } = renderPage();

    setBox({ element: screen, box: { top: 147, height: 300 } });
    setBox({ element: keys as Element, box: { top: 463, height: 376 } });
    window.dispatchEvent(new Event('resize'));

    expect(readTop(card)).toBe('95px');
    expect(isMarkedOverHeader(card)).toBe(false);
  });

  it('watches the card, the landmark, the screen and the keys, and places the card again', () => {
    const { ResizeObserverStub, callbacks, observe } = createResizeObserverStub();

    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    const { card, screen, keys } = renderPage();

    expect(observe).toHaveBeenCalledTimes(4);
    expect(observe).toHaveBeenCalledWith(card);
    expect(observe).toHaveBeenCalledWith(screen);
    expect(observe).toHaveBeenCalledWith(keys);

    setBox({ element: screen, box: { top: 147, height: 300 } });
    setBox({ element: keys as Element, box: { top: 463, height: 376 } });
    callbacks[0]();

    expect(readTop(card)).toBe('95px');
  });

  it('removes its place where the card sits above the body', () => {
    const { card } = renderPage({ isAbove: true });

    expect(readTop(card)).toBe('');
  });

  it('removes its place and its mark once the window lays the card above the body', () => {
    const { card } = renderPage();

    card.style.position = 'static';
    window.dispatchEvent(new Event('resize'));

    expect(readTop(card)).toBe('');
    expect(isMarkedOverHeader(card)).toBe(false);
  });

  it('does nothing while the card does not show', () => {
    const { card } = renderPage({ isShown: false });

    expect(readTop(card)).toBe('');
  });

  it('stops following the page once the card closes, and removes its mark', () => {
    const { ResizeObserverStub, disconnect } = createResizeObserverStub();

    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    const { card, screen, rerender } = renderPage();

    rerender({ isCardShown: false });
    setBox({ element: screen, box: { top: 147, height: 300 } });
    window.dispatchEvent(new Event('resize'));

    expect(disconnect).toHaveBeenCalledOnce();
    expect(readTop(card)).toBe('-44px');
    expect(isMarkedOverHeader(card)).toBe(false);
  });

  it('does nothing without the header of the page', () => {
    const { card } = renderPage({ hasHeader: false });

    expect(readTop(card)).toBe('');
  });

  it('does nothing without a card', () => {
    expect(() =>
      renderHook(() => useOverlayPlacement({ cardRef: { current: null } }))
    ).not.toThrow();
  });

  it('stops following the window once unmounted, and removes its mark', () => {
    const { card, screen, unmount } = renderPage();

    unmount();
    setBox({ element: screen, box: { top: 147, height: 300 } });
    window.dispatchEvent(new Event('resize'));

    expect(readTop(card)).toBe('-44px');
    expect(isMarkedOverHeader(card)).toBe(false);
  });
});
