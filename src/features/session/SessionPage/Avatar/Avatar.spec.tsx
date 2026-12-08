import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the initial of the participant in their color', () => {
    const { container } = render(<Avatar name="sarah" color="peer-1" />);

    expect(container.firstChild).toHaveTextContent('S');
    expect(container.firstChild).toHaveClass('e-avatar', 'is-peer-1');
    expect(container.firstChild).not.toHaveClass('e-avatar--lg');
  });

  it('shows the large avatar of the page « Rejoindre »', () => {
    const { container } = render(<Avatar name="Adam" size="lg" />);

    expect(container.firstChild).toHaveClass('e-avatar--lg', 'is-ink');
  });

  it('shows an empty disc in white without a name', () => {
    const { container } = render(<Avatar />);

    expect(container.firstChild).toHaveTextContent('');
    expect(container.firstChild).toHaveClass('is-ink');
  });
});
