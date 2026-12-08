import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConnectionPill } from './ConnectionPill';

describe('ConnectionPill', () => {
  it('shows « En direct » in lime while the connection is up, by default', () => {
    render(<ConnectionPill />);

    expect(screen.getByText('En direct')).toHaveClass('e-pill', 'e-pill--live');
  });

  it('shows « En direct » for a state it does not know', () => {
    render(<ConnectionPill connection={'unknown' as never} />);

    expect(screen.getByText('En direct')).toBeInTheDocument();
  });

  it('shows « Hors ligne » in red while the connection is lost', () => {
    render(<ConnectionPill connection="lost" />);

    expect(screen.getByText('Hors ligne')).toHaveClass('e-pill', 'e-pill--offline');
  });

  it('shows « Reconnexion… » in cyan during an attempt', () => {
    render(<ConnectionPill connection="reconnecting" />);

    expect(screen.getByText('Reconnexion…')).toHaveClass('e-pill', 'e-pill--sync');
  });
});
