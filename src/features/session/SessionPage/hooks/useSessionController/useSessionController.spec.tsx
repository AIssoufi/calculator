import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { SessionController, SessionView } from '../../../client/types';
import { useSessionController } from './useSessionController';

/** A client whose view the test sets, with spies for its methods. */
const createFakeController = () => {
  const listeners = new Set<() => void>();
  let view: SessionView = { screen: 'connecting', hostName: null, isSlow: false, isPeeking: true };
  const controller: SessionController = {
    getSnapshot: () => view,
    subscribe: listener => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    start: vi.fn(),
    stop: vi.fn(),
    join: vi.fn(() => true),
    cancel: vi.fn(),
    host: vi.fn(),
    create: vi.fn(() => true),
    rename: vi.fn(() => true),
    chooseGuestRole: vi.fn(),
    remove: vi.fn(),
    end: vi.fn(),
    retry: vi.fn(),
    leave: vi.fn(),
    moveCursor: vi.fn(),
    getCursors: () => [],
    subscribeCursors: () => () => {},
    getKeyLights: () => ({}),
    subscribeKeyLights: () => () => {}
  };
  const show = (next: SessionView) => {
    view = next;
    listeners.forEach(listener => listener());
  };

  return { controller, show, listenerCount: () => listeners.size };
};

describe('useSessionController', () => {
  it('creates the client once and starts it', () => {
    const { controller } = createFakeController();
    const create = vi.fn(() => controller);
    const { result, rerender } = renderHook(() => useSessionController({ create }));

    rerender();

    expect(create).toHaveBeenCalledOnce();
    expect(controller.start).toHaveBeenCalledOnce();
    expect(result.current.controller).toBe(controller);
  });

  it('gives the view of the client, and each change of it', () => {
    const { controller, show } = createFakeController();
    const { result } = renderHook(() => useSessionController({ create: () => controller }));

    expect(result.current.view).toMatchObject({ screen: 'connecting' });

    act(() => show({ screen: 'solo' }));

    expect(result.current.view).toEqual({ screen: 'solo' });
  });

  it('stops the client and its subscription when the page goes', () => {
    const { controller, listenerCount } = createFakeController();
    const { unmount } = renderHook(() => useSessionController({ create: () => controller }));

    unmount();

    expect(controller.stop).toHaveBeenCalledOnce();
    expect(listenerCount()).toBe(0);
  });

  it('stops and starts the same client again under StrictMode', () => {
    const { controller } = createFakeController();

    renderHook(() => useSessionController({ create: () => controller }), { wrapper: StrictMode });

    expect(controller.start).toHaveBeenCalledTimes(2);
    expect(controller.stop).toHaveBeenCalledOnce();
  });
});
