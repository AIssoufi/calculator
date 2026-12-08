import { canClearEntry } from '../../calculator/engine';
import { getKeyAction } from '../../calculator/keyIds';
import type { KeyId } from '../../calculator/types';
import { prefersReducedMotion } from '../../effects/engine/environment';
import type { Sparks } from '../../effects/engine/types';
import { playEffects } from '../../effects/playEffects';
import { getEffectsRuntime } from '../../effects/runtime';
import { shakeElement } from '../../effects/shake';
import type { EffectsRuntime } from '../../effects/types';
import { planEffects } from '../../effects/utils/planEffects';
import { parseTokenTime } from '../../effects/utils/tokens';
import { toColorProperty } from '../utils';
import {
  PEER_COLOR_PROPERTY,
  PEER_INITIAL_CLASS,
  PEER_KEY_CLASS,
  PEER_LIGHT_DURATION_TOKEN,
  REFUSED_KEY_CLASS
} from './constants';
import type { ParticipantColor } from '../types';
import type { PeerKeyFeedback } from './types';

/** Parameters of {@link tintRuntime}. */
export interface TintRuntimeParams {
  /** The engines of the page and their tokens. */
  runtime: EffectsRuntime;
  /** The color of the participant, as a CSS color. */
  color: string;
}

/** Parameters of {@link createPeerKeyFeedback}. */
export interface CreatePeerKeyFeedbackParams {
  /** Where to look for the keys. @default document */
  root?: ParentNode;
  /**
   * Gives the value of a CSS variable, by its name with its leading `--`, as
   * `getComputedStyle(document.documentElement).getPropertyValue` does.
   */
  readProperty: (name: string) => string;
  /** Gives the engines of the page, or `null` without canvases. @default getEffectsRuntime */
  getRuntime?: () => EffectsRuntime | null;
}

/** Gives the selector of a key, by its identifier. */
const toKeySelector = (key: KeyId) => `[data-key-id="${key}"]`;

/**
 * Gives the engines of the page painted in the color of a participant (`Presence` guideline: the
 * particles of another take their color): the colors of the families of keys, cyan, magenta and
 * amber, become theirs, white stays, and the red of an error stays red, as it means the error. The
 * ring and the sweep of `=`, whose colors the engine picks, get the color too.
 *
 * @returns Engines that draw on the same canvases, with the same intensity.
 */
export const tintRuntime = ({ runtime, color }: TintRuntimeParams): EffectsRuntime => {
  const colors = { ...runtime.tokens.colors, cyan: color, magenta: color, amber: color };
  const fx: Sparks = {
    ...runtime.fx,
    ring: params => runtime.fx.ring({ colors: [color], ...params }),
    lineClear: params => runtime.fx.lineClear({ colors: [color, color, colors.ink], ...params })
  };

  return { ...runtime, fx, tokens: { ...runtime.tokens, colors } };
};

/**
 * Creates what the page of a session shows of the keys it did not press: a key of another
 * participant lights up in their color for `dur-release` (`is-peer`), with their initial on its
 * corner when it is given, and plays its effects in that color; a key of this browser that the
 * session refused shakes, or glows red for `dur-shake` when the effects are off or the system asks
 * for less motion.
 *
 * @returns The two feedbacks of the keys.
 */
export const createPeerKeyFeedback = ({
  root = document,
  readProperty,
  getRuntime = getEffectsRuntime
}: CreatePeerKeyFeedbackParams): PeerKeyFeedback => {
  const lightFor = ({ element, className, durationMs }: LightForParams) => {
    element.classList.add(className);
    setTimeout(() => {
      element.classList.remove(className);
    }, durationMs);
  };

  return {
    playPeerKey: ({ key, color, before, after, initial }) => {
      const element = root.querySelector<HTMLElement>(toKeySelector(key));
      const colorProperty = toColorProperty(color);

      if (element) {
        const durationMs = parseTokenTime(readProperty(PEER_LIGHT_DURATION_TOKEN));

        element.style.setProperty(PEER_COLOR_PROPERTY, `var(${colorProperty})`);
        lightFor({ element, className: PEER_KEY_CLASS, durationMs });

        if (initial) {
          showInitial({ element, initial, color, durationMs });
        }
      }

      const runtime = getRuntime();
      const action = getKeyAction({ keyId: key, canClearEntry: canClearEntry(before.engine) });
      const plan = planEffects({ action, before: before.engine, after: after.engine });
      const cssColor = readProperty(colorProperty).trim();

      if (runtime && plan && cssColor !== '') {
        playEffects({ plan, runtime: tintRuntime({ runtime, color: cssColor }), root });
      }
    },
    shakeKey: key => {
      const element = root.querySelector<HTMLElement>(toKeySelector(key));
      const runtime = getRuntime();

      if (!element || !runtime) {
        return;
      }

      const { shakeDistance } = runtime.tokens.sizes;
      const duration = runtime.tokens.durations.shake;
      const canShake = runtime.fx.intensity > 0 && !prefersReducedMotion();

      if (canShake) {
        shakeElement({ element, distance: shakeDistance, duration });
      } else {
        lightFor({ element, className: REFUSED_KEY_CLASS, durationMs: duration });
      }
    }
  };
};

/** Parameters of {@link showInitial}. */
interface ShowInitialParams {
  /** The key that another participant pressed. */
  element: HTMLElement;
  /** Their initial. */
  initial: string;
  /** Their color. */
  color: ParticipantColor;
  /** How long the initial stays, in milliseconds: as long as the key stays lit. */
  durationMs: number;
}

/**
 * Puts the initial of another participant on the corner of the key they pressed, on a small disc
 * in their color, as the CollabMobile mockup draws it, until the key goes out; the initial of an
 * earlier press of that key gives way to it. The disc is hidden from screen readers, which never
 * hear the keys of the others (R16), so the name of the key stays its label.
 */
const showInitial = ({ element, initial, color, durationMs }: ShowInitialParams) => {
  const disc = element.ownerDocument.createElement('span');

  element.querySelector(`.${PEER_INITIAL_CLASS}`)?.remove();
  disc.className = `e-avatar e-avatar--sm is-${color} ${PEER_INITIAL_CLASS}`;
  disc.setAttribute('aria-hidden', 'true');
  disc.textContent = initial;
  element.append(disc);
  setTimeout(() => {
    disc.remove();
  }, durationMs);
};

/** Parameters of the light of a key, which goes out by itself. */
interface LightForParams {
  /** The key. */
  element: HTMLElement;
  /** The class that lights it. */
  className: string;
  /** How long it stays lit, in milliseconds. */
  durationMs: number;
}
