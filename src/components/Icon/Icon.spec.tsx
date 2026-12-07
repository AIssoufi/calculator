import { render } from '@testing-library/react';

import { Icon } from './Icon';

/** Outline of the `x` icon of Lucide. */
const X_PATH = 'M18 6 6 18M6 6l12 12';

describe('Icon', () => {
  it('draws its outline in the color of its text, hidden from assistive technologies', () => {
    const { container } = render(<Icon path={X_PATH} />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg?.querySelector('path')).toHaveAttribute('d', X_PATH);
  });

  it('draws nothing without outline, rather than failing', () => {
    const { container } = render(<Icon />);

    expect(container.querySelector('path')).toHaveAttribute('d', '');
  });
});
