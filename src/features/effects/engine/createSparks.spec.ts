import { EFFECTS_INTENSITIES } from '../constants';
import {
  createSequence,
  createTestCanvas,
  createTestTokens,
  stubAnimationFrames,
  stubMatchMedia
} from '../testUtils';
import { REFERENCE_FRAME_MS } from './constants';
import { createSparks } from './createSparks';

const TOKENS = createTestTokens();
const PHONE = { width: 390, height: 844 };
const LANDSCAPE_PHONE = { width: 844, height: 390 };
const TABLET = { width: 768, height: 1024 };
const DESKTOP = { width: 1440, height: 900 };
const RANDOM = createSequence([0.1, 0.4, 0.7, 0.95, 0.25, 0.55]);

/** Creates an engine on a canvas of a size, with the system setting of the motion given. */
const setup = ({
  size = PHONE,
  isReducedMotion = false,
  intensity,
  hasAdaptiveFrameRate
}: {
  size?: { width: number; height: number };
  isReducedMotion?: boolean;
  intensity?: number;
  hasAdaptiveFrameRate?: boolean;
} = {}) => {
  const frames = stubAnimationFrames();
  const motionQuery = stubMatchMedia(isReducedMotion);
  const { canvas, context } = createTestCanvas(size);
  const sparks = createSparks({
    canvas,
    tokens: TOKENS,
    intensity,
    hasAdaptiveFrameRate,
    random: RANDOM
  });

  return { frames, motionQuery, canvas, context, sparks };
};

/** Number of points drawn by the last frames: each point fills a halo and a dot. */
const countDrawnPoints = (context: ReturnType<typeof setup>['context']) =>
  context.callsOf('fill').length / 2;

/** Sets whether the document is hidden, as a change of tab does. */
const setHidden = (isHidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: isHidden });
  document.dispatchEvent(new Event('visibilitychange'));
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1 });
});

