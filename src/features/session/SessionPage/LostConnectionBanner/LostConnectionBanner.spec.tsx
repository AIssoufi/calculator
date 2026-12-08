import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LostConnectionBanner } from './LostConnectionBanner';

describe('LostConnectionBanner', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows nothing while the connection is up', () => {
    const { container } = render(<LostConnectionBanner />);

    expect(container).toBeEmptyDOMElement();
  });

  it('alerts that the connection is lost, and counts down to the next attempt', () => {
    const { container } = render(<LostConnectionBanner connection="lost" retryAt={5_000} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Connexion perdue. Vos calculs continuent sur cet appareil.'
    );
    expect(container.querySelector('.e-banner--lost')).toHaveTextContent(
      'Nouvelle tentative dans 5 s.'
    );

    act(() => vi.advanceTimersByTime(2_000));

    expect(container.querySelector('.e-banner--lost')).toHaveTextContent(
      'Nouvelle tentative dans 3 s.'
    );
  });

  it('keeps the countdown out of the alert, so that it is not read every second', () => {
    render(<LostConnectionBanner connection="lost" retryAt={5_000} />);

    expect(screen.getByRole('alert')).not.toHaveTextContent('Nouvelle tentative');
    expect(screen.getByText(/Nouvelle tentative/)).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows no countdown without the time of the next attempt', () => {
    render(<LostConnectionBanner connection="lost" />);

    expect(screen.queryByText(/Nouvelle tentative/)).toBeNull();
  });

  it('tries at once on « Réessayer »', () => {
    const onRetry = vi.fn();

    render(<LostConnectionBanner connection="lost" retryAt={5_000} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows « Reconnexion… » with a spinner during an attempt, the alert kept but hidden', () => {
    const { container, rerender } = render(
      <LostConnectionBanner connection="lost" retryAt={5_000} />
    );
    const alert = screen.getByRole('alert');

    rerender(<LostConnectionBanner connection="reconnecting" />);

    expect(screen.getByRole('alert')).toBe(alert);
    expect(alert).toHaveClass('visually-hidden');
    expect(container.querySelector('.e-banner')).toHaveTextContent('Reconnexion…');
    expect(container.querySelector('.e-banner--lost')).toBeNull();
    expect(container.querySelector('.e-spinner')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
  });
});
