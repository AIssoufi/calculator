// Helpers of the tests of the effects: the real tokens of the app, and a 2D context that records
// what is drawn, since jsdom draws nothing on a canvas.
import tokensCss from '../../styles/tokens.css?raw';

import { getEffectsRuntime } from './runtime';
import type { EffectTokens } from './types';
import { readEffectTokens } from './utils/effectTokens';

/** A CSS variable of `tokens.css`, `--name: value;`. */
const CUSTOM_PROPERTY_PATTERN = /(--[a-z0-9-]+):\s*([^;]+);/g;

/** The CSS variables of `src/styles/tokens.css`, by name with their leading `--`. */
export const TOKEN_VALUES: ReadonlyMap<string, string> = new Map(
  [...tokensCss.matchAll(CUSTOM_PROPERTY_PATTERN)].map(([, name, value]) => [name, value.trim()])
);

/** Reads a CSS variable of `tokens.css` as `getPropertyValue` does: `''` when it does not exist. */
export const readTokenProperty = (name: string): string => TOKEN_VALUES.get(name) ?? '';

/** The effect tokens of the app, as the engine reads them. */
export const createTestTokens = (): EffectTokens =>
  readEffectTokens({ readProperty: readTokenProperty });

/** A call made on a {@link FakeContext}: the method and its arguments. */
export interface ContextCall {
  /** Name of the method. */
  method: string;
  /** Its arguments. */
  args: unknown[];
  /** Values of the drawing properties when it was called. */
  state: { fillStyle: unknown; strokeStyle: unknown; globalAlpha: number; composite: string };
}

/** A 2D context that records its calls, with the drawing properties of a real one. */
export interface FakeContext {
  /** The calls, in order. */
  calls: ContextCall[];
  /** Pixels that `getImageData` returns, and their size. */
  imageData: { data: Uint8ClampedArray; width: number; height: number };
  /** Calls of a method. */
  callsOf: (method: string) => ContextCall[];
  /** Forgets the calls. */
  reset: () => void;
}

/** Methods of a 2D context that the effects call, which the fake records. */
const RECORDED_METHODS = [
  'arc',
  'beginPath',
  'clearRect',
  'clip',
  'fill',
  'fillRect',
  'fillText',
  'lineTo',
  'moveTo',
  'rect',
  'restore',
  'save',
  'setTransform',
  'stroke'
] as const;

/**
 * Creates a 2D context that records its calls, to stand for the one of a canvas in jsdom.
 *
 * @returns The context, typed as a real one, and its record.
 */
export const createFakeContext = (): CanvasRenderingContext2D & FakeContext => {
  const record: FakeContext = {
    calls: [],
    imageData: { data: new Uint8ClampedArray(0), width: 0, height: 0 },
    callsOf: method => record.calls.filter(call => call.method === method),
    reset: () => {
      record.calls.length = 0;
    }
  };
  const context = Object.assign(record, {
    fillStyle: '' as unknown,
    strokeStyle: '' as unknown,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineWidth: 1,
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    getImageData: () => record.imageData
  });

  for (const method of RECORDED_METHODS) {
    Object.assign(context, {
      [method]: (...args: unknown[]) => {
        record.calls.push({
          method,
          args,
          state: {
            fillStyle: context.fillStyle,
            strokeStyle: context.strokeStyle,
            globalAlpha: context.globalAlpha,
            composite: context.globalCompositeOperation
          }
        });
      }
    });
  }

  return context as unknown as CanvasRenderingContext2D & FakeContext;
};

/** A media query of `matchMedia` whose result the test changes. */
export interface FakeMediaQueryList {
  /** Whether it matches now. */
  matches: boolean;
  /** Number of `change` listeners attached. */
  listenerCount: () => number;
  /** Changes the result, and calls the listeners as the browser does. */
  change: (matches: boolean) => void;
}

/**
 * Replaces `window.matchMedia`, which jsdom matches against a fixed screen of 1024 × 768, with a
 * query whose result the test sets.
 *
 * @param matches - Whether the query matches at start.
 * @returns The query, which every call of `matchMedia` gives.
 */
