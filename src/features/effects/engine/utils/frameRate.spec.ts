import { createFrameRateGovernor, isPhoneLayout } from './frameRate';

/** Breakpoints of the tokens: `bp-compact` and `bp-short`. */
const BREAKPOINTS = { compactWidth: 600, shortHeight: 500 };

/** Records the same interval a number of times. */
const recordFrames = ({
  governor,
  intervalMs,
  count
}: {
  governor: ReturnType<typeof createFrameRateGovernor>;
  intervalMs: number;
  count: number;
}) => {
  for (let index = 0; index < count; index += 1) {
    governor.record(intervalMs);
  }
};

describe('createFrameRateGovernor', () => {
  it('draws every frame on a device that holds 60 frames a second', () => {
    const governor = createFrameRateGovernor({ sampleSize: 10 });

    recordFrames({ governor, intervalMs: 16.7, count: 10 });

    expect(governor.isReduced()).toBe(false);
    expect(governor.shouldDraw(16.7)).toBe(true);
  });

  it('drops to every other frame on a device that cannot hold 60 frames a second', () => {
    const governor = createFrameRateGovernor({ sampleSize: 10 });

    recordFrames({ governor, intervalMs: 24, count: 10 });

    expect(governor.isReduced()).toBe(true);
    expect(governor.shouldDraw(16.7)).toBe(false);
    expect(governor.shouldDraw(33.4)).toBe(true);
    expect(governor.shouldDraw(26)).toBe(true);
  });

  it('decides only once the sample is full, then never changes', () => {
    const governor = createFrameRateGovernor({ sampleSize: 10 });

    recordFrames({ governor, intervalMs: 40, count: 9 });
    expect(governor.isReduced()).toBe(false);

    governor.record(40);
    expect(governor.isReduced()).toBe(true);

    recordFrames({ governor, intervalMs: 16, count: 100 });
    expect(governor.isReduced()).toBe(true);
  });

  it('keeps 60 frames a second when the first sample was fast, whatever comes next', () => {
    const governor = createFrameRateGovernor({ sampleSize: 5 });

    recordFrames({ governor, intervalMs: 16, count: 5 });
    recordFrames({ governor, intervalMs: 50, count: 50 });

    expect(governor.isReduced()).toBe(false);
  });

  it.each([0, -16, Number.NaN, Number.POSITIVE_INFINITY])(
    'ignores an interval of %d',
    intervalMs => {
      const governor = createFrameRateGovernor({ sampleSize: 2 });

      recordFrames({ governor, intervalMs, count: 5 });
      recordFrames({ governor, intervalMs: 16, count: 2 });

      expect(governor.isReduced()).toBe(false);
    }
  );

  it('measures 60 frames by default', () => {
    const governor = createFrameRateGovernor();

    recordFrames({ governor, intervalMs: 30, count: 59 });
    expect(governor.isReduced()).toBe(false);

    governor.record(30);
    expect(governor.isReduced()).toBe(true);
  });
});

describe('createFrameRateGovernor, reduced anyway', () => {
  it('draws every other frame from the start while asked to', () => {
    const governor = createFrameRateGovernor({ isReducedAnyway: () => true });

    expect(governor.isReduced()).toBe(true);
    expect(governor.shouldDraw(16.7)).toBe(false);
    expect(governor.shouldDraw(26)).toBe(true);
  });

  it('asks at each frame, so a page that stops being a phone draws every frame again', () => {
    let isPhone = true;
    const governor = createFrameRateGovernor({ isReducedAnyway: () => isPhone });

    expect(governor.shouldDraw(16.7)).toBe(false);

    isPhone = false;

    expect(governor.isReduced()).toBe(false);
    expect(governor.shouldDraw(16.7)).toBe(true);
  });

  it('still measures the device, and keeps the reduced rate of a slow one for good', () => {
    let isPhone = true;
    const governor = createFrameRateGovernor({ sampleSize: 5, isReducedAnyway: () => isPhone });

    recordFrames({ governor, intervalMs: 30, count: 5 });
    isPhone = false;

    expect(governor.isReduced()).toBe(true);
  });
});

describe('isPhoneLayout', () => {
  it.each([
    ['a phone', 390, 844, true],
    ['a phone in landscape', 844, 390, true],
    ['the narrowest phone', 320, 568, true],
    ['a tablet', 768, 1024, false],
    ['a laptop at 200 % zoom', 640, 400, true],
    ['a desktop', 1440, 900, false],
    ['a page exactly bp-compact wide and bp-short high', 600, 500, false],
    ['a page not laid out yet', 0, 0, true]
  ])('tells whether %s takes a phone layout', (_, width, height, expected) => {
    expect(isPhoneLayout({ width, height, ...BREAKPOINTS })).toBe(expected);
  });

  it('says no for sizes that are not numbers', () => {
    expect(isPhoneLayout({ width: Number.NaN, height: Number.NaN, ...BREAKPOINTS })).toBe(false);
  });
});
