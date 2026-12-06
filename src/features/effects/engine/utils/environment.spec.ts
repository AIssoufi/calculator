import { stubMatchMedia } from '../../testUtils';
import { watchElementSize, watchReducedMotion, watchVisibility } from './environment';

/** Sets whether the document is hidden, as a change of tab does. */
const setHidden = (isHidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: isHidden });
  document.dispatchEvent(new Event('visibilitychange'));
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
});

describe('watchElementSize', () => {
  it('watches the element with a ResizeObserver, and disconnects it when stopped', () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    let notify = () => undefined as void;

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback;
        }

        observe = observe;
        disconnect = disconnect;
      }
    );

    const element = document.createElement('canvas');
    const onResize = vi.fn();
    const stop = watchElementSize({ element, onResize });

    notify();

    expect(observe).toHaveBeenCalledWith(element);
    expect(onResize).toHaveBeenCalledOnce();

    stop();

    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('falls back on the resize of the window without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    const onResize = vi.fn();
    const stop = watchElementSize({ element: document.createElement('canvas'), onResize });

    window.dispatchEvent(new Event('resize'));
    stop();
    window.dispatchEvent(new Event('resize'));

    expect(onResize).toHaveBeenCalledOnce();
  });
});

describe('watchReducedMotion', () => {
  it('gives the current setting, and each change of it, until stopped', () => {
    const query = stubMatchMedia(true);
    const onChange = vi.fn();
    const watch = watchReducedMotion(onChange);

    expect(watch.matches()).toBe(true);

    query.change(false);

    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(watch.matches()).toBe(false);

    watch.stop();

    expect(query.listenerCount()).toBe(0);
  });

  it('never asks for less motion without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    const watch = watchReducedMotion(vi.fn());

    expect(watch.matches()).toBe(false);
    expect(() => watch.stop()).not.toThrow();
  });
});

describe('watchVisibility', () => {
  it('calls back when the tab becomes visible again, not when it is hidden', () => {
    const onVisible = vi.fn();
    const stop = watchVisibility(onVisible);

    setHidden(true);
    expect(onVisible).not.toHaveBeenCalled();

    setHidden(false);
    expect(onVisible).toHaveBeenCalledOnce();

    stop();
    setHidden(true);
    setHidden(false);
    expect(onVisible).toHaveBeenCalledOnce();
  });
});
