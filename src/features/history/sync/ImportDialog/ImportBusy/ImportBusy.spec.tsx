import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImportBusy } from './ImportBusy';

describe('ImportBusy', () => {
  it('says the import runs, in a region marked busy', () => {
    render(<ImportBusy entryCount={12} />);

    const region = screen.getByLabelText('Import en cours');

    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent('Import de 12 calculs…');
    expect(region.querySelectorAll('.e-skel')).toHaveLength(2);
  });

  it('renders without props', () => {
    render(<ImportBusy />);

    expect(screen.getByText('Import de 0 calculs…')).toBeInTheDocument();
  });
});
