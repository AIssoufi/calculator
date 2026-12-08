import { render } from '@testing-library/react';

import { TEST_AUTHOR } from '../../../../testUtils';
import { RowAuthor } from './RowAuthor';

describe('RowAuthor', () => {
  it('renders nothing without an author', () => {
    const { container } = render(<RowAuthor />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for a calculation made alone', () => {
    const { container } = render(<RowAuthor author={null} name="Sarah" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the initial in the color of the author, named while the session lives', () => {
    const { container } = render(<RowAuthor author={TEST_AUTHOR} name="Sarah" />);
    const avatar = container.querySelector('.e-avatar');

    expect(avatar).toHaveTextContent(/^S$/);
    expect(avatar).toHaveClass('e-avatar--sm', 'is-peer-1');
    expect(avatar).not.toHaveClass('e-avatar--me');
    expect(avatar?.parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(avatar?.parentElement).toHaveAttribute('title', 'Sarah');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent(/^Sarah,$/);
  });

  it('calls another participant « Participant S » once the page forgot them', () => {
    const { container } = render(<RowAuthor author={TEST_AUTHOR} />);

    expect(container.querySelector('[title]')).toHaveAttribute('title', 'Participant S');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent(/^Participant S,$/);
  });

  it('outlines the person of this browser, and calls them « Vous »', () => {
    const { container } = render(
      <RowAuthor author={{ initial: 'K', color: 'peer-2', isSelf: true }} />
    );

    expect(container.querySelector('.e-avatar')).toHaveClass('e-avatar--me');
    expect(container.querySelector('.e-avatar')).toHaveTextContent(/^K$/);
    expect(container.querySelector('[title]')).toHaveAttribute('title', 'Vous');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent(/^Vous,$/);
  });
});
