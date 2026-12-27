import toastReducer, { hideToast, selectShownToast, showToast } from './toastSlice';

describe('toastSlice', () => {
  it('starts without toast', () => {
    expect(toastReducer(undefined, { type: '@@init' })).toEqual({ shown: null });
  });

  it('shows a toast of success without an action by default', () => {
    const state = toastReducer(undefined, showToast({ message: 'Copié' }));

    expect(selectShownToast({ toast: state })).toMatchObject({
      message: 'Copié',
      tone: 'success',
      action: null
    });
  });

  it('keeps the action and the tone given', () => {
    const action = { label: 'Recharger', dispatched: { type: 'history/reloadPage' } };
    const state = toastReducer(
      undefined,
      showToast({ message: 'Historique indisponible', tone: 'error', action })
    );

    expect(state.shown).toMatchObject({ tone: 'error', action });
  });

  it('keeps the language of a toast that is not in the one of the page', () => {
    const english = toastReducer(undefined, showToast({ message: 'Copied', lang: 'en' }));
    const next = toastReducer(english, showToast({ message: 'Copié' }));

    expect(english.shown?.lang).toBe('en');
    expect(next.shown?.lang).toBeUndefined();
  });

  it('replaces the toast on the screen with a new one, numbered apart', () => {
    const first = toastReducer(undefined, showToast({ message: 'Copié' }));
    const second = toastReducer(first, showToast({ message: 'Calcul supprimé' }));

    expect(second.shown?.message).toBe('Calcul supprimé');
    expect(second.shown?.id).not.toBe(first.shown?.id);
  });

  it('hides the toast of the number given', () => {
    const state = toastReducer(undefined, showToast({ message: 'Copié' }));

    expect(toastReducer(state, hideToast(state.shown?.id ?? -1)).shown).toBeNull();
  });

  it('keeps a newer toast when asked to hide the one it replaced', () => {
    const first = toastReducer(undefined, showToast({ message: 'Copié' }));
    const second = toastReducer(first, showToast({ message: 'Calcul supprimé' }));

    expect(toastReducer(second, hideToast(first.shown?.id ?? -1))).toBe(second);
  });

  it('gives back the same state when asked to hide a toast while none shows', () => {
    const state = toastReducer(undefined, { type: '' });

    expect(toastReducer(state, hideToast(1))).toBe(state);
    expect(toastReducer(state, hideToast(Number.NaN))).toBe(state);
  });
});
