import { createFrameRateGovernor } from './frameRate';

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
