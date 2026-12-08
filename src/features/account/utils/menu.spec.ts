import { getMenuItemIndex, getMenuOpeningFocus } from './menu';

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
