import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeRuntime, readTokenProperty, stubMatchMedia } from '../../effects/testUtils';
import type { EffectsRuntime } from '../../effects/engine/types';
import { createPeerKeyFeedback, playPeerEffects, tintRuntime, toKeySelector } from './peerFeedback';
import { EMPTY_CALCULATOR, stateAfter } from './testUtils';

/** The orange of the second guest, `--peer-2`. */
const PEER_2 = '#ff8a5c';

/** How long a key of another stays lit, `--dur-release`. */
const RELEASE_MS = 260;

/** The key 7 of a second participant, on an empty calculator. */
const PRESS = {
  key: 'digit-7',
  color: 'peer-2',
  before: EMPTY_CALCULATOR,
  after: stateAfter(['digit-7'])
} as const;

/** Renders the keys of the tests, and gives their container. */
const renderKeys = () => {
  const root = document.createElement('div');

  root.innerHTML =
    '<button data-key-id="digit-7">7</button><button data-key-id="equals">=</button>';
  document.body.append(root);

  return root;
};

/** Gives a key of the tests. */
const getKey = (root: HTMLElement, keyId: string) =>
  root.querySelector<HTMLElement>(`[data-key-id="${keyId}"]`) as HTMLElement;

/** Creates the feedback of the tests on fake engines. */
const setup = ({
  runtime = createFakeRuntime() as unknown as EffectsRuntime | null,
  readProperty = readTokenProperty
} = {}) => {
  const root = renderKeys();
  const keyLightBoard = { light: vi.fn() };
  const feedback = createPeerKeyFeedback({
    keyLightBoard,
    root,
    readProperty,
    getRuntime: () => runtime
  });

  return { root, feedback, keyLightBoard, runtime };
};

describe('tintRuntime', () => {
  it('paints the colors of the keys in the color of the participant, white and red kept', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const { colors } = tintRuntime({ runtime, color: PEER_2 }).tokens;

    expect(colors).toMatchObject({ cyan: PEER_2, magenta: PEER_2, amber: PEER_2 });
    expect(colors.ink).toBe(runtime.tokens.colors.ink);
    expect(colors.red).toBe(runtime.tokens.colors.red);
  });

  it('gives the ring and the sweep the color of the participant', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const tinted = tintRuntime({ runtime, color: PEER_2 });

    tinted.fx.ring({ x: 1, y: 2 });
    tinted.fx.lineClear({ x: 0, y: 0, width: 10 } as never);

    expect(runtime.fx.ring).toHaveBeenCalledWith({ x: 1, y: 2, colors: [PEER_2] });
    expect(runtime.fx.lineClear).toHaveBeenCalledWith(
      expect.objectContaining({ colors: [PEER_2, PEER_2, runtime.tokens.colors.ink] })
    );
  });

  it('leaves the engines of the page as they were', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const cyan = runtime.tokens.colors.cyan;

    tintRuntime({ runtime, color: PEER_2 });

    expect(runtime.tokens.colors.cyan).toBe(cyan);
  });
});

describe('toKeySelector', () => {
  it('finds a key by its identifier, whatever its characters', () => {
    const root = document.createElement('div');

    root.innerHTML = '<button data-key-id="operator-+"></button><button data-key-id="equals">';

    expect(root.querySelector(toKeySelector('operator-+'))).toBe(root.firstElementChild);
    expect(root.querySelector(toKeySelector('equals'))).toBe(root.lastElementChild);
  });
});

describe('playPeerEffects', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('plays the effects of the key in the color of the participant', () => {
    const root = renderKeys();
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;

    playPeerEffects({ ...PRESS, root, readProperty: readTokenProperty, runtime });

    expect(runtime.fx.burst).toHaveBeenCalledWith(
      expect.objectContaining({ colors: [PEER_2, PEER_2, runtime.tokens.colors.ink] })
    );
  });

  it('plays nothing without engines or without a color', () => {
    const root = renderKeys();
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;

    playPeerEffects({ ...PRESS, root, readProperty: () => ' ', runtime });

    expect(runtime.fx.burst).not.toHaveBeenCalled();
    expect(() =>
      playPeerEffects({ ...PRESS, root, readProperty: readTokenProperty, runtime: null })
    ).not.toThrow();
  });
});

