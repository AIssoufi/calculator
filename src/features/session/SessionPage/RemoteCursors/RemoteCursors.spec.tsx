import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HOST, OWN, PEER_ID, buildParticipant, createFakeController } from '../../client/testUtils';
import { RemoteCursors } from './RemoteCursors';

const SARAH = buildParticipant();

/** A fake client in a session of Adam, Sarah and Karim, whose cursors the test sets. */
const setUp = () =>
  createFakeController({
    screen: 'live',
    connection: 'online',
    retryAt: null,
    sessionId: 'session',
    participants: [HOST, SARAH, OWN],
    you: OWN.id,
    guestRole: 'calculate',
    lastKeyBy: null,
    joinedAt: 0
  });

describe('RemoteCursors', () => {
  it('renders nothing without props', () => {
    const { container } = render(<RemoteCursors />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing while nobody moves a cursor', () => {
    const { controller } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('draws the cursor of another where it is, in their color, with their first name', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 0.25, y: 0.5 }, isAway: false }]);
    });

    const cursor = container.querySelector<HTMLElement>('.e-cursor');

    expect(cursor).toHaveClass('is-peer-1');
    expect(cursor).not.toHaveClass('is-away');
    expect(cursor?.style.left).toBe('25%');
    expect(cursor?.style.top).toBe('50%');
    expect(cursor).toHaveTextContent('Sarah');
  });

  it('greys a cursor that stays still, « Sarah · inactif »', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 1, y: 1 }, isAway: true }]);
    });

    const cursor = container.querySelector('.e-cursor');

    expect(cursor).toHaveClass('is-away');
    expect(cursor).toHaveTextContent('Sarah · inactif');
  });

  it('puts the first name and « · inactif » apart, so that only the name is cut', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 1, y: 1 }, isAway: true }]);
    });

    expect(container.querySelector('.e-cursor__name')?.textContent).toBe('Sarah');
    // The space opens the mention, which keeps it in its own box (`white-space: pre`).
    expect(container.querySelector('.e-cursor__away')?.textContent).toBe(' · inactif');
  });

  it('writes no « · inactif » for a cursor that moves', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 1, y: 1 }, isAway: false }]);
    });

    expect(container.querySelector('.e-cursor__name')?.textContent).toBe('Sarah');
    expect(container.querySelector('.e-cursor__away')).toBeNull();
  });

  it('drops « · inactif » once a still cursor moves again', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 1, y: 1 }, isAway: true }]);
    });
    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 0.5, y: 1 }, isAway: false }]);
    });

    expect(container.querySelector('.e-cursor')).not.toHaveClass('is-away');
    expect(container.querySelector('.e-cursor__flag')).toHaveTextContent(/^Sarah$/);
  });

  it('draws one cursor per participant, the host in ink', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([
        { participantId: PEER_ID, position: { x: 0, y: 0 }, isAway: false },
        { participantId: HOST.id, position: { x: 1, y: 0 }, isAway: false }
      ]);
    });

    const cursors = container.querySelectorAll('.e-cursor');

    expect(cursors).toHaveLength(2);
    expect(cursors[1]).toHaveClass('is-ink');
    expect(cursors[1]).toHaveTextContent('Adam');
  });

  it('is hidden from screen readers', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 0.5, y: 0.5 }, isAway: false }]);
    });

    expect(container.querySelector('.remote-cursors')).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes the new first name of a participant who renamed themselves', () => {
    const { controller, showCursors } = setUp();
    const { container, rerender } = render(
      <RemoteCursors source={controller} participants={[HOST, SARAH, OWN]} />
    );

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 0.5, y: 0.5 }, isAway: false }]);
    });
    rerender(
      <RemoteCursors source={controller} participants={[HOST, { ...SARAH, name: 'Sara' }, OWN]} />
    );

    expect(container.querySelector('.e-cursor__flag')).toHaveTextContent(/^Sara$/);
  });

  it('draws no cursor of a participant it does not know', () => {
    const { controller, showCursors } = setUp();
    const { container } = render(<RemoteCursors source={controller} participants={[HOST]} />);

    act(() => {
      showCursors([{ participantId: PEER_ID, position: { x: 0.5, y: 0.5 }, isAway: false }]);
    });

    expect(container).toBeEmptyDOMElement();
  });
});
