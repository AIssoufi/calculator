import { getDragOffset, isBackdropPress, isDragStart, shouldCloseSheet } from './utils';

describe('getDragOffset', () => {
  it('follows a drag downwards', () => {
    expect(getDragOffset({ startY: 300, currentY: 420 })).toBe(120);
  });

  it('never goes above the place of the sheet', () => {
    expect(getDragOffset({ startY: 300, currentY: 120 })).toBe(0);
  });

  it('gives 0 for a value that is not a number, rather than failing', () => {
    expect(getDragOffset({ startY: Number.NaN, currentY: 420 })).toBe(0);
    expect(getDragOffset({ startY: 0, currentY: Number.POSITIVE_INFINITY })).toBe(0);
  });
});

describe('shouldCloseSheet', () => {
  it('closes from a quarter of the height of the sheet (J71)', () => {
    expect(shouldCloseSheet({ offset: 175, height: 700 })).toBe(true);
    expect(shouldCloseSheet({ offset: 400, height: 700 })).toBe(true);
  });

  it('lets a shorter drag slide back', () => {
    expect(shouldCloseSheet({ offset: 174, height: 700 })).toBe(false);
    expect(shouldCloseSheet({ offset: 0, height: 700 })).toBe(false);
  });

  it('never closes a sheet without height, as before its layout', () => {
    expect(shouldCloseSheet({ offset: 10, height: 0 })).toBe(false);
  });
});

describe('isDragStart', () => {
  /** Selector of the part of the sheet that scrolls, in the tests. */
  const SCROLLER_SELECTOR = '.history__list';

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('drags from the handle or the heading, with the main button or a finger', () => {
    document.body.innerHTML = '<dialog><div class="handle"></div><h2>Historique</h2></dialog>';

    for (const selector of ['.handle', 'h2', 'dialog']) {
      const event = { button: 0, target: document.querySelector(selector) };

      expect(isDragStart({ event, scrollerSelector: SCROLLER_SELECTOR })).toBe(true);
    }
  });

  it('never drags from a control or the part that scrolls, nor with another button', () => {
    document.body.innerHTML =
      '<dialog><button>Fermer</button><input><a href="#x">Lien</a>' +
      '<div class="history__list"><p>Aucun</p></div></dialog>';

    for (const selector of ['button', 'input', 'a', '.history__list p']) {
      const event = { button: 0, target: document.querySelector(selector) };

      expect(isDragStart({ event, scrollerSelector: SCROLLER_SELECTOR })).toBe(false);
    }

    const event = { button: 2, target: document.querySelector('dialog') };

    expect(isDragStart({ event, scrollerSelector: SCROLLER_SELECTOR })).toBe(false);
  });

  it('drags from anywhere but the controls of a sheet without a part that scrolls', () => {
    document.body.innerHTML = '<dialog><button>Fermer</button><p>Texte</p></dialog>';
    const onText = { button: 0, target: document.querySelector('p') };
    const onButton = { button: 0, target: document.querySelector('button') };

    for (const scrollerSelector of [undefined, '', '   ']) {
      expect(isDragStart({ event: onText, scrollerSelector })).toBe(true);
      expect(isDragStart({ event: onButton, scrollerSelector })).toBe(false);
    }
  });

  it('ignores a malformed selector of the part that scrolls, rather than failing', () => {
    document.body.innerHTML = '<dialog><p>Texte</p></dialog>';
    const event = { button: 0, target: document.querySelector('p') };

    expect(isDragStart({ event, scrollerSelector: '[[' })).toBe(true);
  });

  it('drags from a target that is not an element, such as the document or none', () => {
    for (const target of [document, null]) {
      expect(
        isDragStart({ event: { button: 0, target }, scrollerSelector: SCROLLER_SELECTOR })
      ).toBe(true);
    }
  });
});

describe('isBackdropPress', () => {
  it('tells a press above the sheet, on the scrim, from a press on the sheet', () => {
    expect(isBackdropPress({ clientY: 100, sheetTop: 120 })).toBe(true);
    expect(isBackdropPress({ clientY: 120, sheetTop: 120 })).toBe(false);
    expect(isBackdropPress({ clientY: 500, sheetTop: 120 })).toBe(false);
  });
});
