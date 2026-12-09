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

  describe("« Me connecter d'abord »", () => {
    it('shows under « Rejoindre la session » for a visitor, and opens the sign-in dialog', async () => {
      const user = userEvent.setup();
      const onSignIn = vi.fn();
      const onJoin = vi.fn();

      render(
        <JoinScreen participants={PARTICIPANTS} canSignIn onSignIn={onSignIn} onJoin={onJoin} />
      );

      const buttons = screen.getAllByRole('button');
      const signIn = screen.getByRole('button', { name: "Me connecter d'abord" });

      expect(buttons.map(button => button.textContent)).toEqual([
        'Rejoindre la session',
        "Me connecter d'abord"
      ]);
      expect(signIn).toHaveAttribute('type', 'button');
      expect(signIn).toHaveAttribute('aria-haspopup', 'dialog');
      expect(signIn.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

      await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim');
      await user.click(signIn);

      expect(onSignIn).toHaveBeenCalledOnce();
      expect(onJoin).not.toHaveBeenCalled();
    });

    it.each([
      ['by default', {}],
      ['once signed in, or while the app asks', { canSignIn: false }]
    ])('stays hidden %s', (_, props) => {
      render(<JoinScreen {...props} />);

      expect(screen.queryByRole('button', { name: "Me connecter d'abord" })).toBeNull();
      expect(screen.getByRole('button', { name: 'Rejoindre la session' })).toBeInTheDocument();
    });

    it('does nothing without a handler', async () => {
      const user = userEvent.setup();

      render(<JoinScreen canSignIn />);
      await user.click(screen.getByRole('button', { name: "Me connecter d'abord" }));

      expect(screen.getByRole('button', { name: "Me connecter d'abord" })).toBeInTheDocument();
    });
  });

  describe('the first name of the account', () => {
    it('is proposed in the field, and enters as it is', async () => {
      const user = userEvent.setup();
      const onJoin = vi.fn();

      render(<JoinScreen participants={PARTICIPANTS} accountName="Karim" onJoin={onJoin} />);

      expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('Karim');
      expect(screen.getByRole('button', { name: 'Rejoindre la session' })).toHaveAttribute(
        'aria-disabled',
        'false'
      );

      await user.click(screen.getByRole('button', { name: 'Rejoindre la session' }));

      expect(onJoin).toHaveBeenCalledWith('Karim');
    });

    it('may be changed before entering', async () => {
      const user = userEvent.setup();
      const onJoin = vi.fn();

      render(<JoinScreen accountName="Karim" onJoin={onJoin} />);

      const field = screen.getByRole('textbox', { name: 'Votre prénom' });

      await user.clear(field);
      await user.type(field, 'Kim{Enter}');

      expect(onJoin).toHaveBeenCalledWith('Kim');
    });

    it('does not come back into a field the person emptied', async () => {
      const user = userEvent.setup();

      render(<JoinScreen accountName="Karim" />);

      const field = screen.getByRole('textbox', { name: 'Votre prénom' });

      await user.clear(field);

      expect(field).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Rejoindre la session' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('fills the field when the account comes once the page shows', () => {
      const { rerender } = render(<JoinScreen />);

      rerender(<JoinScreen accountName="Karim" />);

      expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('Karim');
    });

    it('leaves alone what the person typed before the account came', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<JoinScreen />);

      await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Kim');
      rerender(<JoinScreen accountName="Karim" />);

      expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('Kim');
    });

    it('is cut to the length that a session accepts', () => {
      render(<JoinScreen accountName={'K'.repeat(MAX_NAME_LENGTH + 1)} />);

      expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue(
        'K'.repeat(MAX_NAME_LENGTH)
      );
    });

    it.each([
      ['empty', ''],
      ['blank', '   '],
      ['holding a control character', 'Ka\u0007rim']
    ])('leaves the field empty when it is %s', (_, accountName) => {
      render(<JoinScreen accountName={accountName} />);

      expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('');
    });
  });
});
