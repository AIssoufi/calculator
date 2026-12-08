import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithStore } from '../../testUtils';
import { CalculatorPage } from './CalculatorPage';

describe('CalculatorPage', () => {
  it('shows the header, the calculator and the footer', () => {
    renderWithStore({ ui: <CalculatorPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Calculatrice' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Calculatrice' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Code source sur GitHub' })).toBeInTheDocument();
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
});
