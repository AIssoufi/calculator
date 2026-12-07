import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import { setupStore } from '../../store';
import { Header } from './Header';

/** Renders the header with a store of its own. */
const renderHeader = () =>
  render(
    <Provider store={setupStore()}>
      <Header />
    </Provider>
  );

describe('Header', () => {
  it('is the banner of the page', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('shows the heading of the page, Calculatrice, as the label of the logo', () => {
    renderHeader();
    const heading = screen.getByRole('heading', { level: 1, name: 'Calculatrice' });

    expect(screen.getByRole('banner')).toContainElement(heading);
    expect(heading).not.toHaveClass('visually-hidden');
  });

  it('hides the dot of the logo from screen readers', () => {
    const { container } = renderHeader();

    expect(container.querySelector('.header__dot')).toHaveAttribute('aria-hidden', 'true');
  });

  it('holds the button of the history in its tools, and no feature not delivered yet', () => {
    renderHeader();
    const tools = screen.getByRole('navigation', { name: 'Outils' });

    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'Historique' })
    ]);
    expect(tools).toContainElement(screen.getByRole('button', { name: 'Historique' }));
    expect(screen.queryAllByRole('link')).toEqual([]);
  });
});
