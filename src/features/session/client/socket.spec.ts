import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HEARTBEAT_REQUEST, HEARTBEAT_RESPONSE } from '../constants';
import { HEARTBEAT_INTERVAL_MS, HEARTBEAT_TIMEOUT_MS } from './constants';
import { openSessionSocket } from './socket';
import { FakeSocket } from './testUtils';

/** Opens a connection on a fake socket, with spies for its callbacks. */
const openFake = () => {
  const fake = new FakeSocket();
  const onOpen = vi.fn();
  const onMessage = vi.fn();
  const onDrop = vi.fn();
  const connection = openSessionSocket({ create: () => fake, onOpen, onMessage, onDrop });

  return { fake, connection, onOpen, onMessage, onDrop };
};

describe('openSessionSocket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tells when the connection opens', () => {
    const { fake, connection, onOpen } = openFake();

    expect(connection.isOpen()).toBe(false);

    fake.open();

    expect(onOpen).toHaveBeenCalledOnce();
    expect(connection.isOpen()).toBe(true);
  });

  it('sends a message as JSON once open', () => {
    const { fake, connection } = openFake();

    fake.open();
    connection.send({ type: 'key', key: 'digit-1' });

    expect(fake.sent).toEqual(['{"type":"key","key":"digit-1"}']);
  });

  it('drops a message while the connection opens', () => {
    const { fake, connection } = openFake();

    connection.send({ type: 'leave' });

    expect(fake.sent).toEqual([]);
  });

  it('keeps going when the browser refuses to send', () => {
    const { fake, connection } = openFake();

    fake.open();
    fake.send = () => {
      throw new DOMException('closing', 'InvalidStateError');
    };

    expect(() => connection.send({ type: 'leave' })).not.toThrow();
  });

  it('reads the messages of the session', () => {
    const { fake, onMessage } = openFake();

    fake.open();
    fake.receive({ type: 'refused', key: 'equals' });

    expect(onMessage).toHaveBeenCalledWith({ type: 'refused', key: 'equals' });
  });

  it('leaves out a message it cannot read', () => {
    const { fake, onMessage } = openFake();

    fake.open();
    fake.receive('not json');
    fake.receive({ type: 'unknown' });

    expect(onMessage).not.toHaveBeenCalled();
  });

  it('tells once when the network closes the connection', () => {
    const { fake, connection, onDrop } = openFake();

    fake.open();
    fake.disconnect();
    fake.disconnect();

    expect(onDrop).toHaveBeenCalledOnce();
    expect(connection.isOpen()).toBe(false);
  });

  it('tells a connection that never opened as dropped', () => {
    const { fake, onDrop } = openFake();

    fake.disconnect();

    expect(onDrop).toHaveBeenCalledOnce();
  });

  it('tells no drop and reads nothing more once closed on purpose', () => {
    const { fake, connection, onDrop, onMessage } = openFake();

    fake.open();
    connection.close();
    fake.receive({ type: 'refused', key: 'equals' });

    expect(fake.isClosedByPage).toBe(true);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
    expect(fake.hasListener('message')).toBe(false);
    expect(connection.isOpen()).toBe(false);
  });

  it('survives a socket that cannot close', () => {
    const { fake, connection } = openFake();

    fake.close = () => {
      throw new Error('already closed');
    };

    expect(() => connection.close()).not.toThrow();
  });

  describe('the heartbeat', () => {
    it('asks the session every interval', () => {
      const { fake, connection } = openFake();

      fake.open();
      connection.startHeartbeat();
      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

      expect(fake.sent).toEqual([HEARTBEAT_REQUEST]);
    });

    it('keeps the connection while the session answers', () => {
      const { fake, connection, onDrop } = openFake();

      fake.open();
      connection.startHeartbeat();

      for (let beat = 0; beat < 3; beat += 1) {
        vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
        fake.receive(HEARTBEAT_RESPONSE);
      }

      vi.advanceTimersByTime(HEARTBEAT_TIMEOUT_MS);

      expect(onDrop).not.toHaveBeenCalled();
    });

    it('counts any message of the session as an answer', () => {
      const { fake, connection, onDrop } = openFake();

      fake.open();
      connection.startHeartbeat();
      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
      fake.receive({ type: 'refused', key: 'equals' });
      vi.advanceTimersByTime(HEARTBEAT_TIMEOUT_MS);

      expect(onDrop).not.toHaveBeenCalled();
    });

    it('drops a connection that goes silent, and closes it', () => {
      const { fake, connection, onDrop } = openFake();

      fake.open();
      connection.startHeartbeat();
      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS + HEARTBEAT_TIMEOUT_MS);

      expect(onDrop).toHaveBeenCalledOnce();
      expect(fake.isClosedByPage).toBe(true);
    });

    it('stops once the connection is closed on purpose', () => {
      const { fake, connection } = openFake();

      fake.open();
      connection.startHeartbeat();
      connection.close();
      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3);

      expect(fake.sent).toEqual([]);
    });

    it('starts over rather than doubling when started again', () => {
      const { fake, connection } = openFake();

      fake.open();
      connection.startHeartbeat();
      connection.startHeartbeat();
      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

      expect(fake.sent).toEqual([HEARTBEAT_REQUEST]);
    });
  });
});
