import { render, screen } from '@testing-library/react';

import type { ShortcutKey } from '../types';
import { Kbd } from './Kbd';

/** Outline of a small icon, enough to draw a key in the tests. */
const ICON_PATH = 'M10 5h10v14H10z';

describe('Kbd', () => {
  it('writes the text of a key in a kbd', () => {
    const { container } = render(<Kbd shortcutKey={{ label: 'Échap' }} />);
    const key = container.querySelector('kbd');

    expect(key).toHaveTextContent('Échap');
    expect(key).toHaveClass('e-kbd');
    expect(key).not.toHaveClass('e-kbd--icon');
    expect(key?.querySelector('svg')).toBeNull();
  });

  it('draws a key with its icon, hidden, and its name for screen readers only', () => {
    const { container } = render(
      <Kbd shortcutKey={{ label: 'Retour arrière', iconPath: ICON_PATH }} />
    );
    const key = container.querySelector('kbd');

    expect(key).toHaveClass('e-kbd', 'e-kbd--icon');
    expect(key?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Retour arrière')).toHaveClass('visually-hidden');
  });

  it('draws the icon of a key without a name, rather than failing', () => {
    const { container } = render(<Kbd shortcutKey={{ label: '', iconPath: ICON_PATH }} />);

    expect(container.querySelector('kbd svg')).toBeInTheDocument();
  });

  it('renders nothing without a key, or for a key with neither text nor icon', () => {
    const empty: ShortcutKey = { label: '', iconPath: '' };

    for (const shortcutKey of [undefined, empty, {} as ShortcutKey]) {
      const { container, unmount } = render(<Kbd shortcutKey={shortcutKey} />);

      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });
});
