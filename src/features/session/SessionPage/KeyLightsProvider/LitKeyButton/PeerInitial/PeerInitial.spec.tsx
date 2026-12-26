import { render, screen } from '@testing-library/react';

import { PeerInitial } from './PeerInitial';

describe('PeerInitial', () => {
  it('shows the initial in the color of the participant, hidden from screen readers', () => {
    render(<PeerInitial initial="S" color="peer-1" />);

    const disc = screen.getByText('S');

    expect(disc).toHaveClass('e-avatar', 'e-avatar--sm', 'is-peer-1', 'e-key__peer-initial');
    expect(disc).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes the white of the host by default', () => {
    render(<PeerInitial initial="A" />);

    expect(screen.getByText('A')).toHaveClass('is-ink');
  });

  it.each([undefined, null, ''])('renders nothing for the initial %j', initial => {
    const { container } = render(<PeerInitial initial={initial} />);

    expect(container).toBeEmptyDOMElement();
  });
});
