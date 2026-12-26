import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HOST, OWN, PEER_ID, buildParticipant } from '../../client/testUtils';
import { ScreenCorner } from './ScreenCorner';

const PARTICIPANTS = [HOST, buildParticipant(), OWN];

describe('ScreenCorner', () => {
  it('renders nothing without props', () => {
    const { container } = render(<ScreenCorner />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows who pressed the last key alone to who may calculate', () => {
    const { container } = render(
      <ScreenCorner participants={PARTICIPANTS} you={OWN.id} lastKeyBy={PEER_ID} />
    );

    expect(container).toHaveTextContent(/^SSarah$/);
    expect(screen.queryByText('Lecture seule')).toBeNull();
  });

  it('shows the pill alone before any key', () => {
    const { container } = render(
      <ScreenCorner isReadOnly participants={PARTICIPANTS} you={OWN.id} />
    );

    expect(container).toHaveTextContent(/^Lecture seule$/);
    expect(screen.getByText('Lecture seule')).toHaveClass('e-pill', { exact: true });
  });

  it('puts who pressed the last key after the pill, which screen readers read', () => {
    const { container } = render(
      <ScreenCorner isReadOnly participants={PARTICIPANTS} you={OWN.id} lastKeyBy={PEER_ID} />
    );

    expect(container).toHaveTextContent(/^Lecture seuleSSarah$/);
    expect(screen.getByText('Lecture seule').closest('[aria-hidden]')).toBeNull();
  });
});
