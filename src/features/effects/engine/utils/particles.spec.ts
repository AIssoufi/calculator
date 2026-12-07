import { createSequence } from '../../testUtils';
import { BURST, DISSOLVE, RING, SWEEP, TRAIL, UP_ANGLE } from '../constants';
import {
  createBurstParticles,
  createDissolveParticles,
  createDust,
  createRingParticles,
  createSweepParticles,
  createTrailParticles,
  pick,
  randomAroundZero,
  scaleCount
} from './particles';

const ORIGIN = { x: 100, y: 200 };
const COLORS = ['#2ef2ff', '#eef1ff'];

/** A burst whose options the tests then change one by one. */
const BURST_OPTIONS = {
  origin: ORIGIN,
  count: 6,
  colors: COLORS,
  speed: 3,
  gravity: 0,
  life: 520,
  size: 1.8,
  drag: 0.94,
  hasStreak: false,
  random: Math.random
};

describe('randomAroundZero', () => {
  it.each([
    [0, -0.5],
    [0.5, 0],
    [0.75, 0.25],
    [0.999, 0.499]
  ])('centers %d on zero', (value, expected) => {
    expect(randomAroundZero(() => value)).toBeCloseTo(expected);
  });
});

describe('pick', () => {
  it('picks the item at the share that the randomness gives', () => {
    expect(pick({ items: ['a', 'b', 'c', 'd'], random: () => 0.5 })).toBe('c');
    expect(pick({ items: ['a', 'b'], random: () => 0 })).toBe('a');
    expect(pick({ items: ['a', 'b'], random: () => 0.999 })).toBe('b');
  });

  it('gives undefined when there is nothing to pick', () => {
    expect(pick({ items: [], random: () => 0.5 })).toBeUndefined();
  });
});

describe('scaleCount', () => {
  it.each([
    [14, 1, 14],
    [14, 0.4, 6],
    [26, 0.4, 10],
    [14, 0, 0]
  ])('gives %d particles at intensity %d as %d', (count, intensity, expected) => {
    expect(scaleCount({ count, intensity })).toBe(expected);
  });

  it.each([
    [Number.NaN, 1],
    [14, Number.NaN],
    [-5, 1],
    [14, -1],
    [Number.POSITIVE_INFINITY, 1]
  ])('gives no particle for %d at intensity %d', (count, intensity) => {
    expect(scaleCount({ count, intensity })).toBe(0);
  });
});

describe('createBurstParticles', () => {
  it('creates the number of particles asked, at the origin, in the given colors', () => {
    const particles = createBurstParticles(BURST_OPTIONS);

    expect(particles).toHaveLength(6);

    for (const particle of particles) {
      expect(particle).toMatchObject({ x: 100, y: 200, age: 0, delay: 0, gravity: 0 });
      expect(COLORS).toContain(particle.color);
    }
  });

  it('gives each particle its share of speed, life and size', () => {
    const [particle] = createBurstParticles({ ...BURST_OPTIONS, count: 1, random: () => 0 });

    expect(Math.hypot(particle.vx, particle.vy)).toBeCloseTo(3 * BURST.speedMinShare);
    expect(particle.life).toBeCloseTo(520 * BURST.lifeMinShare);
    expect(particle.size).toBeCloseTo(1.8 * BURST.sizeMinShare);
  });

  it('throws every particle upward, inside the cone, when there is one', () => {
    const cone = 2.2;
    const particles = createBurstParticles({
      ...BURST_OPTIONS,
      count: 40,
      cone,
      random: createSequence([0, 0.25, 0.5, 0.75, 0.99])
    });

    for (const particle of particles) {
      const angle = Math.atan2(particle.vy, particle.vx);

      expect(Math.abs(angle - UP_ANGLE)).toBeLessThanOrEqual(cone / 2 + 1e-9);
      expect(particle.vy).toBeLessThan(0);
    }
  });

  it('keeps the gravity, the friction and the streak asked', () => {
    const [particle] = createBurstParticles({
      ...BURST_OPTIONS,
      count: 1,
      gravity: 0.14,
      drag: 0.9,
      hasStreak: true
    });

    expect(particle).toMatchObject({ gravity: 0.14, drag: 0.9, hasStreak: true });
  });

  it('creates nothing for a count of 0, and colorless particles without colors', () => {
    expect(createBurstParticles({ ...BURST_OPTIONS, count: 0 })).toEqual([]);
    expect(createBurstParticles({ ...BURST_OPTIONS, count: 1, colors: [] })[0].color).toBe('');
  });
});

describe('createRingParticles', () => {
  it('spreads the particles evenly on a small circle, thrown outward', () => {
    const particles = createRingParticles({
      center: ORIGIN,
      count: 4,
      colors: ['#ff5ad4'],
      speed: 4,
      life: 700,
      random: Math.random
    });

    expect(particles.map(({ x, y }) => [Math.round(x), Math.round(y)])).toEqual([
      [100 + RING.startRadius, 200],
      [100, 200 + RING.startRadius],
      [100 - RING.startRadius, 200],
      [100, 200 - RING.startRadius]
    ]);
    expect(particles[0]).toMatchObject({ vx: 4, life: 700, hasStreak: true, drag: RING.drag });
  });
});

