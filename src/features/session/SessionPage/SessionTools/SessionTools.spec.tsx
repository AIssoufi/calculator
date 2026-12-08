import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import { SessionTools } from './SessionTools';

const SARAH = buildParticipant();

describe('SessionTools', () => {
  it('names the avatars as one picture, the others first and this browser last', () => {
    const { container } = render(<SessionTools participants={[HOST, OWN, SARAH]} you={OWN.id} />);

    expect(screen.getByRole('img')).toHaveAccessibleName('Participants : Adam, Sarah, vous');
    expect([...container.querySelectorAll('.e-avatar')].map(avatar => avatar.textContent)).toEqual([
      'A',
      'S',
      'K'
    ]);
    expect(container.querySelectorAll('.e-avatar--me')).toHaveLength(1);
    expect(container.querySelector('.e-avatar:last-child')).toHaveClass('e-avatar--me');
  });

  it('opens Inviter with « Inviter » and leaves with « Quitter la session »', async () => {
    const onInvite = vi.fn();
    const onLeave = vi.fn();

    render(
      <SessionTools participants={[HOST, OWN]} you={OWN.id} onInvite={onInvite} onLeave={onLeave} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Quitter la session' }));

    expect(onInvite).toHaveBeenCalledOnce();
    expect(onLeave).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Inviter' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    );
  });

  it('shows the buttons without avatars and does nothing without actions, given no props', async () => {
    render(<SessionTools />);

    expect(screen.queryByRole('img')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Quitter la session' }));

    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
