import { REDUCED_MOTION_QUERY } from '../constants';
import { prefersReducedMotion } from './reducedMotion';

/** Replaces `matchMedia` with one that answers the same thing to any query. */
const stubAnswer = (matches: boolean) => {
  const matchMedia = vi.fn(() => ({ matches }));

  vi.stubGlobal('matchMedia', matchMedia);

  return matchMedia;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('prefersReducedMotion', () => {
  it.each([true, false])('gives the setting of the system: %s', matches => {
    const matchMedia = stubAnswer(matches);

    expect(prefersReducedMotion()).toBe(matches);
    expect(matchMedia).toHaveBeenCalledWith(REDUCED_MOTION_QUERY);
  });

  it('is false in a browser without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(prefersReducedMotion()).toBe(false);
  });
});
