import { render, screen } from '@testing-library/react';

import indexHtml from '../../../../index.html?raw';
import { Footer } from './Footer';

/** The page of the app, as the browser reads it, where the symbols that the footer uses sit. */
const page = new DOMParser().parseFromString(indexHtml, 'text/html');

/** Gives the link to the presentation of the project. */
const getPresentationLink = () =>
  screen.getByRole('link', { name: 'Présentation du projet (en anglais)' });

/** Gives the link to the source code. */
const getSourceLink = () => screen.getByRole('link', { name: 'Code source' });

/** Gives the link to the site of the author. */
const getAuthorLink = () => screen.getByRole('link', { name: 'Par Issoufi Adam' });

describe('Footer', () => {
  it('is the content information of the page', () => {
    render(<Footer />);

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('links to the presentation, to the source code, then to the author, and only to them', () => {
    render(<Footer />);

    expect(screen.getAllByRole('link')).toEqual([
      getPresentationLink(),
      getSourceLink(),
      getAuthorLink()
    ]);
    expect(getPresentationLink()).toHaveAttribute(
      'href',
      'https://github.com/AIssoufi/calculator#readme'
    );
    expect(getSourceLink()).toHaveAttribute('href', 'https://github.com/AIssoufi/calculator');
    expect(getAuthorLink()).toHaveAttribute('href', 'https://issoufi.fr');
  });

  it('says that the presentation is in English, and nothing of the kind about the other links', () => {
    render(<Footer />);

    expect(getPresentationLink()).toHaveAttribute('hreflang', 'en');
    expect(getSourceLink()).not.toHaveAttribute('hreflang');
    expect(getAuthorLink()).not.toHaveAttribute('hreflang');
  });

  it('opens each link in the same tab, named by its own text', () => {
    render(<Footer />);

    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('target');
      expect(link).not.toHaveAttribute('aria-label');
    }
  });

  it('shows the tools it is given before the links, and no box for them without any', () => {
    const { container, rerender } = render(<Footer />);

    expect(container.querySelector('.footer__tools')).toBeNull();

    rerender(<Footer tools={<button type="button">Quitter</button>} />);

    expect(container.querySelector('.footer__tools + .footer__links')).toContainElement(
      getPresentationLink()
    );
    expect(container.querySelector('.footer__tools')).toContainElement(
      screen.getByRole('button', { name: 'Quitter' })
    );
  });

  it('draws the GitHub logo on the link to the source code alone, hidden from screen readers', () => {
    render(<Footer />);

    expect(getSourceLink().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(getPresentationLink().querySelector('svg')).toBeNull();
    expect(getAuthorLink().querySelector('svg')).toBeNull();
  });

  it('draws the GitHub logo from the symbol of the page, in the color of the link', () => {
    render(<Footer />);
    const use = getSourceLink().querySelector('svg > use');
    const symbol = page.querySelector('div[hidden] > svg > symbol#github-logo');

    const paths = Array.from(symbol?.querySelectorAll('path') ?? []);

    expect(use).toHaveAttribute('href', '#github-logo');
    // A parsed page has no window, which the matchers of jest-dom need: its attributes are read.
    expect(symbol?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(paths.map(path => path.getAttribute('fill'))).toEqual(['currentColor']);
    expect(paths[0]?.getAttribute('d')).toMatch(/^M12 \.297c-6\.63 0-12/);
  });
});
