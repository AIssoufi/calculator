import toastReducer, { hideToast, selectShownToast, showToast } from './toastSlice';

describe('toastSlice', () => {
  it('starts without toast', () => {
    expect(toastReducer(undefined, { type: '@@init' })).toEqual({ shown: null });
  });

  it('shows a toast of success without « Annuler » by default', () => {
    const state = toastReducer(undefined, showToast({ message: 'Copié' }));

    expect(selectShownToast({ toast: state })).toMatchObject({
      message: 'Copié',
      tone: 'success',
      undo: null
    });
  });

  it('keeps the action of « Annuler » and the tone given', () => {
    const undo = { type: 'history/undoHistoryRemoval' };
    const state = toastReducer(
      undefined,
      showToast({ message: 'Copie impossible', tone: 'error', undo })
    );

    expect(state.shown).toMatchObject({ tone: 'error', undo });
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

    expect(toastReducer(second, hideToast(first.shown?.id ?? -1))).toEqual(second);
  });
});
