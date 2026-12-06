import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';

import { setupStore } from '../../../app/store';
import { pressDigit } from '../../calculator/calculatorSlice';
import { chooseEffectsSetting } from '../effectsSlice';
import { getEffectsRuntime } from '../runtime';
import {
  createFakeContext,
  stubAnimationFrames,
  stubMatchMedia,
  stubTokenStyles,
  type FrameQueue,
  type FakeMediaQueryList
} from '../testUtils';
import { Effects } from './Effects';

let motionQuery: FakeMediaQueryList;
let frames: FrameQueue;

/** Renders the canvases with a store of their own, in `StrictMode` when asked. */
const renderEffects = ({ isStrict = false } = {}) => {
  const store = setupStore();
  const tree = (
    <Provider store={store}>
      <Effects />
    </Provider>
  );

  return { store, ...render(isStrict ? <StrictMode>{tree}</StrictMode> : tree) };
};

beforeEach(() => {
  motionQuery = stubMatchMedia(false);
  frames = stubAnimationFrames();
  stubTokenStyles();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => createFakeContext());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Effects', () => {
  it('renders the canvas of the dust, then the one of the bursts, hidden from screen readers', () => {
    const { container } = renderEffects();
    const canvases = [...container.querySelectorAll('canvas')];

    expect(canvases.map(canvas => canvas.className)).toEqual([
      'e-particles e-particles--ambient',
      'e-particles e-particles--fx'
    ]);

    for (const canvas of canvases) {
      expect(canvas).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('starts the dust, and makes its engines known to the listeners while mounted', () => {
    const { unmount } = renderEffects();

    expect(getEffectsRuntime()).not.toBeNull();
    expect(frames.pending()).toBe(1);

    unmount();

    expect(getEffectsRuntime()).toBeNull();
  });

  it.each([false, true])(
    'leaves no listener nor animation frame behind at unmount (StrictMode: %j)',
    isStrict => {
      const { unmount } = renderEffects({ isStrict });

      expect(motionQuery.listenerCount()).toBe(2);

      unmount();

      expect(motionQuery.listenerCount()).toBe(0);
      expect(frames.pending()).toBe(0);
    }
  );

  it('plays the effects of a key on its engines', () => {
    const { store } = renderEffects();
    const burst = vi.spyOn(getEffectsRuntime()!.fx, 'burst');

    document.body.insertAdjacentHTML('beforeend', '<button data-key-id="digit-7">7</button>');
    store.dispatch(pressDigit('7'));

    expect(burst).toHaveBeenCalledOnce();
  });

  it('follows the setting of the store, live', () => {
    const { store } = renderEffects();
    const intensity = () => [
      getEffectsRuntime()?.ambient.intensity,
      getEffectsRuntime()?.fx.intensity
    ];

    expect(intensity()).toEqual([1, 1]);

    act(() => {
      store.dispatch(chooseEffectsSetting('soft'));
    });
    expect(intensity()).toEqual([0.4, 0.4]);

    act(() => {
      store.dispatch(chooseEffectsSetting('off'));
    });
    expect(intensity()).toEqual([0, 0]);
  });

  it('follows the system setting while none is chosen, and again once it is reset', () => {
    const { store } = renderEffects();
    const fxIntensity = () => getEffectsRuntime()?.fx.intensity;

    motionQuery.change(true);
    expect(fxIntensity()).toBe(0);

    act(() => {
      store.dispatch(chooseEffectsSetting('full'));
    });
    expect(fxIntensity()).toBe(1);

    act(() => {
      store.dispatch(chooseEffectsSetting(null));
    });
    expect(fxIntensity()).toBe(0);
  });
});