describe('createSparks', () => {
  describe('canvas', () => {
    it('sizes the canvas to its box, at the density of pixels of the screen', () => {
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 });

      const { canvas, context } = setup();

      expect([canvas.width, canvas.height]).toEqual([585, 1266]);
      expect(context.callsOf('setTransform')[0].args).toEqual([1.5, 0, 0, 1.5, 0, 0]);
    });

    it('limits the density of pixels to `particle-max-dpr`', () => {
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 3 });

      const { canvas } = setup();

      expect(TOKENS.maxPixelRatio).toBe(2);
      expect([canvas.width, canvas.height]).toEqual([780, 1688]);
    });

    it('sizes the canvas again when the window changes size', () => {
      const { canvas } = setup();

      vi.mocked(canvas.getBoundingClientRect).mockReturnValue(DOMRect.fromRect(DESKTOP));
      window.dispatchEvent(new Event('resize'));

      expect([canvas.width, canvas.height]).toEqual([1440, 900]);
    });

    it('gives an engine that does nothing when the canvas has no 2D context', () => {
      stubAnimationFrames();

      const canvas = document.createElement('canvas');

      vi.spyOn(canvas, 'getContext').mockReturnValue(null);

      const sparks = createSparks({ canvas, tokens: TOKENS });

      expect(sparks.intensity).toBe(0);
      expect(() => {
        sparks.burst({ x: 0, y: 0 });
        sparks.ambient();
        sparks.setIntensity(1);
        sparks.destroy();
      }).not.toThrow();
    });
  });

  describe('intensity', () => {
    it('plays at full intensity when the system does not ask for less motion', () => {
      expect(setup().sparks.intensity).toBe(EFFECTS_INTENSITIES.full);
    });

    it('plays nothing when the system asks for less motion', () => {
      const { sparks, frames } = setup({ isReducedMotion: true });

      sparks.burst({ x: 0, y: 0 });
      sparks.ambient();

      expect(sparks.intensity).toBe(0);
      expect(frames.pending()).toBe(0);
    });

    it('follows a change of the system setting, live, while no intensity is chosen', () => {
      const { sparks, motionQuery, frames, context } = setup();

      sparks.ambient({ count: 5 });
      motionQuery.change(true);

      expect(sparks.intensity).toBe(0);
      context.reset();
      frames.run(100);
      expect(countDrawnPoints(context)).toBe(0);
      expect(frames.pending()).toBe(0);

      motionQuery.change(false);

      expect(sparks.intensity).toBe(1);
      frames.run(200);
      expect(countDrawnPoints(context)).toBe(5);
    });

    it('keeps a chosen intensity whatever the system setting becomes', () => {
      const { sparks, motionQuery } = setup({ intensity: EFFECTS_INTENSITIES.soft });

      motionQuery.change(true);
      expect(sparks.intensity).toBe(EFFECTS_INTENSITIES.soft);

      sparks.setIntensity(EFFECTS_INTENSITIES.full);
      motionQuery.change(false);
      motionQuery.change(true);
      expect(sparks.intensity).toBe(EFFECTS_INTENSITIES.full);
    });

    it('follows the system setting again, live, once the chosen intensity is reset', () => {
      const { sparks, motionQuery } = setup({ isReducedMotion: true, intensity: 1 });

      sparks.setIntensity(null);
      expect(sparks.intensity).toBe(0);

      motionQuery.change(false);
      expect(sparks.intensity).toBe(EFFECTS_INTENSITIES.full);
    });

    it('clears everything and stops its loop at intensity 0', () => {
      const { sparks, frames, context } = setup();

      sparks.burst({ x: 10, y: 10 });
      sparks.setIntensity(EFFECTS_INTENSITIES.off);
      context.reset();
      frames.run(100);

      expect(countDrawnPoints(context)).toBe(0);
      expect(frames.pending()).toBe(0);
    });

    it.each([Number.NaN, -1, Number.POSITIVE_INFINITY])('reads an intensity of %d as 0', value => {
      const { sparks } = setup();

      sparks.setIntensity(value);

      expect(sparks.intensity).toBe(0);
    });

    it('scales the number of particles of a recipe with the intensity', () => {
      const { sparks, frames, context } = setup({ intensity: EFFECTS_INTENSITIES.soft });

      sparks.burst({ x: 10, y: 10, count: 20 });
      frames.run(100);

      expect(countDrawnPoints(context)).toBe(8);
    });
  });

  describe('loop', () => {
    it('asks for frames only while something moves', () => {
      const { sparks, frames } = setup();

      expect(frames.pending()).toBe(0);

      sparks.burst({ x: 10, y: 10, life: 50 });
      sparks.burst({ x: 20, y: 20, life: 50 });

      expect(frames.pending()).toBe(1);

      for (let now = 100; now < 400 && frames.pending() > 0; now += REFERENCE_FRAME_MS) {
        frames.run(now);
      }

      expect(frames.pending()).toBe(0);
    });

    it('leaves the canvas clear once everything has ended', () => {
      const { sparks, frames, context } = setup();

      sparks.lineClear({ rect: { x: 0, y: 100, width: 390, height: 0 }, count: 0 });

      for (let now = 100; now < 1000 && frames.pending() > 0; now += REFERENCE_FRAME_MS) {
        frames.run(now);
      }

      expect(frames.pending()).toBe(0);
      expect(context.calls.at(-1)?.method).toBe('clearRect');
    });

    it('waits while the tab is hidden, and starts again when it is visible', () => {
      const { sparks, frames } = setup();

      sparks.ambient({ count: 3 });
      setHidden(true);
      frames.run(100);

      expect(frames.pending()).toBe(0);

      setHidden(false);

      expect(frames.pending()).toBe(1);
    });

    it('never draws more than `particle-max-live` particles at once', () => {
      const { sparks, frames, context } = setup();

      sparks.burst({ x: 10, y: 10, count: TOKENS.counts.maxLive });
      sparks.ring({ x: 10, y: 10 });
      frames.run(100);

      expect(countDrawnPoints(context)).toBe(TOKENS.counts.maxLive);
    });

    it('leaves the result clear while the sweep of `=` crosses its line', () => {
      vi.spyOn(performance, 'now').mockReturnValue(1000);

      const { sparks, frames, context } = setup();
      const protectedRect = { x: 20, y: 120, width: 350, height: 80 };

      sparks.lineClear({ rect: { x: 0, y: 210, width: 390, height: 0 }, protectedRect });
      frames.run(1000);

      const [clip] = context.callsOf('clip');

      expect(clip.args).toEqual(['evenodd']);
      expect(context.callsOf('rect')[1].args).toEqual([20, 120, 350, 80]);
    });

    it('drops to 30 frames a second, with the adaptive rate, on a device that cannot hold 60', () => {
      const { sparks, frames, context } = setup({ size: DESKTOP, hasAdaptiveFrameRate: true });
      let now = 1000;

      sparks.ambient({ count: 2 });

      for (let frame = 0; frame <= 60; frame += 1) {
        frames.run(now);
        now += 25;
      }

      context.reset();

      for (let frame = 0; frame < 10; frame += 1) {
        frames.run(now);
        now += REFERENCE_FRAME_MS;
      }

      expect(context.callsOf('clearRect')).toHaveLength(5);
    });

    it.each([
      ['a tablet', TABLET],
      ['a desktop', DESKTOP]
    ])('draws every frame, with the adaptive rate, on %s that holds 60', (_, size) => {
      const { sparks, frames, context } = setup({ size, hasAdaptiveFrameRate: true });
      let now = 1000;

      sparks.ambient({ count: 2 });

      for (let frame = 0; frame < 70; frame += 1) {
        frames.run(now);
        now += REFERENCE_FRAME_MS;
      }

      expect(context.callsOf('clearRect')).toHaveLength(70);
    });

    it.each([
      ['a phone', PHONE],
      ['a phone in landscape', LANDSCAPE_PHONE]
    ])('draws 30 frames a second, with the adaptive rate, on %s, from the start', (_, size) => {
      const { sparks, frames, context } = setup({ size, hasAdaptiveFrameRate: true });
      let now = 1000;

      sparks.ambient({ count: 2 });

      for (let frame = 0; frame < 10; frame += 1) {
        frames.run(now);
        now += REFERENCE_FRAME_MS;
      }

      expect(context.callsOf('clearRect')).toHaveLength(5);
    });

    it('draws every frame again, with the adaptive rate, once the phone layout gives way', () => {
      const { sparks, frames, context, canvas } = setup({ hasAdaptiveFrameRate: true });
      let now = 1000;

      sparks.ambient({ count: 2 });
      frames.run(now);
      vi.mocked(canvas.getBoundingClientRect).mockReturnValue(DOMRect.fromRect(TABLET));
      window.dispatchEvent(new Event('resize'));
      context.reset();

      for (let frame = 0; frame < 10; frame += 1) {
        now += REFERENCE_FRAME_MS;
        frames.run(now);
      }

      expect(context.callsOf('clearRect')).toHaveLength(10);
    });

    it('draws every frame of a phone when the adaptive rate is off', () => {
      const { sparks, frames, context } = setup({ size: PHONE });
      let now = 1000;

      sparks.ambient({ count: 2 });

      for (let frame = 0; frame < 10; frame += 1) {
        frames.run(now);
        now += REFERENCE_FRAME_MS;
      }

      expect(context.callsOf('clearRect')).toHaveLength(10);
    });
  });

  describe('ambient', () => {
    it.each([
      ['a phone', PHONE, TOKENS.counts.ambientMobile],
      ['a desktop', DESKTOP, TOKENS.counts.ambient]
    ])('spreads the dust of %s', (_, size, count) => {
      const { sparks, frames, context } = setup({ size });

      sparks.ambient();
      frames.run(100);

      expect(countDrawnPoints(context)).toBe(count);
    });

    it('brings the dust back when the intensity rises from 0', () => {
      const { sparks, frames, context } = setup({ intensity: EFFECTS_INTENSITIES.off });

      sparks.ambient({ count: 4 });
      frames.run(100);
      expect(countDrawnPoints(context)).toBe(0);

      sparks.setIntensity(EFFECTS_INTENSITIES.soft);
      frames.run(200);
      expect(countDrawnPoints(context)).toBe(4);
    });

    it.each([Number.NaN, -3])('spreads no dust for a count of %d', count => {
      const { sparks, frames } = setup();

      sparks.ambient({ count });

      expect(frames.pending()).toBe(0);
    });

    it.each([
      ['a phone that turns to landscape', PHONE, LANDSCAPE_PHONE, TOKENS.counts.ambient],
      ['a desktop window made narrow', DESKTOP, PHONE, TOKENS.counts.ambientMobile]
    ])('spreads the dust again over %s, with the count of the new width', (_, from, to, count) => {
      const { sparks, frames, context, canvas } = setup({ size: from });

      sparks.ambient();
      frames.run(100);
      vi.mocked(canvas.getBoundingClientRect).mockReturnValue(DOMRect.fromRect(to));
      window.dispatchEvent(new Event('resize'));
      context.reset();
      frames.run(200);

      const dotsX = context.callsOf('arc').map(({ args }) => Number(args[0]));

      expect(countDrawnPoints(context)).toBe(count);
      expect(Math.max(...dotsX)).toBeGreaterThan(to.width / 2);
      expect(Math.max(...dotsX)).toBeLessThanOrEqual(to.width);
    });

    it('keeps the count asked for when the window changes size', () => {
      const { sparks, frames, context, canvas } = setup();

      sparks.ambient({ count: 3 });
      frames.run(100);
      vi.mocked(canvas.getBoundingClientRect).mockReturnValue(DOMRect.fromRect(DESKTOP));
      window.dispatchEvent(new Event('resize'));
      context.reset();
      frames.run(200);

      expect(countDrawnPoints(context)).toBe(3);
    });

    it('spreads no dust on a resize when none was asked for', () => {
      const { frames, canvas } = setup();

      vi.mocked(canvas.getBoundingClientRect).mockReturnValue(DOMRect.fromRect(DESKTOP));
      window.dispatchEvent(new Event('resize'));

      expect(frames.pending()).toBe(0);
    });
  });

  describe('destroy', () => {
    it('removes every listener and frame, and ignores later calls', () => {
      const { sparks, frames, motionQuery, canvas } = setup();
      const resizeCount = () => vi.mocked(canvas.getBoundingClientRect).mock.calls.length;

      sparks.ambient({ count: 3 });
      sparks.destroy();

      expect(frames.pending()).toBe(0);
      expect(motionQuery.listenerCount()).toBe(0);

      const resizesBefore = resizeCount();

      window.dispatchEvent(new Event('resize'));
      setHidden(false);
      sparks.burst({ x: 0, y: 0 });
      sparks.setIntensity(EFFECTS_INTENSITIES.full);
      sparks.ambient();

      expect(resizeCount()).toBe(resizesBefore);
      expect(frames.pending()).toBe(0);
      expect(sparks.intensity).toBe(0);
    });
  });
});
