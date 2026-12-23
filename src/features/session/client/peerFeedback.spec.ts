import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeRuntime, readTokenProperty, stubMatchMedia } from '../../effects/testUtils';
import type { EffectsRuntime } from '../../effects/engine/types';
import {
  PEER_COLOR_PROPERTY,
  PEER_INITIAL_CLASS,
  PEER_KEY_CLASS,
  REFUSED_KEY_CLASS
} from './constants';
import {
  createPeerKeyFeedback,
  lightPeerKey,
  playPeerEffects,
  tintRuntime,
  toKeySelector
} from './peerFeedback';
import { EMPTY_CALCULATOR, stateAfter } from './testUtils';

/** The orange of the second guest, `--peer-2`. */
const PEER_2 = '#ff8a5c';

/** How long a key of another stays lit, `--dur-release`. */
const RELEASE_MS = 260;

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
const setup = ({ runtime = createFakeRuntime() as unknown as EffectsRuntime | null } = {}) => {
  const root = renderKeys();
  const feedback = createPeerKeyFeedback({
    root,
    readProperty: readTokenProperty,
    getRuntime: () => runtime
  });

  return { root, feedback, runtime };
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

describe('lightPeerKey', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('keeps the key lit in the color of the participant until it is put out', () => {
    const root = renderKeys();
    const key = getKey(root, 'digit-7');
    const putOut = lightPeerKey({ root, key: 'digit-7', color: 'peer-2', initial: 'H' });

    expect(key).toHaveClass(PEER_KEY_CLASS);
    expect(key.style.getPropertyValue(PEER_COLOR_PROPERTY)).toBe('var(--peer-2)');
    expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toHaveTextContent('H');

    putOut();

    expect(key).not.toHaveClass(PEER_KEY_CLASS);
    expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toBeNull();
  });

  it('shows no initial unless it is given, nor an empty one', () => {
    const root = renderKeys();

    lightPeerKey({ root, key: 'digit-7', color: 'peer-2' });
    lightPeerKey({ root, key: 'equals', color: 'peer-2', initial: '' });

    expect(root.querySelector(`.${PEER_INITIAL_CLASS}`)).toBeNull();
    expect(root.querySelectorAll(`.${PEER_KEY_CLASS}`)).toHaveLength(2);
  });

  it('does nothing for a key that the page does not hold', () => {
    const root = renderKeys();
    const putOut = lightPeerKey({ root, key: 'percent', color: 'peer-2', initial: 'H' });

    expect(putOut).not.toThrow();
    expect(root.querySelector(`.${PEER_KEY_CLASS}`)).toBeNull();
  });
});

