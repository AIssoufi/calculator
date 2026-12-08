import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConnectingScreen } from './ConnectingScreen';

describe('ConnectingScreen', () => {
  it('tells who it connects to, as a status', () => {
    render(<ConnectingScreen hostName="Adam" />);

    expect(screen.getAllByRole('status')[0]).toHaveTextContent("Connexion à la session d'Adam…");
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      "Connexion à la session d'Adam…"
    );
  });

  it('tells it connects without a name while the host is not known', () => {
    render(<ConnectingScreen />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Connexion à la session…');
  });

  it('shows neither the banner nor the solo button while the attempt is not slow', () => {
    render(<ConnectingScreen hostName="Adam" />);

    expect(screen.queryByText(/Votre connexion semble lente/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'Calculer seul en attendant' })).toBeNull();
  });

  it('says a slow attempt, and offers the solo calculator', async () => {
    const user = userEvent.setup();
    const onSolo = vi.fn();

    render(<ConnectingScreen hostName="Adam" isSlow onSolo={onSolo} />);

    expect(screen.getAllByRole('status')[1]).toHaveTextContent(
      "Ça prend plus de temps que d'habitude. Votre connexion semble lente."
    );

    const link = screen.getByRole('link', { name: 'Calculer seul en attendant' });

    expect(link).toHaveAttribute('href', '/');

    await user.click(link);

    expect(onSolo).toHaveBeenCalledOnce();
  });

  it('cancels', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<ConnectingScreen onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('hides the spinner from assistive technologies', () => {
    const { container } = render(<ConnectingScreen />);

    expect(container.querySelector('.e-spinner')).toHaveAttribute('aria-hidden', 'true');
  });

  it('works without handlers', async () => {
    const user = userEvent.setup();

    render(<ConnectingScreen isSlow />);
    await user.click(screen.getByRole('link', { name: 'Calculer seul en attendant' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });
});
