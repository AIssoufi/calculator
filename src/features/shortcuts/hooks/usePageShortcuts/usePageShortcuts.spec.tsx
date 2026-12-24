import { act } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { stubMatchMedia } from '../../../effects/testUtils';
import { HISTORY_BUTTON_CLASS, HISTORY_PANEL_CLASS } from '../../../history/constants';
import { usePageShortcuts } from './usePageShortcuts';

/** What {@link addElement} needs. */
interface AddElementParams {
  /** Tag of the element. */
  tag: string;
  /** Its class, if any. */
  className?: string;
}

/** Adds an element at the end of the body, and gives it. */
const addElement = ({ tag, className = '' }: AddElementParams): HTMLElement => {
  const element = document.createElement(tag);

  element.className = className;

  return document.body.appendChild(element);
};

/** A component that only listens to the shortcuts of the page. */
function PageShortcutsProbe() {
  usePageShortcuts();

  return null;
}

/** Renders the probe with a store whose clipboard records what it is given. */
const renderProbe = () => {
  const writeText = vi.fn(() => Promise.resolve());
  const rendered = renderWithStore({ ui: <PageShortcutsProbe />, clipboard: { writeText } });

  return { ...rendered, writeText };
};

/** Fires a `keydown` on an element, the body by default, and gives the event. */
const pressKey = (init: KeyboardEventInit, target: Element = document.body) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });

  act(() => {
    target.dispatchEvent(event);
  });

  return event;
};

beforeEach(() => {
  stubMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.getSelection()?.removeAllRanges();
  document.body.innerHTML = '';
});

