import { getMenuItemIndex, getMenuOpeningFocus, isMenuCovered } from './menu';

describe('getMenuItemIndex', () => {
  it.each([
    ['ArrowDown', 0, 1],
    ['ArrowDown', 1, 2],
    ['ArrowDown', 2, 0],
    ['ArrowUp', 2, 1],
    ['ArrowUp', 0, 2],
    ['Home', 2, 0],
    ['End', 0, 2]
  ])('moves %s from item %i to item %i of three', (key, current, next) => {
    expect(getMenuItemIndex({ key, current, count: 3 })).toBe(next);
  });

  it.each([
    ['ArrowDown', 0],
    ['ArrowUp', 2],
    ['Home', 0],
    ['End', 2]
  ])('moves %s from outside the menu to item %i', (key, next) => {
    expect(getMenuItemIndex({ key, current: -1, count: 3 })).toBe(next);
    expect(getMenuItemIndex({ key, current: 7, count: 3 })).toBe(next);
    expect(getMenuItemIndex({ key, current: Number.NaN, count: 3 })).toBe(next);
  });

  it('stays on the only item', () => {
    expect(getMenuItemIndex({ key: 'ArrowDown', current: 0, count: 1 })).toBe(0);
    expect(getMenuItemIndex({ key: 'ArrowUp', current: 0, count: 1 })).toBe(0);
  });

  it.each(['Enter', ' ', 'Tab', 'a', 'Escape', ''])('ignores the key %j', key => {
    expect(getMenuItemIndex({ key, current: 0, count: 3 })).toBeNull();
  });

  it.each([0, -1, Number.NaN, 1.5])('moves nowhere in a menu of %d items', count => {
    expect(getMenuItemIndex({ key: 'ArrowDown', current: 0, count })).toBeNull();
  });
});

describe('getMenuOpeningFocus', () => {
  it('opens on the first item with ArrowDown, on the last with ArrowUp', () => {
    expect(getMenuOpeningFocus('ArrowDown')).toBe('first');
    expect(getMenuOpeningFocus('ArrowUp')).toBe('last');
  });

  it.each(['Enter', ' ', 'Escape', 'toString', '__proto__', ''])('ignores the key %j', key => {
    expect(getMenuOpeningFocus(key)).toBeNull();
  });
});

describe('isMenuCovered', () => {
  const MENU = '<div id="container"><div role="menu"></div></div>';

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each([
    ['no dialog', MENU, false],
    ['a closed menu and no dialog', '<div id="container"></div>', false],
    ['a closed dialog', `${MENU}<dialog></dialog>`, false],
    ['an open dialog beside the menu', `${MENU}<dialog open></dialog>`, true],
    ['the open dialog that holds the menu', `<dialog open>${MENU}</dialog>`, false],
    [
      'an open dialog above the one that holds the menu',
      `<dialog open>${MENU}</dialog><dialog open></dialog>`,
      true
    ]
  ])('with %s', (_name, html, expected) => {
    document.body.innerHTML = html;

    expect(isMenuCovered(document.getElementById('container'))).toBe(expected);
  });

  it.each([null, undefined, 'dialog', 0])('covers nothing that is not an element: %j', value => {
    document.body.innerHTML = '<dialog open></dialog>';

    expect(isMenuCovered(value)).toBe(false);
  });
});
