import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SessionFooterTools } from './SessionFooterTools';

describe('SessionFooterTools', () => {
  it("shows « Quitter », named « Quitter la session », then « Inviter quelqu'un d'autre »", () => {
    render(<SessionFooterTools />);

    const [leave, invite] = screen.getAllByRole('button');

    expect(leave).toHaveAccessibleName('Quitter la session');
    expect(leave).toHaveTextContent(/^Quitter$/);
    expect(invite).toHaveAccessibleName("Inviter quelqu'un d'autre");
    expect(invite).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('leaves and opens Inviter', async () => {
    const onInvite = vi.fn();
    const onLeave = vi.fn();

    render(<SessionFooterTools onInvite={onInvite} onLeave={onLeave} />);
    await userEvent.click(screen.getByRole('button', { name: 'Quitter la session' }));
    await userEvent.click(screen.getByRole('button', { name: "Inviter quelqu'un d'autre" }));

    expect(onLeave).toHaveBeenCalledOnce();
    expect(onInvite).toHaveBeenCalledOnce();
  });

  it('does nothing without actions', async () => {
    render(<SessionFooterTools />);

    await userEvent.click(screen.getByRole('button', { name: 'Quitter la session' }));
    await userEvent.click(screen.getByRole('button', { name: "Inviter quelqu'un d'autre" }));

    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
