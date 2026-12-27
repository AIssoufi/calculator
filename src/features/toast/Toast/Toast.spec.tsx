import { fireEvent, screen } from '@testing-library/react';
import { act } from 'react';

import { renderWithStore } from '../../../app/testUtils';
import { reportHistoryUnavailable } from '../../history/actions';
import { deleteHistoryEntry } from '../../history/historySlice';
import { createTestEntry } from '../../history/testUtils';
import { showToast } from '../toastSlice';
import { Toast } from './Toast';

// A text wider than a phone in portrait, which the toast wraps rather than cuts (#363).
const LONG_MESSAGE = 'Téléchargement lancé : historique-calculatrice.csv';

describe('Toast', () => {
  it('shows nothing, in a polite live region, until a toast comes', () => {
    const { container } = renderWithStore({ ui: <Toast /> });
    const region = container.querySelector('.toast-region');

    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();
  });

  it('shows the text of a toast of success with its check icon', () => {
    const { store, container } = renderWithStore({ ui: <Toast /> });

    act(() => {
      store.dispatch(showToast({ message: 'Copié' }));
    });

    expect(screen.getByText('Copié').closest('.e-toast')).toBeInTheDocument();
    expect(container.querySelector('.e-toast--error')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps its text in an element of its own, after the icon, which may wrap a long text (#363)', () => {
    const { store } = renderWithStore({ ui: <Toast /> });

    act(() => {
      store.dispatch(showToast({ message: LONG_MESSAGE }));
    });

    const text = screen.getByText(LONG_MESSAGE);

    expect(text).toHaveClass('toast__message');
    expect(text.tagName).toBe('SPAN');
    expect(text.previousElementSibling?.tagName.toLowerCase()).toBe('svg');
  });

  it('shows an empty text without breaking the toast', () => {
    const { store, container } = renderWithStore({ ui: <Toast /> });

    act(() => {
      store.dispatch(showToast({ message: '' }));
    });

    expect(container.querySelector('.toast__message')).toBeEmptyDOMElement();
    expect(container.querySelector('.e-toast svg')).toBeInTheDocument();
  });

  it('shows a failure in the tone of an error', () => {
    const { store } = renderWithStore({ ui: <Toast /> });

    act(() => {
      store.dispatch(showToast({ message: 'Copie impossible', tone: 'error' }));
    });

    expect(screen.getByText('Copie impossible').closest('.e-toast')).toHaveClass('e-toast--error');
  });

  it('shows a neutral word without an icon', () => {
    const { store, container } = renderWithStore({ ui: <Toast /> });

    act(() => {
      store.dispatch(showToast({ message: 'Vous regardez une démonstration', tone: 'neutral' }));
    });

    expect(container.querySelector('.e-toast')).toHaveTextContent(
      'Vous regardez une démonstration'
    );
    expect(container.querySelector('.e-toast')).not.toHaveClass('e-toast--error');
    expect(container.querySelector('.e-toast svg')).toBeNull();
  });

  it('dispatches the action of « Annuler », then hides the toast', async () => {
    const entry = createTestEntry();
    const { store, user } = renderWithStore({ ui: <Toast />, entries: [entry] });

    act(() => {
      store.dispatch(deleteHistoryEntry(entry.id));
    });
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(store.getState().history.entries).toEqual([entry]);
    expect(store.getState().toast.shown).toBeNull();
    expect(screen.queryByText('Calcul supprimé')).toBeNull();
  });

  it('declares the language of a toast that is not in the one of the page, on its text and its button', () => {
    const { store } = renderWithStore({ ui: <Toast /> });
    const action = { label: 'Reload', dispatched: { type: 'test/reload' } };

    act(() => {
      store.dispatch(showToast({ message: 'English unavailable', action, lang: 'en' }));
    });

    expect(screen.getByText('English unavailable')).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('button', { name: 'Reload' })).toHaveAttribute('lang', 'en');

    act(() => {
      store.dispatch(showToast({ message: 'Copié', action: { ...action, label: 'Annuler' } }));
    });

    expect(screen.getByText('Copié')).not.toHaveAttribute('lang');
    expect(screen.getByRole('button', { name: 'Annuler' })).not.toHaveAttribute('lang');
  });

  it('shows the action that the toast offers, such as « Recharger », then dispatches it', async () => {
    const reload = vi.fn();
    const { store, user, container } = renderWithStore({ ui: <Toast />, reload });

    act(() => {
      store.dispatch(reportHistoryUnavailable());
    });

    expect(screen.getByText('Historique indisponible').closest('.e-toast')).toHaveClass(
      'e-toast--error'
    );
    expect(container.querySelector('.e-toast')).toHaveTextContent(
      /^Historique indisponibleRecharger$/
    );
    expect(screen.queryByRole('button', { name: 'Annuler' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Recharger' }));

    expect(reload).toHaveBeenCalledOnce();
    expect(store.getState().toast.shown).toBeNull();
  });

  it('gives the focus back to where it came from once « Annuler » is pressed from the keyboard', async () => {
    const entry = createTestEntry();
    const { store, user } = renderWithStore({
      ui: (
        <>
          <input aria-label="Rechercher" />
          <Toast />
        </>
      ),
      entries: [entry]
    });

    act(() => {
      store.dispatch(deleteHistoryEntry(entry.id));
    });
    await user.click(screen.getByRole('textbox', { name: 'Rechercher' }));
    await user.tab();
    await user.keyboard('{Enter}');

    expect(store.getState().toast.shown).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Rechercher' })).toHaveFocus();
  });

  it('forgets where the focus came from, once used or once the focus leaves the toast', async () => {
    const [first, second] = [createTestEntry(), createTestEntry()];
    const { store, user } = renderWithStore({
      ui: (
        <>
          <button type="button">Ailleurs</button>
          <input aria-label="Rechercher" />
          <Toast />
        </>
      ),
      entries: [first, second]
    });
    const search = screen.getByRole('textbox', { name: 'Rechercher' });
    const elsewhere = screen.getByRole('button', { name: 'Ailleurs' });

    act(() => {
      store.dispatch(deleteHistoryEntry(first.id));
    });
    await user.click(search);
    await user.tab();
    await user.keyboard('{Enter}');

    expect(search).toHaveFocus();

    act(() => {
      store.dispatch(deleteHistoryEntry(second.id));
    });
    elsewhere.focus();
    // As in Safari, where a click does not focus the button it presses.
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(store.getState().toast.shown).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it('marks the toast of the page, which an open sheet hides, apart from that of the sheet', () => {
    const { container } = renderWithStore({
      ui: (
        <>
          <Toast />
          <Toast inSheet />
        </>
      )
    });
    const [pageRegion, sheetRegion] = container.querySelectorAll('.toast-region');

    expect(pageRegion).toHaveClass('toast-region--page');
    expect(sheetRegion).not.toHaveClass('toast-region--page');
  });
});
