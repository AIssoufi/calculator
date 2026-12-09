import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HistorySkeleton } from './HistorySkeleton';

describe('HistorySkeleton', () => {
  it('draws the search, the heading of a day and four rows, hidden from assistive technologies', () => {
    const { container } = render(<HistorySkeleton />);
    const skeleton = container.firstElementChild;

    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton?.querySelectorAll('.e-skel')).toHaveLength(6);
    expect(skeleton?.querySelectorAll('.e-hist-item')).toHaveLength(4);
  });
});
