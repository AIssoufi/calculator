import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../app/testUtils';
import { prepareExplanationButton } from '../../explanation/testUtils';
import { selectShownToast } from '../../toast/toastSlice';
import { SoloRoute } from './SoloRoute';

prepareExplanationButton();

/** Whether the chunk of the sessions fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../SessionPage', async importOriginal => {
  const original = await importOriginal<typeof import('../SessionPage')>();

  /** Stands for the page of a session, saying whether it starts as the host. */
  const SessionPage = ({ startsHosting = false }: { startsHosting?: boolean }) => (
    <p>{startsHosting ? 'Session prepared' : 'Session joined'}</p>
  );

  return {
    ...original,
    loadSessionCode: () =>
      chunk.fails
        ? Promise.reject(new Error('Failed to fetch dynamically imported module'))
        : Promise.resolve({ SessionPage })
  };
});

/** The button of the header that opens a session. */
const getStartButton = () => screen.getByRole('button', { name: 'Calculer à plusieurs' });

describe('SoloRoute', () => {
  afterEach(() => {
    chunk.fails = false;
  });

  it('shows the calculator with « Calculer à plusieurs » after « Se connecter », as the Main mockup', () => {
    renderWithStore({ ui: <SoloRoute /> });

    const tools = screen.getByRole('navigation', { name: 'Outils' });

    expect(tools.querySelectorAll('button')[0]).toBe(
      screen.getByRole('button', { name: 'Se connecter' })
    );
    expect(tools.querySelectorAll('button')[1]).toBe(getStartButton());
    expect(screen.getByRole('region', { name: 'Calculatrice' })).toBeInTheDocument();
  });

  it('shows the page of a session that this browser hosts once its code loads', async () => {
    const { user } = renderWithStore({ ui: <SoloRoute /> });

    await user.click(getStartButton());

    expect(await screen.findByText('Session prepared')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Calculatrice' })).toBeNull();
  });

  it('keeps the calculator, and says « Session indisponible » with « Recharger », when the code fails to load', async () => {
    chunk.fails = true;
    const { store, user } = renderWithStore({ ui: <SoloRoute /> });

    await user.click(getStartButton());
    await act(() => Promise.resolve());

    expect(selectShownToast(store.getState())).toMatchObject({
      message: 'Session indisponible',
      tone: 'error',
      action: { label: 'Recharger' }
    });
    expect(getStartButton()).toBeInTheDocument();
  });
});
