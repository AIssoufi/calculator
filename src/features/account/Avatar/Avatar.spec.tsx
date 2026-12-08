import { render } from '@testing-library/react';

import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the initial of the name, hidden from assistive technologies', () => {
    const { container } = render(<Avatar name="adam Issoufi" />);
    const avatar = container.firstElementChild;

    expect(avatar).toHaveTextContent('A');
    expect(avatar).toHaveAttribute('aria-hidden', 'true');
    expect(avatar).toHaveClass('e-avatar', 'e-avatar--me', 'avatar--md');
  });

  it('takes the size of « Mon compte »', () => {
    const { container } = render(<Avatar name="Élise" size="lg" />);

    expect(container.firstElementChild).toHaveTextContent('É');
    expect(container.firstElementChild).toHaveClass('avatar--lg');
  });

  it('shows an empty disc without a name', () => {
    const { container } = render(<Avatar />);

    expect(container.firstElementChild).toBeEmptyDOMElement();
  });
});