describe('createPeerKeyFeedback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  describe('a key of another participant', () => {
    it.each(['H', null])('lights in their color for dur-release, with the initial %j', initial => {
      const { feedback, keyLightBoard } = setup();

      feedback.playPeerKey({ ...PRESS, initial });

      expect(keyLightBoard.light).toHaveBeenCalledExactlyOnceWith({
        key: 'digit-7',
        light: { type: 'peer', color: 'peer-2', initial },
        durationMs: RELEASE_MS
      });
    });

    it('plays its effects in their color', () => {
      const { feedback, runtime } = setup();

      feedback.playPeerKey({ ...PRESS, initial: null });

      expect(runtime?.fx.burst).toHaveBeenCalledWith(
        expect.objectContaining({ colors: [PEER_2, PEER_2, runtime?.tokens.colors.ink] })
      );
    });

    it('lights the key without effects before the engines exist', () => {
      const { feedback, keyLightBoard } = setup({ runtime: null });

      feedback.playPeerKey({ ...PRESS, initial: null });

      expect(keyLightBoard.light).toHaveBeenCalledOnce();
    });

    it('plays nothing for a key the page does not show', () => {
      const { feedback, runtime } = setup();

      expect(() =>
        feedback.playPeerKey({
          key: 'percent',
          color: 'peer-1',
          before: EMPTY_CALCULATOR,
          after: EMPTY_CALCULATOR,
          initial: null
        })
      ).not.toThrow();
      expect(runtime?.fx.burst).not.toHaveBeenCalled();
    });

    it('plays no effect in a color the page does not define', () => {
      const { feedback, runtime } = setup({ readProperty: () => '' });

      feedback.playPeerKey({ ...PRESS, initial: null });

      expect(runtime?.fx.burst).not.toHaveBeenCalled();
    });
  });

  describe('a refused key', () => {
    it('shakes', () => {
      const { root, feedback, keyLightBoard } = setup();
      const key = getKey(root, 'equals');
      const animate = vi.fn();

      key.animate = animate;
      feedback.shakeKey('equals');

      expect(animate).toHaveBeenCalledOnce();
      expect(keyLightBoard.light).not.toHaveBeenCalled();
    });

    it('glows red instead when the system asks for less motion', () => {
      const { root, feedback, keyLightBoard, runtime } = setup();
      const key = getKey(root, 'equals');

      stubMatchMedia(true);
      key.animate = vi.fn();
      feedback.shakeKey('equals');

      expect(key.animate).not.toHaveBeenCalled();
      expect(keyLightBoard.light).toHaveBeenCalledExactlyOnceWith({
        key: 'equals',
        light: { type: 'refused' },
        durationMs: runtime?.tokens.durations.shake
      });
    });

    it('glows red instead when the effects are off', () => {
      const { feedback, keyLightBoard } = setup({
        runtime: createFakeRuntime(0) as unknown as EffectsRuntime
      });

      feedback.shakeKey('digit-7');

      expect(keyLightBoard.light).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'digit-7', light: { type: 'refused' } })
      );
    });

    it('does nothing without the engines or the key', () => {
      const withoutEngines = setup({ runtime: null });
      const withoutKey = setup({ runtime: createFakeRuntime(0) as unknown as EffectsRuntime });

      withoutEngines.feedback.shakeKey('equals');
      withoutKey.feedback.shakeKey('percent');

      expect(withoutEngines.keyLightBoard.light).not.toHaveBeenCalled();
      expect(withoutKey.keyLightBoard.light).not.toHaveBeenCalled();
    });
  });
});
