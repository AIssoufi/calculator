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

  it('shows the small avatar of a row of the history', () => {
    const { container } = render(<Avatar name="Sarah" color="peer-1" size="sm" />);

    expect(container.firstChild).toHaveAttribute('class', 'e-avatar is-peer-1 e-avatar--sm');
  });

  it('outlines the person of this browser', () => {
    const { container } = render(<Avatar name="Karim" color="peer-2" size="sm" isSelf />);

    expect(container.firstChild).toHaveTextContent('K');
    expect(container.firstChild).toHaveClass('e-avatar--me', 'e-avatar--sm', 'is-peer-2');
  });

  it('takes the size of a target for the account in the header', () => {
    const { container } = render(<Avatar name="adam Issoufi" size="target" isSelf />);

    expect(container.firstChild).toHaveTextContent('A');
    expect(container.firstChild).toHaveAttribute(
      'class',
      'e-avatar is-ink e-avatar--target e-avatar--me'
    );
  });

  it('hides a decorative avatar from assistive technologies, and only that one', () => {
    const { container: decorative } = render(<Avatar name="Élise" size="lg" isDecorative />);
    const { container: named } = render(<Avatar name="Élise" size="lg" />);

    expect(decorative.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(named.firstChild).not.toHaveAttribute('aria-hidden');
  });

  it('keeps the size of the design system for a size it does not know', () => {
    const { container } = render(<Avatar name="Sarah" size={'xl' as never} />);

    expect(container.firstChild).toHaveAttribute('class', 'e-avatar is-ink');
  });

  it('shows an empty disc in white without a name', () => {
    const { container } = render(<Avatar />);

    expect(container.firstChild).toHaveTextContent('');
    expect(container.firstChild).toHaveClass('is-ink');
    expect(container.firstChild).toHaveAttribute('class', 'e-avatar is-ink');
  });
});
