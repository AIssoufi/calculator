import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { HOST, buildParticipant } from '../../client/testUtils';
import { MAX_NAME_LENGTH } from '../../constants';
import { JoinScreen } from './JoinScreen';

/** The participants of the Join mockup. */
const PARTICIPANTS = [HOST, buildParticipant()];

describe('JoinScreen', () => {
  it('shows the invitation of the host, who is there, and takes the focus on its title', () => {
    render(<JoinScreen participants={PARTICIPANTS} />);

    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Adam vous invite à calculer ensemble'
    });

    expect(title).toHaveFocus();
    expect(
      screen.getByText(
        'Adam et Sarah sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.'
      )
    ).toBeInTheDocument();
  });

  it('shows the initial of each participant, hidden from assistive technologies', () => {
    const { container } = render(<JoinScreen participants={PARTICIPANTS} />);
    const avatars = container.querySelectorAll('.e-avatar');

    expect([...avatars].map(avatar => avatar.textContent)).toEqual(['A', 'S']);
    expect(avatars[0]).toHaveClass('is-ink', 'e-avatar--lg');
    expect(avatars[1]).toHaveClass('is-peer-1');
    expect(container.querySelector('.e-presence')).toHaveAttribute('aria-hidden', 'true');
  });

  it('labels the field of the first name, with its help and its example', () => {
    render(<JoinScreen participants={PARTICIPANTS} />);

    const field = screen.getByRole('textbox', { name: 'Votre prénom' });

    expect(field).toHaveAccessibleDescription(
      'Visible par les autres participants pendant la session.'
    );
    expect(field).toHaveAttribute('placeholder', 'Ex. Karim');
    expect(field).toHaveAttribute('maxlength', String(MAX_NAME_LENGTH));
    expect(field).toHaveAttribute('autocomplete', 'given-name');
  });

  it('shows the small print', () => {
    render(<JoinScreen />);

    expect(screen.getByText(/^Pas besoin de compte\./)).toBeInTheDocument();
  });

  it('enters with the first name typed, by the button or the Enter key', async () => {
    const user = userEvent.setup();
    const onJoin = vi.fn();

    render(<JoinScreen participants={PARTICIPANTS} onJoin={onJoin} />);
    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim');
    await user.click(screen.getByRole('button', { name: 'Rejoindre la session' }));
    await user.keyboard('{Enter}');

    expect(onJoin).toHaveBeenNthCalledWith(1, 'Karim');
    expect(onJoin).toHaveBeenCalledTimes(2);
  });

  it('keeps the button disabled while the first name is empty once cleaned', async () => {
    const user = userEvent.setup();
    const onJoin = vi.fn();

    render(<JoinScreen participants={PARTICIPANTS} onJoin={onJoin} />);

    const button = screen.getByRole('button', { name: 'Rejoindre la session' });

    expect(button).toHaveAttribute('aria-disabled', 'true');

    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), '   ');
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(onJoin).not.toHaveBeenCalled();
  });

  it('enables the button once a first name is typed', async () => {
    const user = userEvent.setup();

    render(<JoinScreen />);
    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'K');

    expect(screen.getByRole('button', { name: 'Rejoindre la session' })).toHaveAttribute(
      'aria-disabled',
      'false'
    );
  });

  it('shows neither avatars nor text without a participant, and a title without a name', () => {
    const { container } = render(<JoinScreen />);

    expect(container.querySelector('.e-presence')).toBeNull();
    expect(container.querySelector('.session-join__text')).toBeNull();
    expect(
      screen.getByRole('heading', { name: 'Vous êtes invité à calculer ensemble' })
    ).toBeInTheDocument();
  });

  it('works without a handler', async () => {
    const user = userEvent.setup();

    render(<JoinScreen />);
    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim{Enter}');

    expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('Karim');
  });
});
