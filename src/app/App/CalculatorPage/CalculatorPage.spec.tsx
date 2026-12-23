import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubMatchMedia } from '../../../features/effects/testUtils';
import { prepareExplanationButton } from '../../../features/explanation/testUtils';
import { renderWithStore } from '../../testUtils';
import { CalculatorPage } from './CalculatorPage';

prepareExplanationButton();

describe('CalculatorPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the header, the calculator and the footer', () => {
    renderWithStore({ ui: <CalculatorPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Calculatrice' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Calculatrice' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Présentation du projet (en anglais)' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Code source' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Par Issoufi Adam' })).toBeInTheDocument();
  });

  it('shows the state of the connection in the header, and the banner under it', () => {
    const { container } = renderWithStore({
      ui: (
        <CalculatorPage
          status={<span>Hors ligne</span>}
          banner={<div role="alert">Connexion perdue.</div>}
        />
      )
    });

    expect(
      within(container.querySelector('.header') as HTMLElement).getByText('Hors ligne')
    ).toBeInTheDocument();
    expect(container.querySelector('.header + [role="alert"]')).toHaveTextContent(
      'Connexion perdue.'
    );
  });

  it('gives the header its tools and its crowded layout, and the footer its tools', () => {
    renderWithStore({
      ui: (
        <CalculatorPage
          tools={<button type="button">Inviter</button>}
          footerTools={<button type="button">Quitter</button>}
          hidesSettingsOnPhone
        />
      )
    });

    expect(screen.getByRole('banner')).toHaveClass('header--crowded');
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Inviter' })
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Quitter' })
    ).toBeInTheDocument();
  });

  it('gives the calculator its overlay and the corner of its screen', () => {
    renderWithStore({
      ui: (
        <CalculatorPage
          calculatorOverlay={<div className="overlay" />}
          screenCorner={<span className="corner">Sarah</span>}
        />
      )
    });

    const body = screen.getByRole('region', { name: 'Calculatrice' });

    expect(body.querySelector('.overlay')).not.toBeNull();
    expect(body.querySelector('.e-screen .corner')).toHaveTextContent('Sarah');
  });

  it('explains the order of the operations in the corner of the screen by default (#413)', () => {
    renderWithStore({ ui: <CalculatorPage /> });

    const button = screen.getByRole('button', { name: 'Calcul de gauche à droite' });

    expect(button.closest('.e-screen')).not.toBeNull();
  });

  it('shows the history panel it is given beside the calculator, on the desktop', () => {
    stubMatchMedia(true);
    renderWithStore({
      ui: <CalculatorPage historyPanel={<aside aria-label="Historique de la session" />} />
    });

    expect(screen.getByRole('complementary')).toHaveAccessibleName('Historique de la session');
  });

  it('makes the result a live region, unless a shared session announces it itself', () => {
    const { unmount } = renderWithStore({ ui: <CalculatorPage /> });

    expect(
      screen.getByRole('region', { name: 'Calculatrice' }).querySelector('[role="status"]')
    ).not.toBeNull();

    unmount();
    renderWithStore({ ui: <CalculatorPage isResultLive={false} /> });

    expect(
      screen.getByRole('region', { name: 'Calculatrice' }).querySelector('[role="status"]')
    ).toBeNull();
  });
});
