import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EndSession } from './EndSession';

/** The first button, which asks to end the session. */
const getAskButton = () =>
  screen.getByRole('button', { name: 'Terminer la session pour tout le monde' });

describe('EndSession', () => {
  it('asks first, with the warning as an alert, « Garder la session » taking the focus', async () => {
    const onEnd = vi.fn();

    render(<EndSession guestNames={['Sarah']} onEnd={onEnd} />);
    await userEvent.click(getAskButton());

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sarah verra « Cette session est terminée ». Les calculs restent dans votre historique.'
    );
    expect(screen.getByRole('button', { name: 'Garder la session' })).toHaveFocus();
    expect(onEnd).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Terminer' }));

    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('keeps the session with « Garder la session », the focus back on the first button', async () => {
    render(<EndSession guestNames={['Sarah', 'Karim']} />);
    await userEvent.click(getAskButton());

    expect(screen.getByRole('alert')).toHaveTextContent(/^Sarah et Karim verront/);

    await userEvent.click(screen.getByRole('button', { name: 'Garder la session' }));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(getAskButton()).toHaveFocus();
  });

  it('takes no focus at first', () => {
    render(<EndSession />);

    expect(getAskButton()).not.toHaveFocus();
  });

  it('does nothing while disabled, such as while the connection is lost', async () => {
    const onEnd = vi.fn();

    render(<EndSession isDisabled onEnd={onEnd} />);
    await userEvent.click(getAskButton());

    expect(getAskButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('ends nothing once disabled after the question', async () => {
    const onEnd = vi.fn();
    const { rerender } = render(<EndSession onEnd={onEnd} />);

    await userEvent.click(getAskButton());
    rerender(<EndSession isDisabled onEnd={onEnd} />);
    await userEvent.click(screen.getByRole('button', { name: 'Terminer' }));

    expect(screen.getByRole('button', { name: 'Terminer' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('warns about the history alone without guests, and ends without an action', async () => {
    render(<EndSession />);
    await userEvent.click(getAskButton());

    expect(screen.getByRole('alert')).toHaveTextContent(
      /^Les calculs restent dans votre historique\.$/
    );
    await expect(
      userEvent.click(screen.getByRole('button', { name: 'Terminer' }))
    ).resolves.toBeUndefined();
  });
});