describe('playPeerEffects', () => {
  /** The key 7 of a second participant, on an empty calculator. */
  const PRESS = {
    key: 'digit-7',
    color: 'peer-2',
    before: EMPTY_CALCULATOR,
    after: stateAfter(['digit-7'])
  } as const;

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('plays the effects of the key in the color of the participant, without lighting it', () => {
    const root = renderKeys();
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;

    playPeerEffects({ ...PRESS, root, readProperty: readTokenProperty, runtime });

    expect(runtime.fx.burst).toHaveBeenCalledWith(
      expect.objectContaining({ colors: [PEER_2, PEER_2, runtime.tokens.colors.ink] })
    );
    expect(root.querySelector(`.${PEER_KEY_CLASS}`)).toBeNull();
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
    it('lights up in their color for dur-release', () => {
      const { root, feedback } = setup();
      const key = getKey(root, 'digit-7');

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-2',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial: null
      });

      expect(key).toHaveClass(PEER_KEY_CLASS);
      expect(key.style.getPropertyValue(PEER_COLOR_PROPERTY)).toBe('var(--peer-2)');

      vi.advanceTimersByTime(RELEASE_MS);

      expect(key).not.toHaveClass(PEER_KEY_CLASS);
    });

    it('plays its effects in their color', () => {
      const { feedback, runtime } = setup();

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-2',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial: null
      });

      expect(runtime?.fx.burst).toHaveBeenCalledWith(
        expect.objectContaining({ colors: [PEER_2, PEER_2, runtime?.tokens.colors.ink] })
      );
    });

    it('lights the key without effects before the engines exist', () => {
      const { root, feedback } = setup({ runtime: null });

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-1',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial: null
      });

      expect(getKey(root, 'digit-7')).toHaveClass(PEER_KEY_CLASS);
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

    it('puts their initial on the corner of the key, in their color, until it goes out', () => {
      const { root, feedback } = setup();
      const key = getKey(root, 'digit-7');

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-1',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial: 'S'
      });

      const disc = key.querySelector(`.${PEER_INITIAL_CLASS}`);

      expect(disc).toHaveTextContent('S');
      expect(disc).toHaveClass('e-avatar', 'e-avatar--sm', 'is-peer-1');
      expect(disc).toHaveAttribute('aria-hidden', 'true');
      expect(key).toHaveAccessibleName('7');

      vi.advanceTimersByTime(RELEASE_MS - 1);

      expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).not.toBeNull();

      vi.advanceTimersByTime(1);

      expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toBeNull();
      expect(key).toHaveTextContent(/^7$/);
    });

    it('keeps one initial on a key pressed twice in a row, the latest one', () => {
      const { root, feedback } = setup();
      const key = getKey(root, 'digit-7');
      const press = (initial: string) =>
        feedback.playPeerKey({
          key: 'digit-7',
          color: 'peer-1',
          before: EMPTY_CALCULATOR,
          after: stateAfter(['digit-7']),
          initial
        });

      press('S');
      vi.advanceTimersByTime(RELEASE_MS / 2);
      press('L');

      expect(key.querySelectorAll(`.${PEER_INITIAL_CLASS}`)).toHaveLength(1);
      expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toHaveTextContent('L');

      vi.advanceTimersByTime(RELEASE_MS);

      expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toBeNull();
    });

    it.each([
      ['no initial', null],
      ['an empty initial', '']
    ])('puts nothing on the key for %s, as when their cursor names them', (_, initial) => {
      const { root, feedback } = setup();
      const key = getKey(root, 'digit-7');

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-1',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial
      });

      expect(key).toHaveClass(PEER_KEY_CLASS);
      expect(key.querySelector(`.${PEER_INITIAL_CLASS}`)).toBeNull();
    });

    it('plays no effect in a color the page does not define', () => {
      const root = renderKeys();
      const runtime = createFakeRuntime() as unknown as EffectsRuntime;
      const feedback = createPeerKeyFeedback({
        root,
        readProperty: () => '',
        getRuntime: () => runtime
      });

      feedback.playPeerKey({
        key: 'digit-7',
        color: 'peer-3',
        before: EMPTY_CALCULATOR,
        after: stateAfter(['digit-7']),
        initial: null
      });

      expect(runtime.fx.burst).not.toHaveBeenCalled();
    });
  });

  describe('a refused key', () => {
    it('shakes', () => {
      const { root, feedback } = setup();
      const key = getKey(root, 'equals');
      const animate = vi.fn();

      key.animate = animate;
      feedback.shakeKey('equals');

      expect(animate).toHaveBeenCalledOnce();
      expect(key).not.toHaveClass(REFUSED_KEY_CLASS);
    });

    it('glows red instead when the system asks for less motion', () => {
      const { root, feedback, runtime } = setup();
      const key = getKey(root, 'equals');

      stubMatchMedia(true);
      key.animate = vi.fn();
      feedback.shakeKey('equals');

      expect(key.animate).not.toHaveBeenCalled();
      expect(key).toHaveClass(REFUSED_KEY_CLASS);

      vi.advanceTimersByTime(runtime?.tokens.durations.shake ?? 0);

      expect(key).not.toHaveClass(REFUSED_KEY_CLASS);
    });

    it('glows red instead when the effects are off', () => {
      const root = renderKeys();
      const runtime = createFakeRuntime(0) as unknown as EffectsRuntime;
      const feedback = createPeerKeyFeedback({
        root,
        readProperty: readTokenProperty,
        getRuntime: () => runtime
      });

      feedback.shakeKey('digit-7');

      expect(getKey(root, 'digit-7')).toHaveClass(REFUSED_KEY_CLASS);
    });

    it('does nothing without the key or the engines', () => {
      const { root, feedback } = setup({ runtime: null });

      feedback.shakeKey('equals');
      feedback.shakeKey('percent');

      expect(getKey(root, 'equals')).not.toHaveClass(REFUSED_KEY_CLASS);
    });
  });
});
