import { render, screen } from '@testing-library/react';

import indexHtml from '../../../../index.html?raw';
import { Footer } from './Footer';

/** The page of the app, as the browser reads it, where the symbols that the footer uses sit. */
const page = new DOMParser().parseFromString(indexHtml, 'text/html');

describe('Footer', () => {
  it('is the content information of the page', () => {
    render(<Footer />);

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('links to the repository of the app, and only to it', () => {
    render(<Footer />);
    const links = screen.getAllByRole('link');

    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Code source sur GitHub');
    expect(links[0]).toHaveAttribute('href', 'https://github.com/AIssoufi/calculator');
  });

  it('shows the tools it is given before the link, and no box for them without any', () => {
    const { container, rerender } = render(<Footer />);

    expect(container.querySelector('.footer__tools')).toBeNull();

    rerender(<Footer tools={<button type="button">Quitter</button>} />);

    expect(container.querySelector('.footer__tools + a')).toBe(screen.getByRole('link'));
    expect(screen.getByRole('button', { name: 'Quitter' })).toBeInTheDocument();
  });

  it('hides the GitHub logo from screen readers', () => {
    render(<Footer />);
    const logo = screen.getByRole('link').querySelector('svg');

    expect(logo).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the GitHub logo from the symbol of the page, in the color of the link', () => {
    render(<Footer />);
    const use = screen.getByRole('link').querySelector('svg > use');
    const symbol = page.querySelector('div[hidden] > svg > symbol#github-logo');

    const paths = Array.from(symbol?.querySelectorAll('path') ?? []);

    expect(use).toHaveAttribute('href', '#github-logo');
    // A parsed page has no window, which the matchers of jest-dom need: its attributes are read.
    expect(symbol?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(paths.map(path => path.getAttribute('fill'))).toEqual(['currentColor']);
    expect(paths[0]?.getAttribute('d')).toMatch(/^M12 \.297c-6\.63 0-12/);
  });
});
