import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';

import { loadRepeatPressGuard } from './loadRepeatPressGuard';
import { useRepeatPressGuard } from './useRepeatPressGuard';

vi.mock('./loadRepeatPressGuard');

/** Stands in for the chunk: its load ends when the test says so. */
const setup = () => {
  const stopGuarding = vi.fn();
  const guardRepeatPresses = vi.fn(() => stopGuarding);
  let resolve: (guard: typeof guardRepeatPresses) => void = () => {};
  let reject: (error: Error) => void = () => {};
  vi.mocked(loadRepeatPressGuard)
    .mockReset()
    .mockReturnValue(
      new Promise((onLoad, onError) => {
        resolve = onLoad;
        reject = onError;
      })
    );

  return {
    stopGuarding,
    guardRepeatPresses,
    endLoad: () => act(async () => resolve(guardRepeatPresses)),
    failLoad: () => act(async () => reject(new Error('offline')))
  };
};

describe('useRepeatPressGuard', () => {
  it('starts the guard once it is loaded, and stops it at unmount', async () => {
    const { guardRepeatPresses, stopGuarding, endLoad } = setup();
    const { rerender, unmount } = renderHook(useRepeatPressGuard);

    expect(guardRepeatPresses).not.toHaveBeenCalled();

    await endLoad();
    rerender();

    expect(guardRepeatPresses).toHaveBeenCalledTimes(1);
    expect(stopGuarding).not.toHaveBeenCalled();

    unmount();

    expect(stopGuarding).toHaveBeenCalledTimes(1);
  });

  it('starts nothing when the page is left before the guard is loaded', async () => {
    const { guardRepeatPresses, endLoad } = setup();
    const { unmount } = renderHook(useRepeatPressGuard);
    unmount();
    await endLoad();

    expect(guardRepeatPresses).not.toHaveBeenCalled();
  });

  it('starts a single guard under StrictMode', async () => {
    const { guardRepeatPresses, endLoad } = setup();
    renderHook(useRepeatPressGuard, { wrapper: StrictMode });
    await endLoad();

    expect(guardRepeatPresses).toHaveBeenCalledTimes(1);
  });

  it('leaves the page working when the guard does not load', async () => {
    const { guardRepeatPresses, failLoad } = setup();
    const { unmount } = renderHook(useRepeatPressGuard);
    await failLoad();

    expect(guardRepeatPresses).not.toHaveBeenCalled();
    expect(unmount).not.toThrow();
  });
});
