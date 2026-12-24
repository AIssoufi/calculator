import { isRepeatPress, readPress, type Press } from './utils';

/** Adds the HTML to the page and gives the element with the id `target`. */
const addTarget = (html: string) => {
  document.body.innerHTML = html;

  return document.querySelector('#target') as Element;
};

/** Reads the press of a click dispatched on the element. */
const pressOn = (element: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent('click', { bubbles: true, detail: 1, ...init });
  element.dispatchEvent(event);

  return readPress(event);
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('readPress', () => {
  it('gives the place and the time of the press', () => {
    const target = addTarget('<button id="target">1</button>');

    const press = pressOn(target, { clientX: 30, clientY: 40 });

    expect(press).toMatchObject({ x: 30, y: 40, element: target });
    expect(press.time).toBeGreaterThan(0);
  });

  it.each([
    ['the button around an icon', '<dialog><button><svg id="target"></svg></button></dialog>'],
    ['the link around a text', '<a href="/x"><span id="target">Dépôt</span></a>'],
    ['the dialog around a text', '<dialog><p id="target">Texte</p></dialog>'],
    ['the dialog itself, pressed on its backdrop', '<dialog id="target"></dialog>']
  ])('gives %s', (_case, html) => {
    const target = addTarget(html);

    expect(pressOn(target).element).toBe(target.closest('button, a, dialog'));
    expect(pressOn(target).element).not.toBeNull();
  });

  it('gives no element for a press on the page, nor for a target that is no element', () => {
    expect(pressOn(addTarget('<p id="target">Texte</p>')).element).toBeNull();
    expect(readPress(new MouseEvent('click')).element).toBeNull();
  });
});

describe('isRepeatPress', () => {
  /** A press on a button that has left the page. */
  const createPress = (values: Partial<Press> = {}): Press => ({
    time: 1000,
    x: 100,
    y: 100,
    element: document.createElement('button'),
    ...values
  });

  it('is true at once at the same place, once the button has left the page', () => {
    expect(isRepeatPress({ press: createPress(), previousPress: createPress() })).toBe(true);
  });

  it.each([
    [1499, true],
    [1500, false],
    [1501, false]
  ])('at %i ms after a press at 1000 ms, is %s', (time, expected) => {
    expect(isRepeatPress({ press: createPress({ time }), previousPress: createPress() })).toBe(
      expected
    );
  });

  it.each([
    [124, 100, true],
    [76, 100, true],
    [100, 124, true],
    [125, 100, false],
    [100, 75, false],
    // 17 px on each axis is 24.04 px away, 16 px is 22.6 px away.
    [116, 116, true],
    [117, 117, false]
  ])('at %i, %i after a press at 100, 100, is %s', (x, y, expected) => {
    expect(isRepeatPress({ press: createPress({ x, y }), previousPress: createPress() })).toBe(
      expected
    );
  });

  it('is true once the button is hidden, and false while it shows', () => {
    const element = document.createElement('button');
    document.body.append(element);
    const presses = { press: createPress(), previousPress: createPress({ element }) };

    expect(isRepeatPress(presses)).toBe(false);

    vi.spyOn(element, 'getClientRects').mockReturnValue([] as unknown as DOMRectList);

    expect(isRepeatPress(presses)).toBe(true);
  });

  it('is false for the first press, and after a press that touched nothing', () => {
    expect(isRepeatPress({ press: createPress() })).toBe(false);
    expect(isRepeatPress({ press: createPress(), previousPress: null })).toBe(false);
    expect(
      isRepeatPress({ press: createPress(), previousPress: createPress({ element: null }) })
    ).toBe(false);
  });

  describe('in a dialog', () => {
    /**
     * Shows a button that opens a sheet, and the sheet with two buttons and a window opened from it.
     * jsdom does no layout: each element has a box, as on the screen.
     */
    const setup = () => {
      document.body.innerHTML = `
        <button id="opener"><svg id="icon"></svg></button>
        <dialog id="sheet" open>
          <button id="first">Son</button>
          <button id="second">Vibration</button>
          <dialog id="window" open><button id="confirm">Importer</button></dialog>
        </dialog>`;
      vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
        new DOMRect(0, 0, 10, 10)
      ] as unknown as DOMRectList);

      return (id: string) => document.querySelector<HTMLElement>(`#${id}`);
    };

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each([
      ['the backdrop of the sheet that has just opened', 'opener', 'sheet'],
      ['a button of the sheet that has just opened', 'opener', 'first'],
      ['the backdrop of a window opened from the sheet', 'first', 'window'],
      ['a button of a window opened from the sheet', 'first', 'confirm'],
      ['a window opened from the text of the sheet', 'sheet', 'confirm']
    ])('is true on %s', (_case, previous, current) => {
      const get = setup();

      expect(
        isRepeatPress({
          press: createPress({ time: 1350, element: get(current) }),
          previousPress: createPress({ element: get(previous) })
        })
      ).toBe(true);
    });

    it('is true in a dialog that opened after a press on nothing that can be pressed', () => {
      const get = setup();

      expect(
        isRepeatPress({
          press: createPress({ element: get('sheet') }),
          previousPress: createPress({ element: null })
        })
      ).toBe(true);
    });

    it.each([
      ['500 ms after', { time: 1500 }],
      ['more than 24 px away', { x: 125 }]
    ])('is false on the backdrop %s', (_case, values) => {
      const get = setup();

      expect(
        isRepeatPress({
          press: createPress({ ...values, element: get('sheet') }),
          previousPress: createPress({ element: get('opener') })
        })
      ).toBe(false);
    });

    it.each([
      ['the same button', 'first', 'first'],
      ['two buttons', 'first', 'second'],
      ['a button then the backdrop', 'first', 'sheet'],
      ['the backdrop then a button', 'sheet', 'first'],
      ['the backdrop twice', 'sheet', 'sheet'],
      ['the window then the sheet around it, both open', 'confirm', 'first']
    ])('is false for two presses in the same open dialog, on %s', (_case, previous, current) => {
      const get = setup();

      expect(
        isRepeatPress({
          press: createPress({ element: get(current) }),
          previousPress: createPress({ element: get(previous) })
        })
      ).toBe(false);
    });

    it('is false on the first press of the page', () => {
      expect(isRepeatPress({ press: createPress({ element: setup()('sheet') }) })).toBe(false);
    });
  });
});