describe('createSweepParticles', () => {
  it('releases the particles along the line, around its middle, rising', () => {
    const rect = { x: 50, y: 300, width: 400, height: 0 };
    const particles = createSweepParticles({
      rect,
      count: 30,
      colors: COLORS,
      life: 1100,
      random: createSequence([0.1, 0.9, 0.5, 0.3, 0.7])
    });

    expect(particles).toHaveLength(30);

    for (const particle of particles) {
      expect(particle.x).toBeGreaterThanOrEqual(50);
      expect(particle.x).toBeLessThanOrEqual(450);
      expect(Math.abs(particle.y - 300)).toBeLessThanOrEqual(SWEEP.acrossJitter / 2);
      expect(particle.life).toBeGreaterThanOrEqual(1100 * SWEEP.lifeMinShare);
    }

    expect(
      particles.some(({ vx }) => vx < 0),
      'some leave to the left'
    ).toBe(true);
  });

  it('releases the particles of a vertical line along it, all to the right', () => {
    const particles = createSweepParticles({
      rect: { x: 400, y: 10, width: 0, height: 370 },
      isVertical: true,
      count: 30,
      colors: COLORS,
      life: 1100,
      random: createSequence([0.1, 0.9, 0.5, 0.3, 0.7])
    });

    expect(particles).toHaveLength(30);

    for (const particle of particles) {
      expect(Math.abs(particle.x - 400)).toBeLessThanOrEqual(SWEEP.acrossJitter / 2);
      expect(particle.y).toBeGreaterThanOrEqual(10);
      expect(particle.y).toBeLessThanOrEqual(380);
      expect(particle.vx).toBeGreaterThanOrEqual(0);
    }

    expect(
      particles.some(({ vx }) => vx > 0),
      'some leave to the right'
    ).toBe(true);
  });

  it.each([0, -1, Number.NaN])('releases no particle for a count of %d', count => {
    const particles = createSweepParticles({
      rect: { x: 400, y: 10, width: 0, height: 370 },
      isVertical: true,
      count,
      colors: COLORS,
      life: 1100,
      random: Math.random
    });

    expect(particles).toEqual([]);
  });
});

describe('createDissolveParticles', () => {
  it('places each point in the box, and delays it with its distance from the left edge', () => {
    const particles = createDissolveParticles({
      rect: { x: 10, y: 20, width: 100, height: 60 },
      points: [
        { x: 0, y: 5 },
        { x: 50, y: 5 },
        { x: 100, y: 5 }
      ],
      color: '#eef1ff',
      life: 1200,
      delay: 220,
      random: () => 0.5
    });

    expect(particles.map(({ x, y, delay }) => ({ x, y, delay }))).toEqual([
      { x: 10, y: 25, delay: 0 },
      { x: 60, y: 25, delay: 110 },
      { x: 110, y: 25, delay: 220 }
    ]);
    expect(particles[0]).toMatchObject({ gravity: DISSOLVE.gravity, color: '#eef1ff' });
  });

  it('delays nothing in a box without width', () => {
    const [particle] = createDissolveParticles({
      rect: { x: 0, y: 0, width: 0, height: 10 },
      points: [{ x: 0, y: 0 }],
      color: '',
      life: 1200,
      delay: 220,
      random: () => 0.5
    });

    expect(particle.delay).toBe(0);
  });
});

describe('createTrailParticles', () => {
  const trail = createTrailParticles({
    from: { x: 0, y: 100 },
    to: { x: 200, y: 100 },
    count: 4,
    color: '#ffc83d',
    life: 500,
    arc: 60,
    delay: 260
  });

  it('lays the points along an arc that rises to its full height halfway', () => {
    expect(trail.map(({ x, y }) => [x, Math.round(y)])).toEqual([
      [0, 100],
      [50, 100 - Math.round(60 * Math.sin(Math.PI / 4))],
      [100, 40],
      [150, 100 - Math.round(60 * Math.sin(Math.PI / 4))]
    ]);
  });

  it('shows the points one after the other, smaller and smaller', () => {
    expect(trail.map(({ delay }) => delay)).toEqual([0, 65, 130, 195]);
    expect(trail[0].size).toBe(TRAIL.size);
    expect(trail[3].size).toBeLessThan(trail[0].size);
  });
});

describe('createDust', () => {
  it('spreads the motes over the canvas', () => {
    const dust = createDust({
      count: 20,
      width: 390,
      height: 844,
      colors: COLORS,
      random: createSequence([0, 0.3, 0.6, 0.99])
    });

    expect(dust).toHaveLength(20);

    for (const mote of dust) {
      expect(mote.x).toBeGreaterThanOrEqual(0);
      expect(mote.x).toBeLessThan(390);
      expect(mote.y).toBeGreaterThanOrEqual(0);
      expect(mote.y).toBeLessThan(844);
      expect(mote.alpha).toBeGreaterThan(0);
    }
  });

  it('creates no mote for a count of 0', () => {
    expect(
      createDust({ count: 0, width: 390, height: 844, colors: COLORS, random: Math.random })
    ).toEqual([]);
  });
});
