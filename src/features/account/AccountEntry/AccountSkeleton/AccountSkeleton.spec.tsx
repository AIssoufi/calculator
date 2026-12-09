import { render } from '@testing-library/react';

import { AccountSkeleton } from './AccountSkeleton';

describe('AccountSkeleton', () => {
  it('draws a round skeleton, hidden from assistive technologies', () => {
    const { container } = render(<AccountSkeleton />);
    const wrapper = container.firstElementChild;

    expect(wrapper).toHaveClass('account-skeleton');
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    expect(wrapper?.querySelector('.e-skel.account-skeleton__avatar')).not.toBeNull();
  });

  it('holds no text nor control', () => {
    const { container } = render(<AccountSkeleton />);

    expect(container).toHaveTextContent('');
    expect(container.querySelector('button, a, input')).toBeNull();
  });
});
