import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SyncPill } from './SyncPill';

describe('SyncPill', () => {
  it('shows the state of the sync and the count of what waits', () => {
    render(<SyncPill status="offline" pendingCount={3} />);

    expect(screen.getByText('Hors ligne · 3 en attente')).toHaveClass('e-pill', 'e-pill--offline');
  });

  it('renders nothing for a sync that failed, or without props', () => {
    const { container, rerender } = render(<SyncPill status="failed" />);

    expect(container).toBeEmptyDOMElement();

    rerender(<SyncPill />);

    expect(container).toBeEmptyDOMElement();
  });
});