describe('usePageShortcuts', () => {
  describe('H', () => {
    it('opens the sheet of the history, then closes it', () => {
      const { store } = renderProbe();

      const event = pressKey({ key: 'h' });

      expect(store.getState().historyView.isSheetOpen).toBe(true);
      expect(event.defaultPrevented).toBe(true);

      pressKey({ key: 'H' });

      expect(store.getState().historyView.isSheetOpen).toBe(false);
    });

    it('closes and opens the panel where the layout shows one', () => {
      stubMatchMedia(true);
      const { store } = renderProbe();

      pressKey({ key: 'h' });

      expect(store.getState().historyView.isPanelOpen).toBe(false);

      pressKey({ key: 'h' });

      expect(store.getState().historyView.isPanelOpen).toBe(true);
    });

    it('gives the focus back to « Historique » when it closes the panel that holds it', () => {
      stubMatchMedia(true);
      const { store } = renderProbe();
      const historyButton = addElement({ tag: 'button', className: HISTORY_BUTTON_CLASS });
      const panel = addElement({ tag: 'aside', className: HISTORY_PANEL_CLASS });
      const row = panel.appendChild(document.createElement('button'));

      row.focus();
      pressKey({ key: 'h' }, row);

      expect(store.getState().historyView.isPanelOpen).toBe(false);
      expect(historyButton).toHaveFocus();
    });

    it('leaves the focus where it is when it closes the panel from elsewhere', () => {
      stubMatchMedia(true);
      renderProbe();
      addElement({ tag: 'button', className: HISTORY_BUTTON_CLASS });
      addElement({ tag: 'aside', className: HISTORY_PANEL_CLASS });
      const key = addElement({ tag: 'button' });

      key.focus();
      pressKey({ key: 'h' }, key);

      expect(key).toHaveFocus();
    });

    it('moves no focus when it opens or closes the sheet from inside a panel', () => {
      const { store } = renderProbe();
      const historyButton = addElement({ tag: 'button', className: HISTORY_BUTTON_CLASS });
      const panel = addElement({ tag: 'aside', className: HISTORY_PANEL_CLASS });
      const row = panel.appendChild(document.createElement('button'));

      row.focus();
      pressKey({ key: 'h' }, row);

      expect(store.getState().historyView.isSheetOpen).toBe(true);
      expect(historyButton).not.toHaveFocus();
    });

    it('opens nothing more while the key is held down', () => {
      const { store } = renderProbe();

      pressKey({ key: 'h' });
      pressKey({ key: 'h', repeat: true });
      pressKey({ key: 'h', repeat: true });

      expect(store.getState().historyView.isSheetOpen).toBe(true);
    });

    it('types in a field rather than opening the history', () => {
      const { store } = renderProbe();
      const field = document.body.appendChild(document.createElement('input'));

      const event = pressKey({ key: 'h' }, field);

      expect(store.getState().historyView.isSheetOpen).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    });

    it('does nothing while another dialog is open', () => {
      const { store } = renderProbe();
      const dialog = document.body.appendChild(document.createElement('dialog'));

      dialog.setAttribute('open', '');
      pressKey({ key: 'h' }, dialog);

      expect(store.getState().historyView.isSheetOpen).toBe(false);
    });

    it('ignores a press that another listener already handled', () => {
      const { store } = renderProbe();
      const handler = (event: Event) => event.preventDefault();

      document.body.addEventListener('keydown', handler);
      pressKey({ key: 'h' });
      document.body.removeEventListener('keydown', handler);

      expect(store.getState().historyView.isSheetOpen).toBe(false);
    });

    it('does nothing while a menu is open', () => {
      const { store } = renderProbe();
      const menu = addElement({ tag: 'div' });

      menu.setAttribute('role', 'menu');
      pressKey({ key: 'h' });

      expect(store.getState().historyView.isSheetOpen).toBe(false);
    });
  });

  describe('Escape', () => {
    it('leaves the first press to what is open, and cancels the repeats of a held key', () => {
      renderProbe();

      expect(pressKey({ key: 'Escape' }).defaultPrevented).toBe(false);
      expect(pressKey({ key: 'Escape', repeat: true }).defaultPrevented).toBe(true);
    });

    it('leaves the repeats of another key, such as Backspace, to the page', () => {
      renderProbe();

      expect(pressKey({ key: 'Backspace', repeat: true }).defaultPrevented).toBe(false);
    });
  });

  describe('Ctrl C and ⌘C', () => {
    it('copies the result with Ctrl C, and says so', async () => {
      const { store, writeText } = renderProbe();

      const event = pressKey({ key: 'c', ctrlKey: true });

      expect(writeText).toHaveBeenCalledExactlyOnceWith('0');
      expect(event.defaultPrevented).toBe(true);
      await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copié'));
    });

    it('copies the result with ⌘C on a Mac, and leaves Ctrl C there', () => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
      const { writeText } = renderProbe();

      pressKey({ key: 'c', ctrlKey: true });

      expect(writeText).not.toHaveBeenCalled();

      pressKey({ key: 'c', metaKey: true });

      expect(writeText).toHaveBeenCalledExactlyOnceWith('0');
    });

    it('leaves the copy of selected text to the browser', () => {
      const { writeText } = renderProbe();
      const text = document.body.appendChild(document.createElement('p'));
      const range = document.createRange();

      text.textContent = 'Calculatrice';
      range.selectNodeContents(text);
      document.getSelection()?.addRange(range);
      const event = pressKey({ key: 'c', ctrlKey: true });

      expect(writeText).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });

    it('copies once while the keys are held down', () => {
      const { writeText } = renderProbe();

      pressKey({ key: 'c', ctrlKey: true });
      pressKey({ key: 'c', ctrlKey: true, repeat: true });

      expect(writeText).toHaveBeenCalledOnce();
    });
  });

  describe('?', () => {
    it('opens the Settings panel on the list of the shortcuts', () => {
      const { store } = renderProbe();

      const event = pressKey({ key: '?', shiftKey: true });

      expect(store.getState().settings.openSection).toBe('shortcuts');
      expect(event.defaultPrevented).toBe(true);
    });

    it('types in a field rather than opening the panel', () => {
      const { store } = renderProbe();
      const field = document.body.appendChild(document.createElement('input'));

      const event = pressKey({ key: '?' }, field);

      expect(store.getState().settings.openSection).toBeNull();
      expect(event.defaultPrevented).toBe(false);
    });

    it('does nothing while a dialog is open, the sheet of the history included', () => {
      const { store } = renderProbe();
      const sheet = addElement({ tag: 'dialog', className: 'history-sheet' });

      sheet.setAttribute('open', '');
      pressKey({ key: '?' }, sheet);

      expect(store.getState().settings.openSection).toBeNull();
    });
  });

  it('stops listening once unmounted', () => {
    const { store, unmount, writeText } = renderProbe();

    unmount();
    pressKey({ key: 'h' });
    pressKey({ key: 'c', ctrlKey: true });
    pressKey({ key: '?' });

    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(store.getState().settings.openSection).toBeNull();
    expect(writeText).not.toHaveBeenCalled();
  });
});
