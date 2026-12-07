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
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('drags from the handle or the heading, with the main button or a finger', () => {
    document.body.innerHTML = '<dialog><div class="handle"></div><h2>Historique</h2></dialog>';

    for (const selector of ['.handle', 'h2', 'dialog']) {
      const target = document.querySelector(selector);

      expect(isDragStart({ button: 0, target })).toBe(true);
    }
  });

  it('never drags from a control or the list, which scrolls, nor with another button', () => {
    document.body.innerHTML =
      '<dialog><button>Fermer</button><input>' +
      '<div class="history__list"><p>Aucun</p></div></dialog>';

    for (const selector of ['button', 'input', '.history__list p']) {
      const target = document.querySelector(selector);

      expect(isDragStart({ button: 0, target })).toBe(false);
    }

    expect(isDragStart({ button: 2, target: document.querySelector('dialog') })).toBe(false);
  });

  it('drags from a target that is not an element, such as the document', () => {
    expect(isDragStart({ button: 0, target: document })).toBe(true);
  });
});

describe('isBackdropPress', () => {
  it('tells a press above the sheet, on the scrim, from a press on the sheet', () => {
    expect(isBackdropPress({ clientY: 100, sheetTop: 120 })).toBe(true);
    expect(isBackdropPress({ clientY: 120, sheetTop: 120 })).toBe(false);
    expect(isBackdropPress({ clientY: 500, sheetTop: 120 })).toBe(false);
  });
});
