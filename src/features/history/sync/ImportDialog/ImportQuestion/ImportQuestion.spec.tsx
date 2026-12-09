import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { createTestEntries, createTestEntry } from '../../../testUtils';
import { ImportQuestion } from './ImportQuestion';

describe('ImportQuestion', () => {
  it('asks with the three newest calculations and the count of the others', () => {
    const entries = [
      createTestEntry({
        expression: [
          { type: 'number', value: '1250' },
          { type: 'operator', operator: '*' },
          { type: 'percent', value: '12' }
        ],
        result: '150'
      }),
      ...createTestEntries(11)
    ];

    render(<ImportQuestion offer={{ entries, entryCount: 12, noteCount: 3 }} />);

    expect(
      screen.getByText(
        '12 calculs et 3 notes sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
      )
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('1 250 × 12 %= 150');
    expect(screen.getByText('et 9 autres')).toBeInTheDocument();
    expect(
      screen.getByText('Sans import, ces calculs restent sur cet appareil et ne sont pas effacés.')
    ).toBeInTheDocument();
  });

  it('shows them all, without the line of the others, up to three', () => {
    const entries = createTestEntries(3);

    render(<ImportQuestion offer={{ entries, entryCount: 3, noteCount: 0 }} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByText(/^et \d+ autres?$/)).toBeNull();
  });

  it('imports or declines with its buttons', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onDecline = vi.fn();

    render(
      <ImportQuestion
        offer={{ entries: createTestEntries(1), entryCount: 1, noteCount: 0 }}
        onConfirm={onConfirm}
        onDecline={onDecline}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Ajouter à mon compte' }));
    await user.click(screen.getByRole('button', { name: 'Ne pas importer' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it('renders without props, and its buttons call nothing', async () => {
    const user = userEvent.setup();

    render(<ImportQuestion />);
    await user.click(screen.getByRole('button', { name: 'Ajouter à mon compte' }));

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
