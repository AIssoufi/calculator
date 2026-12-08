import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConnectionPill } from './ConnectionPill';

describe('ConnectionPill', () => {
  it('shows nothing while the connection is up', () => {
    const { container } = render(<ConnectionPill />);

    expect(container).toBeEmptyDOMElement();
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
