import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { InviteButton } from './InviteButton';

describe('InviteButton', () => {
  it('says « Calculer à plusieurs » by default, and opens a dialog', () => {
    render(<InviteButton />);

    expect(screen.getByRole('button', { name: 'Calculer à plusieurs' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    );
  });

  it('shows the label it is given, as its name', () => {
    render(<InviteButton label="Inviter" />);

    expect(screen.getByRole('button', { name: 'Inviter' })).toHaveTextContent('Inviter');
  });

  it('calls its action at each press', async () => {
    const onClick = vi.fn();

    render(<InviteButton onClick={onClick} />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('does nothing without an action', async () => {
    render(<InviteButton />);

    await expect(userEvent.click(screen.getByRole('button'))).resolves.toBeUndefined();
  });

  it('adds the class it is given to its own', () => {
    render(<InviteButton className="session-tools__wide" />);

    expect(screen.getByRole('button')).toHaveClass(
      'e-chip',
      'invite-button',
      'session-tools__wide'
    );
  });

  it('draws its icon from the symbol of the page, hidden from assistive technologies', () => {
    const { container } = render(<InviteButton />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg > use')).toHaveAttribute('href', '#user-plus-icon');
  });
});
