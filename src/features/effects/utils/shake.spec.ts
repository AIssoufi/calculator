import { SHAKE_CYCLES } from '../constants';
import { buildShakeKeyframes, shakeElement } from './shake';

/** Reads the offsets of keyframes, in pixels. */
const toOffsets = (keyframes: Keyframe[]) =>
  keyframes.map(({ transform }) => Number(String(transform).match(/-?[\d.]+/)?.[0]));

describe('buildShakeKeyframes', () => {
  it('moves left then right three times, from rest back to rest', () => {
    const keyframes = buildShakeKeyframes({ distance: 6 });

    expect(SHAKE_CYCLES).toBe(3);
    expect(toOffsets(keyframes)).toEqual([0, -6, 6, -6, 6, -6, 6, 0]);
    expect(keyframes[1]).toEqual({ transform: 'translateX(-6px)' });
  });

  it('makes as many moves as asked, whole ones only', () => {
    expect(toOffsets(buildShakeKeyframes({ distance: 2, cycles: 1.9 }))).toEqual([0, -2, 2, 0]);
  });

  it.each([
    [0, 3],
    [-6, 3],
    [Number.NaN, 3],
    [Number.POSITIVE_INFINITY, 3],
    [6, 0],
    [6, 0.5]
  ])('builds no shake for a distance of %d and %d cycles', (distance, cycles) => {
    expect(buildShakeKeyframes({ distance, cycles })).toEqual([]);
  });
});

describe('shakeElement', () => {
  it('animates the element over the duration given', () => {
    const element = document.createElement('div');
    const animate = vi.fn();

    element.animate = animate;

    expect(shakeElement({ element, distance: 6, duration: 240 })).toBe(true);
    expect(animate).toHaveBeenCalledWith(buildShakeKeyframes({ distance: 6 }), { duration: 240 });
  });

  it('does nothing where the browser cannot animate, as in jsdom', () => {
    const element = document.createElement('div');

    expect(typeof element.animate).not.toBe('function');
    expect(shakeElement({ element, distance: 6, duration: 240 })).toBe(false);
  });

  it.each([
    [0, 240],
    [6, 0],
    [6, Number.NaN]
  ])('does nothing for a distance of %d over %d ms', (distance, duration) => {
    const element = document.createElement('div');
    const animate = vi.fn();

    element.animate = animate;

    expect(shakeElement({ element, distance, duration })).toBe(false);
    expect(animate).not.toHaveBeenCalled();
  });
});
