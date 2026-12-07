import { createFakeContext } from '../../testUtils';
import { DOT, FULL_TURN, SWEEP, WAVE } from '../constants';
import type { Particle } from '../types';
import { clipOut, drawDot, drawParticle, drawSweep, drawWave } from './draw';

/** A particle halfway through its life, moving right. */
const PARTICLE: Particle = {
  x: 50,
  y: 60,
  vx: 2,
  vy: -1,
  gravity: 0,
  life: 400,
  age: 100,
  size: 2,
  color: '#2ef2ff',
  drag: 1,
  hasStreak: false,
  delay: 0
};

describe('drawDot', () => {
  it('draws a faint halo, then the bright dot, in the color of the point', () => {
    const context = createFakeContext();

    drawDot({ context, point: { x: 10, y: 20, size: 1.5, color: '#ff5ad4' }, alpha: 0.5 });

    expect(context.callsOf('arc').map(({ args }) => args)).toEqual([
      [10, 20, 1.5 * DOT.haloScale, 0, FULL_TURN],
      [10, 20, 1.5, 0, FULL_TURN]
    ]);
    expect(context.callsOf('fill').map(({ state }) => state.globalAlpha)).toEqual([
      0.5 * DOT.haloAlpha,
      0.5
    ]);
    expect(context.callsOf('fill')[0].state.fillStyle).toBe('#ff5ad4');
  });
});

describe('drawParticle', () => {
  it('fades a particle with its age, without a streak', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: PARTICLE });

    expect(context.callsOf('stroke')).toEqual([]);
    expect(context.callsOf('fill')[1].state.globalAlpha).toBe(0.75);
  });

  it('draws the streak behind a fast particle, opposite to its speed', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: { ...PARTICLE, hasStreak: true } });

    expect(context.callsOf('moveTo')[0].args).toEqual([50, 60]);
    expect(context.callsOf('lineTo')[0].args).toEqual([
      50 - 2 * DOT.streakLength,
      60 + DOT.streakLength
    ]);
    expect(context.callsOf('stroke')[0].state).toMatchObject({
      strokeStyle: '#2ef2ff',
      globalAlpha: 0.75 * DOT.streakAlpha
    });
  });

  it.each([
    ['past its life', { age: 500 }],
    ['without a life', { life: 0 }]
  ])('draws a particle %s fully transparent', (_, changes) => {
    const context = createFakeContext();

    drawParticle({ context, particle: { ...PARTICLE, ...changes } });

    expect(context.callsOf('fill')[1].state.globalAlpha).toBe(0);
  });
});

describe('drawWave', () => {
  it('draws a circle at its radius, fainter as it grows', () => {
    const context = createFakeContext();
    const wave = { x: 100, y: 120, radius: 300, age: 450, color: '#ffc83d' };

    drawWave({ context, wave, progress: 0.5 });

    expect(context.callsOf('arc')[0].args).toEqual([100, 120, 300, 0, FULL_TURN]);
    expect(context.callsOf('stroke')[0].state).toMatchObject({
      strokeStyle: '#ffc83d',
      globalAlpha: 0.5 * WAVE.alpha
    });
  });
});

describe('drawSweep', () => {
  const sweep = {
    rect: { x: 20, y: 100, width: 300, height: 10 },
    isVertical: false,
    age: 0,
    hasReleased: false,
    count: 120,
    colors: []
  };

  it('draws the line and its glow from the left edge, centered on the box', () => {
    const context = createFakeContext();

    drawSweep({ context, sweep, progress: 0.25, color: '#ffc83d' });

    const [line, glow] = context.callsOf('fillRect');
    const length = 300 * 0.25 * SWEEP.crossingSpeed;

    expect(line.args).toEqual([20, 105 - SWEEP.lineThickness / 2, length, SWEEP.lineThickness]);
    expect(glow.args).toEqual([20, 105 - SWEEP.glowThickness / 2, length, SWEEP.glowThickness]);
    expect(line.state.fillStyle).toBe('#ffc83d');
  });

  it('crosses the whole box before its end, and no further', () => {
    const context = createFakeContext();

    drawSweep({ context, sweep, progress: 0.9, color: '#ffc83d' });

    expect(context.callsOf('fillRect')[0].args[2]).toBe(300);
  });

  describe('along a vertical line', () => {
    const verticalSweep = {
      ...sweep,
      rect: { x: 400, y: 10, width: 0, height: 370 },
      isVertical: true
    };

    it('draws the line and its glow from the top edge, centered on the box', () => {
      const context = createFakeContext();

      drawSweep({ context, sweep: verticalSweep, progress: 0.25, color: '#ffc83d' });

      const [line, glow] = context.callsOf('fillRect');
      const length = 370 * 0.25 * SWEEP.crossingSpeed;

      expect(line.args).toEqual([400 - SWEEP.lineThickness / 2, 10, SWEEP.lineThickness, length]);
      expect(glow.args).toEqual([400 - SWEEP.glowThickness / 2, 10, SWEEP.glowThickness, length]);
    });

    it('crosses the whole height before its end, and no further', () => {
      const context = createFakeContext();

      drawSweep({ context, sweep: verticalSweep, progress: 0.9, color: '#ffc83d' });

      expect(context.callsOf('fillRect')[0].args[3]).toBe(370);
    });

    it('draws nothing at its start', () => {
      const context = createFakeContext();

      drawSweep({ context, sweep: verticalSweep, progress: 0, color: '#ffc83d' });

      expect(context.callsOf('fillRect').map(({ args }) => args[3])).toEqual([0, 0]);
    });
  });
});

describe('clipOut', () => {
  it('saves the context and clips the canvas but the box, with the even-odd rule', () => {
    const context = createFakeContext();

    clipOut({ context, width: 400, height: 800, rect: { x: 10, y: 20, width: 30, height: 40 } });

    expect(context.calls.map(({ method }) => method)).toEqual([
      'save',
      'beginPath',
      'rect',
      'rect',
      'clip'
    ]);
    expect(context.callsOf('rect').map(({ args }) => args)).toEqual([
      [0, 0, 400, 800],
      [10, 20, 30, 40]
    ]);
    expect(context.callsOf('clip')[0].args).toEqual(['evenodd']);
  });
});
