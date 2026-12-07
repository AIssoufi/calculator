import {
  clearEffectsRuntime,
  getEffectsRuntime,
  setEffectsRuntime,
  waitForEffectsRuntime
} from './runtime';
import { createFakeRuntime } from './testUtils';

afterEach(() => {
  const runtime = getEffectsRuntime();

  if (runtime) {
    clearEffectsRuntime(runtime);
  }
});

describe('runtime', () => {
  it('knows no engines before a canvas is mounted', () => {
    expect(getEffectsRuntime()).toBeNull();
  });

  it('gives the engines registered, until they are cleared', () => {
    const runtime = createFakeRuntime();

    setEffectsRuntime(runtime);
    expect(getEffectsRuntime()).toBe(runtime);

    clearEffectsRuntime(runtime);
    expect(getEffectsRuntime()).toBeNull();
  });

  it('keeps the engines of a second mount when the first one is cleared after it', () => {
    const first = createFakeRuntime();
    const second = createFakeRuntime();

    setEffectsRuntime(first);
    setEffectsRuntime(second);
    clearEffectsRuntime(first);

    expect(getEffectsRuntime()).toBe(second);
  });

  it('gives the engines at once to what waits for them once registered', async () => {
    const runtime = createFakeRuntime();

    setEffectsRuntime(runtime);

    await expect(waitForEffectsRuntime()).resolves.toBe(runtime);
  });

  it('makes what waits for the engines wait until they are registered', async () => {
    const runtime = createFakeRuntime();
    const first = waitForEffectsRuntime();
    const second = waitForEffectsRuntime();

    setEffectsRuntime(runtime);

    await expect(first).resolves.toBe(runtime);
    await expect(second).resolves.toBe(runtime);
  });

  it('gives a waiter the engines registered first, not those of a later mount', async () => {
    const first = createFakeRuntime();
    const waiting = waitForEffectsRuntime();

    setEffectsRuntime(first);
    setEffectsRuntime(createFakeRuntime());

    await expect(waiting).resolves.toBe(first);
  });
});
