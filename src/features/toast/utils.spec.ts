import { readTokenProperty } from '../effects/testUtils';
import type { ShownToast } from './types';
import { getToastDuration } from './utils';

/** A toast of the tests, without « Annuler » unless the overrides say otherwise. */
const createToast = (overrides: Partial<ShownToast> = {}): ShownToast => ({
  id: 1,
  message: 'Copié',
  tone: 'success',
  undo: null,
  ...overrides
});

describe('getToastDuration', () => {
  it('reads dur-toast for a toast without « Annuler »', () => {
    expect(getToastDuration({ toast: createToast(), readProperty: readTokenProperty })).toBe(2200);
  });

  it('reads dur-undo for a toast with « Annuler »', () => {
    const toast = createToast({ undo: { type: 'undo' } });

    expect(getToastDuration({ toast, readProperty: readTokenProperty })).toBe(5000);
  });

  it('reads a time the minifier wrote in seconds (J56)', () => {
    expect(getToastDuration({ toast: createToast(), readProperty: () => '2.2s' })).toBe(2200);
  });

  it('gives 0 when the token is missing, which hides the toast at once', () => {
    expect(getToastDuration({ toast: createToast(), readProperty: () => '' })).toBe(0);
  });
});
