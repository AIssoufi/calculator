import type { PointerEvent as ReactPointerEvent } from 'react';

import { createSheetDragHandler } from './createSheetDragHandler';
import { MOUSE_POINTER_ID } from './testUtils';

/** Top and height of the sheet in the tests, which jsdom does not lay out. */
const SHEET_BOX = Object.freeze({ top: 144, height: 600 });

/** Height of a press on the handle of the sheet. */
const START_Y = 160;

/** Parameters of {@link pointerDown}. */
interface PointerDownParams {
  /** What the press fell on. */
  target: EventTarget | null;
  /** What carries the handler, as React gives it: the sheet, or none once the event is over. */
  currentTarget: EventTarget | null;
  /** Height of the press. */
  clientY?: number;
  /** Button of the press: 0 for the main button or a finger. */
  button?: number;
}

/** Gives the `pointerdown` event that React hands to the handler. */
const pointerDown = ({ target, currentTarget, clientY = START_Y, button = 0 }: PointerDownParams) =>
  ({
    target,
    currentTarget,
    clientY,
    button,
    pointerId: MOUSE_POINTER_ID
  }) as unknown as ReactPointerEvent<HTMLElement>;

/** Puts a sheet in the page, laid out at {@link SHEET_BOX}. */
const appendSheet = () => {
  const sheet = document.createElement('dialog');
  document.body.append(sheet);
  vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: SHEET_BOX.top, width: 390, height: SHEET_BOX.height })
  );

  return sheet;
};

/** Creates the handler of a sheet of the page that scrolls, and gives the gestures on it. */
const setUpDrag = () => {
  const sheet = appendSheet();
  const list = document.createElement('div');
  const button = document.createElement('button');
  list.className = 'history__list';
  sheet.append(list, button);
  const onClose = vi.fn();
  const startDrag = createSheetDragHandler({ onClose, scrollerSelector: '.history__list' });

  const press = ({ target = sheet as Element, clientY = START_Y, button: pressed = 0 } = {}) => {
    startDrag(pointerDown({ target, currentTarget: sheet, clientY, button: pressed }));
  };
  const move = (clientY: number) => {
    sheet.dispatchEvent(new MouseEvent('pointermove', { clientY }));
  };
  const end = (type: 'pointerup' | 'pointercancel') => {
    sheet.dispatchEvent(new MouseEvent(type));
  };

  return { sheet, list, button, onClose, press, move, end };
};

describe('createSheetDragHandler', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('makes the sheet follow a drag downwards, and never rise above its place', () => {
    const { sheet, press, move } = setUpDrag();

    press();
    move(START_Y + 120);

    expect(sheet).toHaveClass('is-dragging');
    expect(sheet.style.transform).toBe('translateY(120px)');

    move(START_Y - 50);

    expect(sheet.style.transform).toBe('translateY(0px)');
  });

  it('closes the sheet released from a quarter of its height, then puts it back in place', () => {
    const { sheet, onClose, press, move, end } = setUpDrag();

    press();
    move(START_Y + SHEET_BOX.height / 4);
    end('pointerup');

    expect(onClose).toHaveBeenCalledOnce();
    expect(sheet).not.toHaveClass('is-dragging');
    expect(sheet.style.transform).toBe('');
  });

  it('lets the sheet slide back after a shorter drag', () => {
    const { sheet, onClose, press, move, end } = setUpDrag();

    press();
    move(START_Y + 100);
    end('pointerup');

    expect(onClose).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');
  });

  it('never closes the sheet after a drag the browser cancels, however long', () => {
    const { sheet, onClose, press, move, end } = setUpDrag();

    press();
    move(START_Y + 400);
    end('pointercancel');

    expect(onClose).not.toHaveBeenCalled();
    expect(sheet).not.toHaveClass('is-dragging');
  });

  it('stops following the pointer once the drag ends', () => {
    const { sheet, onClose, press, move, end } = setUpDrag();

    press();
    end('pointerup');
    move(START_Y + 400);
    end('pointerup');

    expect(sheet.style.transform).toBe('');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('drags nothing from a button, the list, a secondary button or the scrim', () => {
    const { sheet, list, button, press, move } = setUpDrag();

    press({ target: button });
    press({ target: list });
    press({ button: 2 });
    press({ clientY: SHEET_BOX.top - 10 });
    move(START_Y + 200);

    expect(sheet).not.toHaveClass('is-dragging');
    expect(sheet.style.transform).toBe('');
  });

  it('drags from the part that scrolls of a sheet that names none', () => {
    const sheet = appendSheet();
    const list = document.createElement('div');
    list.className = 'history__list';
    sheet.append(list);
    const startDrag = createSheetDragHandler({ onClose: vi.fn() });

    startDrag(pointerDown({ target: list, currentTarget: sheet }));
    sheet.dispatchEvent(new MouseEvent('pointermove', { clientY: START_Y + 40 }));

    expect(sheet.style.transform).toBe('translateY(40px)');
  });

  it('drags the sheet that carries it, so that one handler serves any sheet', () => {
    const onClose = vi.fn();
    const startDrag = createSheetDragHandler({ onClose });
    const pressedSheet = appendSheet();
    const otherSheet = appendSheet();

    startDrag(pointerDown({ target: pressedSheet, currentTarget: pressedSheet }));
    pressedSheet.dispatchEvent(new MouseEvent('pointermove', { clientY: START_Y + 30 }));

    expect(pressedSheet.style.transform).toBe('translateY(30px)');
    expect(otherSheet).not.toHaveClass('is-dragging');
    expect(otherSheet.style.transform).toBe('');
  });

  it('does nothing outside an element, such as once React has released the event', () => {
    const onClose = vi.fn();
    const startDrag = createSheetDragHandler({ onClose });
    const sheet = appendSheet();

    for (const currentTarget of [null, document, window]) {
      expect(() => startDrag(pointerDown({ target: sheet, currentTarget }))).not.toThrow();
    }

    sheet.dispatchEvent(new MouseEvent('pointermove', { clientY: START_Y + SHEET_BOX.height }));
    sheet.dispatchEvent(new MouseEvent('pointerup'));

    expect(sheet).not.toHaveClass('is-dragging');
    expect(sheet.style.transform).toBe('');
    expect(onClose).not.toHaveBeenCalled();
  });
});
