import { act, fireEvent, screen } from '@testing-library/react';

import { useAppSelector } from '../../../app/hooks';
import { ENGLISH_TRANSLATIONS } from '../../../app/english';
import { renderWithStore } from '../../../app/testUtils';
import { MOUSE_POINTER_ID } from '../../../utils/sheetDrag/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { setLanguage } from '../../language/language';
import { openSettingsPanel, selectOpenSettingsSection } from '../settingsSlice';
import type { SettingsSection } from '../types';
import { usePreviewSparks } from './hooks/usePreviewSparks';
import { SettingsPanel } from './SettingsPanel';

/** The function the preview hook gives, which the tests watch. */
const playPreview = vi.hoisted(() => vi.fn());

vi.mock('./hooks/usePreviewSparks', () => ({ usePreviewSparks: vi.fn(() => playPreview) }));

/** Box of the panel as a modal in the tests, which jsdom does not lay out. */
const MODAL_BOX = { x: 504, y: 143, width: 432, height: 614 };

/** Box of the panel as a sheet, at the bottom of a phone. */
const SHEET_BOX = { x: 0, y: 200, width: 390, height: 644 };

/** Renders the panel once it is open, as `SettingsPanelHost` does. */
function OpenPanel() {
  const section = useAppSelector(selectOpenSettingsSection);

  return section === null ? null : <SettingsPanel />;
}

/** Parameters of {@link renderPanel}. */
interface RenderPanelParams {
  /** The part the panel opens on. @default 'effects' */
  section?: SettingsSection;
  /** Whether the window shows the panel as a modal, rather than as a sheet. @default true */
  showsModal?: boolean;
}

/** Opens the panel from a focused button, as « Réglages » does, and gives it. */
const renderPanel = ({ section = 'effects', showsModal = true }: RenderPanelParams = {}) => {
  stubMatchMedia(showsModal);
  const opener = document.body.appendChild(document.createElement('button'));

  opener.focus();
  const rendered = renderWithStore({ ui: <OpenPanel /> });

  act(() => {
    rendered.store.dispatch(openSettingsPanel(section));
  });

  const panel = screen.getByRole('dialog', { name: 'Réglages' });

  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect(showsModal ? MODAL_BOX : SHEET_BOX)
  );

  return { ...rendered, panel, opener };
};

/** Tells whether the panel is still open. */
const isOpen = (store: ReturnType<typeof renderPanel>['store']) =>
  store.getState().settings.openSection !== null;

/** Top of the heading of the shortcuts in the tests, 142px under the top of the body. */
const SHORTCUTS_HEADING_TOP = 284;

/** Top of the body of the panel in the tests, under its header. */
const BODY_TOP = 142;

/**
 * Lays the body of the panel and the heading of the shortcuts out as a phone in landscape does,
 * before the panel renders: jsdom does not lay them out.
 */
const stubShortcutsLayout = () => {
  const realGetBoundingClientRect = Element.prototype.getBoundingClientRect;

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.id === 'raccourcis') {
      return DOMRect.fromRect({ x: 16, y: SHORTCUTS_HEADING_TOP, width: 812, height: 14 });
    }

    return this.classList.contains('settings__body')
      ? DOMRect.fromRect({ x: 16, y: BODY_TOP, width: 812, height: 232 })
      : realGetBoundingClientRect.call(this);
  });
};

/** Gives the body of the panel, the part that scrolls. */
const getBody = (panel: HTMLElement) => {
  const body = panel.querySelector('.settings__body');
  if (!body) throw new Error('the body is rendered');

  return body;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  playPreview.mockReset();
  document.body.innerHTML = '';
});