export const stubMatchMedia = (matches: boolean): FakeMediaQueryList => {
  const listeners = new Set<() => void>();
  const query = {
    matches,
    media: '',
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    listenerCount: () => listeners.size,
    change: (next: boolean) => {
      query.matches = next;
      listeners.forEach(listener => listener());
    }
  };

  vi.stubGlobal('matchMedia', () => query);

  return query;
};

/** Frames that `requestAnimationFrame` asked for, which the test runs at the times it chooses. */
export interface FrameQueue {
  /** Number of frames waiting. */
  pending: () => number;
  /** Runs the frames waiting, at a time of the clock of the frames. */
  run: (now: number) => void;
}

/**
 * Replaces `requestAnimationFrame` and `cancelAnimationFrame` with a queue that the test runs.
 *
 * @returns The queue.
 */
export const stubAnimationFrames = (): FrameQueue => {
  const callbacks = new Map<number, FrameRequestCallback>();
  let nextId = 1;

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = nextId;

    nextId += 1;
    callbacks.set(id, callback);

    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));

  return {
    pending: () => callbacks.size,
    run: now => {
      const waiting = [...callbacks.values()];

      callbacks.clear();
      waiting.forEach(callback => callback(now));
    }
  };
};

/**
 * Creates a canvas of jsdom whose 2D context is a {@link createFakeContext}, with the size of a
 * box of the viewport.
 *
 * @param size - Size of its box, in CSS pixels.
 * @returns The canvas and its context.
 */
export const createTestCanvas = (size: { width: number; height: number }) => {
  const canvas = document.createElement('canvas');
  const context = createFakeContext();

  vi.spyOn(canvas, 'getContext').mockReturnValue(context);
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, ...size })
  );

  return { canvas, context };
};

/**
 * Creates a source of randomness that gives the values in turn, then starts again: the tests know
 * what each particle draws.
 *
 * @param values - Values from 0 included to 1 excluded.
 * @returns A function like `Math.random`.
 */
export const createSequence = (values: readonly number[]) => {
  let index = 0;

  return () => {
    const value = values[index % values.length] ?? 0;

    index += 1;

    return value;
  };
};

/**
 * Creates an engine whose methods are spies, at an intensity.
 *
 * @param intensity - Its intensity. @default 1
 * @returns The engine.
 */
export const createFakeSparks = (intensity = 1) => ({
  intensity,
  burst: vi.fn(),
  ring: vi.fn(),
  lineClear: vi.fn(),
  dissolve: vi.fn(),
  shards: vi.fn(),
  trail: vi.fn(),
  wave: vi.fn(),
  ambient: vi.fn(),
  setIntensity: vi.fn(),
  destroy: vi.fn()
});

/**
 * Creates engines of the page whose methods are spies, with the tokens of the app.
 *
 * @param intensity - Intensity of both engines. @default 1
 * @returns The engines and the tokens.
 */
export const createFakeRuntime = (intensity = 1) => ({
  ambient: createFakeSparks(intensity),
  fx: createFakeSparks(intensity),
  tokens: createTestTokens()
});

/**
 * Makes `getComputedStyle` of the root of the page give the tokens of `tokens.css`, which jsdom
 * never loads; other elements keep their computed style.
 */
export const stubTokenStyles = () => {
  const realGetComputedStyle = window.getComputedStyle.bind(window);

  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudoElement) =>
    element === document.documentElement
      ? ({ getPropertyValue: readTokenProperty } as CSSStyleDeclaration)
      : realGetComputedStyle(element, pseudoElement)
  );
};

/**
 * Longest wait for the particle engine, in milliseconds: its first `import()` in a test file
 * transforms the whole engine, longer than the 1 s that `vi.waitFor` waits by default.
 */
const ENGINE_LOAD_TIMEOUT = 5000;

/**
 * Waits until the particle engine, which `useEffectsRuntime` loads with `import()`, has created the
 * engines of the page.
 *
 * @returns The engines of the page.
 */
export const waitForEffectsRuntime = () =>
  vi.waitFor(
    () => {
      const runtime = getEffectsRuntime();

      if (!runtime) {
        throw new Error('The particle engine is not loaded yet');
      }

      return runtime;
    },
    { timeout: ENGINE_LOAD_TIMEOUT }
  );
