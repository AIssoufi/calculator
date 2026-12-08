import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HOST, OWN, PEER_ID, buildParticipant } from '../../client/testUtils';
import { KeyAuthor } from './KeyAuthor';

const SARAH = buildParticipant();
const PARTICIPANTS = [HOST, SARAH, OWN];

describe('KeyAuthor', () => {
  it('renders nothing without props', () => {
    const { container } = render(<KeyAuthor />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing before the first key', () => {
    const { container } = render(<KeyAuthor participants={PARTICIPANTS} you={OWN.id} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('names another participant with their avatar, in their color', () => {
    const { container } = render(
      <KeyAuthor participants={PARTICIPANTS} you={OWN.id} participantId={PEER_ID} />
    );
    const label = container.querySelector('.key-author');

    expect(label).toHaveTextContent(/^SSarah$/);
    expect(label).toHaveClass('is-peer-1');
    expect(label?.querySelector('.e-avatar')).toHaveClass('is-peer-1', 'e-avatar--sm');
    expect(label?.querySelector('.e-avatar')).not.toHaveClass('e-avatar--me');
  });

  it('names the host in ink', () => {
    const { container } = render(
      <KeyAuthor participants={PARTICIPANTS} you={OWN.id} participantId={HOST.id} />
    );

    expect(container.querySelector('.key-author')).toHaveClass('is-ink');
    expect(container.querySelector('.key-author')).toHaveTextContent('Adam');
  });

  it('says « Vous » for the person of this browser, with their outlined avatar', () => {
    const { container } = render(
      <KeyAuthor participants={PARTICIPANTS} you={OWN.id} participantId={OWN.id} />
    );
    const label = container.querySelector('.key-author');

    expect(label).toHaveTextContent(/^KVous$/);
    expect(label).toHaveClass('is-self');
    expect(label?.querySelector('.e-avatar')).toHaveClass('e-avatar--me');
  });

  it('is hidden from screen readers', () => {
    const { container } = render(
      <KeyAuthor participants={PARTICIPANTS} you={OWN.id} participantId={PEER_ID} />
    );

    expect(container.querySelector('.key-author')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders nothing once the participant left the session', () => {
    const { container } = render(
      <KeyAuthor participants={[HOST, OWN]} you={OWN.id} participantId={PEER_ID} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