describe('SettingsPanel', () => {
  it('opens as a modal dialog named « Réglages », with « Effets » and the shortcuts', () => {
    const { panel } = renderPanel();

    expect(panel).toHaveAttribute('open');
    expect(panel).toHaveClass('e-modal', 'settings');
    expect(screen.getByRole('heading', { level: 2, name: 'Réglages' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Effets' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Raccourcis clavier' })
    ).toBeInTheDocument();
    expect(panel.querySelector('.e-sheet__handle')).toBeNull();
  });

  it('offers the choice of the language between « Effets » and the shortcuts', () => {
    const { panel } = renderPanel();

    expect(
      [...panel.querySelectorAll('[role="group"], .settings__rule, section')].map(
        part => part.getAttribute('role') ?? part.tagName.toLowerCase()
      )
    ).toEqual(['group', 'hr', 'group', 'hr', 'section']);
    expect(
      screen.getAllByRole('group').map(group => group.getAttribute('aria-labelledby'))
    ).toEqual([screen.getByText('Effets').id, screen.getByText('Langue').id]);
  });

  it.each(['calculator.issoufi.fr', 'calculator.example.workers.dev'])(
    'offers no language on the live site, at %s, until the whole app speaks English',
    hostname => {
      renderWithStore({ ui: <SettingsPanel hostname={hostname} /> });

      expect(screen.getByRole('group', { name: 'Effets' })).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Langue' })).toBeNull();
      expect(screen.getAllByRole('separator')).toHaveLength(1);
    }
  );

  it('writes its title, « Fermer » and its settings in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderWithStore({ ui: <SettingsPanel /> });

    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Effects' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('gives the focus to « Fermer » first (Sheet guideline)', () => {
    renderPanel();

    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('closes with « Fermer », then gives the focus back to the button that opened it', () => {
    const { store, opener } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(isOpen(store)).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('leaves the focus on the page when the button that opened it is gone', () => {
    const { store, opener } = renderPanel();

    opener.remove();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(isOpen(store)).toBe(false);
    expect(document.body).toHaveFocus();
  });

  it('closes with Escape, which the browser sends as a cancel', () => {
    const { store, panel } = renderPanel();
    const cancel = new Event('cancel', { cancelable: true });

    act(() => {
      panel.dispatchEvent(cancel);
    });

    expect(isOpen(store)).toBe(false);
    expect(cancel.defaultPrevented).toBe(true);
  });

  it('closes on a press that starts and ends beside it, and not on itself', () => {
    const { store, panel } = renderPanel();

    fireEvent.pointerDown(panel, { clientX: 600, clientY: 300 });
    fireEvent.click(panel, { clientX: 600, clientY: 300 });

    expect(isOpen(store)).toBe(true);

    fireEvent.pointerDown(panel, { clientX: 100, clientY: 300 });
    fireEvent.click(panel, { clientX: 100, clientY: 300 });

    expect(isOpen(store)).toBe(false);
  });

  it('never follows a drag as a modal', () => {
    const { store, panel } = renderPanel();

    fireEvent.pointerDown(panel, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 200 });
    fireEvent.pointerMove(panel, { clientY: 600 });
    fireEvent.pointerUp(panel);

    expect(panel.style.transform).toBe('');
    expect(isOpen(store)).toBe(true);
  });

  describe('as a sheet', () => {
    it('rises from the bottom with its handle, hidden from screen readers', () => {
      const { panel } = renderPanel({ showsModal: false });

      expect(panel).toHaveClass('e-sheet', 'settings');
      expect(panel).not.toHaveClass('e-modal');
      expect(panel.querySelector('.e-sheet__handle')).toHaveAttribute('aria-hidden', 'true');
    });

    it('follows a drag downwards, then closes from a quarter of its height', () => {
      const { store, panel } = renderPanel({ showsModal: false });
      const handle = panel.querySelector('.e-sheet__handle');
      if (!handle) throw new Error('the handle is rendered');

      fireEvent.pointerDown(handle, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 210 });
      fireEvent.pointerMove(panel, { clientY: 260 });

      expect(panel.style.transform).toBe('translateY(50px)');

      fireEvent.pointerMove(panel, { clientY: 210 + SHEET_BOX.height / 4 });
      fireEvent.pointerUp(panel);

      expect(isOpen(store)).toBe(false);
    });

    it('closes on a press on the scrim, above it', () => {
      const { store, panel } = renderPanel({ showsModal: false });

      fireEvent.pointerDown(panel, {
        pointerId: MOUSE_POINTER_ID,
        button: 0,
        clientX: 100,
        clientY: SHEET_BOX.y - 10
      });
      fireEvent.click(panel, { clientX: 100, clientY: SHEET_BOX.y - 10 });

      expect(isOpen(store)).toBe(false);
    });

    it('never moves from a press on a segment', () => {
      const { store, panel } = renderPanel({ showsModal: false });

      fireEvent.pointerDown(screen.getByRole('button', { name: 'Doux' }), {
        pointerId: MOUSE_POINTER_ID,
        button: 0,
        clientY: 400
      });
      fireEvent.pointerMove(panel, { clientY: 800 });

      expect(panel.style.transform).toBe('');
      expect(isOpen(store)).toBe(true);
    });

    it('leaves a drag on its body to the scroll, as the list of the history does', () => {
      const { store, panel } = renderPanel({ showsModal: false });

      for (const target of [screen.getByText('Chiffres'), getBody(panel)]) {
        fireEvent.pointerDown(target, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 400 });
        fireEvent.pointerMove(panel, { clientY: 800 });
        fireEvent.pointerUp(panel);
      }

      expect(panel.style.transform).toBe('');
      expect(panel).not.toHaveClass('is-dragging');
      expect(isOpen(store)).toBe(true);
    });
  });

  it('scrolls its body alone to the list of the shortcuts when opened on it', () => {
    stubShortcutsLayout();
    const { panel } = renderPanel({ section: 'shortcuts' });

    expect(getBody(panel).scrollTop).toBe(SHORTCUTS_HEADING_TOP - BODY_TOP);
    expect(panel.scrollTop).toBe(0);
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('stays at the top when opened from « Réglages »', () => {
    stubShortcutsLayout();
    const { panel } = renderPanel({ section: 'effects' });

    expect(getBody(panel).scrollTop).toBe(0);
  });

  it('plays a preview burst from the segment chosen, on a canvas of its own', () => {
    const { store, panel } = renderPanel();
    const canvas = panel.querySelector('canvas');

    fireEvent.click(screen.getByRole('button', { name: 'Doux' }));

    expect(store.getState().effects.setting).toBe('soft');
    expect(playPreview).toHaveBeenCalledExactlyOnceWith({
      setting: 'soft',
      origin: { x: 0, y: 0 }
    });
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(vi.mocked(usePreviewSparks).mock.lastCall?.[0].current).toBe(canvas);
  });
});
