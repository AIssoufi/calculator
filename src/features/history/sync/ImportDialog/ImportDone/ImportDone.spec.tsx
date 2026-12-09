import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ImportDone } from './ImportDone';

describe('ImportDone', () => {
  it('says what was imported, and focuses « Ouvrir la calculatrice »', () => {
    render(<ImportDone added={{ entryCount: 12, noteCount: 3 }} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      '12 calculs et 3 notes importés. Ils sont maintenant sur tous vos appareils.'
    );
    expect(screen.getByText('12 calculs et 3 notes importés.').tagName).toBe('STRONG');
    expect(screen.getByRole('button', { name: 'Ouvrir la calculatrice' })).toHaveFocus();
  });

  it('says that the calculations reach the other devices later while they wait for the server', () => {
    render(<ImportDone added={{ entryCount: 12, noteCount: 0, isPending: true }} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      '12 calculs ajoutés à votre compte. Ils rejoindront vos autres appareils dès que possible.'
    );
    expect(screen.getByText('12 calculs ajoutés à votre compte.').tagName).toBe('STRONG');
  });

  it('closes with « Ouvrir la calculatrice »', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<ImportDone added={{ entryCount: 1, noteCount: 0 }} onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Ouvrir la calculatrice' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders without props', () => {
    render(<ImportDone />);

    expect(screen.getByRole('status')).toHaveTextContent('Aucun calcul importé.');
  });
});
