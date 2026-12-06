import { clearEffectsRuntime, getEffectsRuntime, setEffectsRuntime } from './runtime';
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
});
