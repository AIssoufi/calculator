import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { selectShownToast } from '../../toast/toastSlice';
import { closeSettingsPanel, openSettingsPanel } from '../settingsSlice';
import { SettingsPanelHost } from './SettingsPanelHost';

prepareLazyChunk(() => import('../SettingsPanel/SettingsPanel'));

/** Whether the chunk of the panel fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../SettingsPanel', async importOriginal => {
  const original = await importOriginal<typeof import('../SettingsPanel')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazySettingsPanel() {
      return chunk.fails ? failing : original.LazySettingsPanel;
    }
  };
});

describe('SettingsPanelHost', () => {
  afterEach(() => {
    chunk.fails = false;
    vi.restoreAllMocks();
  });

  it('renders nothing while the panel is closed', () => {
    const { container } = renderWithStore({ ui: <SettingsPanelHost /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('loads the panel once it opens, and takes it away once it closes', async () => {
    const { store, container } = renderWithStore({ ui: <SettingsPanelHost /> });

    act(() => {
      store.dispatch(openSettingsPanel('effects'));
    });
    // The panel loads its code on demand, which can take over a second on a loaded machine: wait
    // for that load, after which act lets React render the panel and run the effect that opens it.
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('dialog', { name: 'Réglages' })).toBeVisible();

    act(() => {
      store.dispatch(closeSettingsPanel());
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('closes, and says « Réglages indisponibles » with « Recharger », when the panel fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    chunk.fails = true;
    const { store, container } = renderWithStore({ ui: <SettingsPanelHost /> });

    act(() => {
      store.dispatch(openSettingsPanel('shortcuts'));
    });

    await vi.waitFor(() => expect(store.getState().settings.openSection).toBeNull());
    expect(selectShownToast(store.getState())).toMatchObject({
      message: 'Réglages indisponibles',
      tone: 'error',
      action: { label: 'Recharger' }
    });
    expect(container).toBeEmptyDOMElement();
  });
});
