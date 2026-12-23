import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { DemoGuide } from './DemoGuide';

describe('DemoGuide', () => {
  it('tells the first moment by default, in the only status', () => {
    render(<DemoGuide />);

    expect(screen.getByRole('region', { name: 'Commandes de la démonstration' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Pythagore et Hypatie, chacun sur son écran, partagent la même calculatrice.'
    );
    expect(screen.getByText('1 sur 4')).toBeInTheDocument();
  });

  it('goes through its two buttons with the keyboard, the way out first', async () => {
    const user = userEvent.setup();
    const onLeave = vi.fn();
    const onNext = vi.fn();
    render(<DemoGuide momentIndex={1} onLeave={onLeave} onNext={onNext} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Quitter la démonstration' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Suivant' })).toHaveFocus();
    await user.keyboard(' ');

    expect(onLeave).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('turns « Suivant » into « Revoir » at the last moment, without losing the focus', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DemoGuide momentIndex={2} />);

    await user.click(screen.getByRole('button', { name: 'Suivant' }));
    rerender(<DemoGuide momentIndex={3} />);

    expect(screen.getByRole('button', { name: 'Revoir' })).toHaveFocus();
    expect(screen.getByText('4 sur 4')).toBeInTheDocument();
  });

  it('says nothing for a moment out of the script', () => {
    render(<DemoGuide momentIndex={9} />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
