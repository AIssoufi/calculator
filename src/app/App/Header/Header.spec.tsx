import { render, screen } from '@testing-library/react';

import { Header } from './Header';

describe('Header', () => {
  it('is the banner of the page', () => {
    render(<Header />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('shows the heading of the page, Calculatrice, as the label of the logo', () => {
    render(<Header />);
    const heading = screen.getByRole('heading', { level: 1, name: 'Calculatrice' });

    expect(screen.getByRole('banner')).toContainElement(heading);
    expect(heading).not.toHaveClass('visually-hidden');
  });

  it('hides the dot of the logo from screen readers', () => {
    const { container } = render(<Header />);

    expect(container.querySelector('.header__dot')).toHaveAttribute('aria-hidden', 'true');
  });

  it('holds no button nor link of a feature not delivered yet', () => {
    render(<Header />);

    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryAllByRole('link')).toEqual([]);
  });
});
