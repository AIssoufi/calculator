import { HYPATIE, PYTHAGORE } from '../../../constants';
import { placeDemoCursor } from './utils';

const CALC_BOX = { left: 100, top: 50, width: 400, height: 600 };
const SCREEN_BOX = { left: 124, top: 74, width: 352, height: 164 };
const KEY_BOX = { left: 124, top: 254, width: 80, height: 72 };

describe('placeDemoCursor', () => {
  it('points just past the middle of the key that the person presses', () => {
    expect(
      placeDemoCursor({
        personId: PYTHAGORE.id,
        calcBox: CALC_BOX,
        screenBox: SCREEN_BOX,
        keyBox: KEY_BOX
      })
    ).toEqual({ x: (124 + 44 - 100) / 400, y: (254 + 36 - 50) / 600 });
  });

  it.each([
    { height: 57, pointTop: 28.5, place: 'in the middle of a key that is high enough' },
    { height: 56, pointTop: 28, place: 'in the middle of the lowest of these keys' },
    { height: 55, pointTop: 27, place: 'above the middle of a lower key' },
    { height: 40, pointTop: 12, place: 'above the middle of the lowest key' }
  ])('points $place, $height px high', ({ height, pointTop }) => {
    const position = placeDemoCursor({
      personId: PYTHAGORE.id,
      calcBox: CALC_BOX,
      screenBox: SCREEN_BOX,
      keyBox: { ...KEY_BOX, height }
    });

    expect(position?.y).toBeCloseTo((KEY_BOX.top + pointTop - CALC_BOX.top) / CALC_BOX.height);
  });

  it('rests each person at a place of their own on the screen', () => {
    const boxes = { calcBox: CALC_BOX, screenBox: SCREEN_BOX, keyBox: null };

    expect(placeDemoCursor({ ...boxes, personId: PYTHAGORE.id })).toEqual({
      x: (124 + 20 - 100) / 400,
      y: (74 + 62 - 50) / 600
    });
    expect(placeDemoCursor({ ...boxes, personId: HYPATIE.id })).toEqual({
      x: (124 + 96 - 100) / 400,
      y: (74 + 104 - 50) / 600
    });
  });

  it('gives no place to a stranger, nor on a body without a size', () => {
    const boxes = { calcBox: CALC_BOX, screenBox: SCREEN_BOX, keyBox: null };
    const noBox = { left: 0, top: 0, width: 0, height: 0 };

    expect(placeDemoCursor({ ...boxes, personId: 'stranger' })).toBeNull();
    expect(placeDemoCursor({ ...boxes, personId: PYTHAGORE.id, calcBox: noBox })).toBeNull();
  });
});
