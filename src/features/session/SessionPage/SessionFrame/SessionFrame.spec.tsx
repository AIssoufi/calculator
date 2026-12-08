import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { SessionFrame } from './SessionFrame';

describe('SessionFrame', () => {
  it('shows the logo, which is no heading, the screen and the footer', () => {
    const { container } = renderWithStore({
      ui: (
        <SessionFrame>
          <h1>Écran</h1>
        </SessionFrame>
      )
    });

    expect(screen.getByText('Calculatrice')).toHaveClass('e-logo');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveTextContent('Écran');
    expect(screen.getByRole('link', { name: 'Code source sur GitHub' })).toBeInTheDocument();
    expect(container.querySelectorAll('canvas')).toHaveLength(2);
  });

  it('shows an empty screen without children', () => {
    renderWithStore({ ui: <SessionFrame /> });

    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });
});
