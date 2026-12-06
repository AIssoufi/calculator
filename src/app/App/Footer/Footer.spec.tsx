import { render, screen } from '@testing-library/react';

import { Footer } from './Footer';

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

  it('hides the GitHub logo from screen readers', () => {
    render(<Footer />);
    const logo = screen.getByRole('link').querySelector('svg');

    expect(logo).toHaveAttribute('aria-hidden', 'true');
  });
});
