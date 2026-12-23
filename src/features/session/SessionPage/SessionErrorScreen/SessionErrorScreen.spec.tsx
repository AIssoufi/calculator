import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SessionErrorScreen } from './SessionErrorScreen';

/** Renders the page with spies for its three actions. */
const renderScreen = (props: Parameters<typeof SessionErrorScreen>[0] = {}) => {
  const handlers = { onSolo: vi.fn(), onOpenHistory: vi.fn(), onRetry: vi.fn() };

  render(<SessionErrorScreen {...handlers} {...props} />);

  return { ...handlers, user: userEvent.setup() };
};

describe('SessionErrorScreen', () => {
  it('shows a session that does not exist by default, its title focused', () => {
    renderScreen();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cette session n’existe plus' })
    ).toHaveFocus();
  });

  it('opens the solo calculator from a link to it', async () => {
    const { user, onSolo } = renderScreen({ reason: 'ended', hostName: 'Adam' });
    const link = screen.getByRole('link', { name: 'Ouvrir la calculatrice' });

    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveClass('e-btn--primary');

    await user.click(link);

    expect(onSolo).toHaveBeenCalledOnce();
  });

  it('opens the history', async () => {
    const { user, onOpenHistory } = renderScreen({ reason: 'inactive' });

    await user.click(screen.getByRole('link', { name: 'Voir mon historique' }));

    expect(onOpenHistory).toHaveBeenCalledOnce();
  });

  it('tries a full session again with a button', async () => {
    const { user, onRetry, onSolo } = renderScreen({ reason: 'full' });

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await user.click(screen.getByRole('link', { name: 'Calculer seul en attendant' }));

    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSolo).toHaveBeenCalledOnce();
  });

  it('opens the link again after a minute away', async () => {
    const { user, onRetry } = renderScreen({ reason: 'disconnected' });

    await user.click(screen.getByRole('button', { name: 'Rouvrir le lien' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('names the host who removed the participant', () => {
    renderScreen({ reason: 'removed', hostName: 'Adam' });

    expect(
      screen.getByRole('heading', { name: 'Adam vous a retiré de la session' })
    ).toBeInTheDocument();
  });

  it('says when the sessions come back', () => {
    renderScreen({ reason: 'unavailable', retryAt: new Date(2026, 11, 9, 1, 0).getTime() });

    expect(screen.getByText(/Elles reviennent à 01:00\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calculer seul' })).toHaveClass('e-btn--primary');
  });

  it('offers the demonstration while the sessions are unavailable', async () => {
    const onOpenDemo = vi.fn();
    const { user } = renderScreen({ reason: 'unavailable', onOpenDemo });

    await user.click(screen.getByRole('button', { name: 'Voir une démonstration' }));

    expect(onOpenDemo).toHaveBeenCalledOnce();
  });

  it.each(['unknown', 'ended', 'full', 'inactive', 'disconnected'] as const)(
    'does not offer the demonstration for the reason %s',
    reason => {
      renderScreen({ reason });

      expect(screen.queryByRole('button', { name: 'Voir une démonstration' })).toBeNull();
    }
  );

  it('hides its icon from assistive technologies', () => {
    const { container } = render(<SessionErrorScreen />);

    expect(container.querySelector('.session-error__icon svg')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
  });

  it('works without handlers', async () => {
    const user = userEvent.setup();

    render(<SessionErrorScreen reason="full" />);
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await user.click(screen.getByRole('link', { name: 'Calculer seul en attendant' }));

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
