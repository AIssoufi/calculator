import { render, screen } from '@testing-library/react';

import { DemoHeader } from './DemoHeader';

describe('DemoHeader', () => {
  it('says that the people are not real, in the heading that takes the focus', () => {
    render(<DemoHeader />);

    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Démonstration · participants fictifs'
    });

    expect(title).toHaveFocus();
    expect(title).not.toHaveAccessibleDescription();
  });

  it('reads the sentence of the first moment with the heading', () => {
    render(
      <>
        <DemoHeader describedBy="sentence" />
        <p id="sentence">Pythagore et Hypatie</p>
      </>
    );

    expect(screen.getByRole('heading')).toHaveAccessibleDescription('Pythagore et Hypatie');
  });

  it('shows the two people to the eye only, and no button', () => {
    const { container } = render(<DemoHeader />);

    expect(container.querySelector('.demo-header__people')).toHaveTextContent('PH');
    expect(container.querySelector('.demo-header__people')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
