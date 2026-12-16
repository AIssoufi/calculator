import { KEYS_CLASS, RESULT_CLASS, SCREEN_CLASS } from '../calculator/constants';
import { EQUALS_BURST_SPEED, SPARK_SPEED, SPRAY } from './constants';
import { prefersReducedMotion } from './engine/environment';
import type { EffectsRuntime } from './engine/types';
import type { EffectsPlan, PlannedEffect, Point } from './types';
import {
  getCenter,
  getFont,
  getRect,
  getResultArea,
  getShardsOrigin,
  getSweepLine
} from './utils/geometry';
import { shakeElement } from './shake';

/** What {@link playEffects} needs. */
interface PlayEffectsParams {
  /** Effects of a key press. */
  plan: EffectsPlan;
  /** Engines of the page, and the tokens they read. */
  runtime: EffectsRuntime;
  /** Where to look for the key, the screen and the result. @default document */
  root?: ParentNode;
}

/** Elements of the page that the effects start from; `null` when one is missing. */
interface EffectElements {
  /** Key pressed. */
  key: Element | null;
  /** Screen of the calculator. */
  screen: Element | null;
  /** Result, inside the screen. */
  result: Element | null;
  /** Keypad, beside the screen in landscape and under it elsewhere. */
  keys: Element | null;
}

/** What {@link playEffect} needs. */
interface PlayEffectParams {
  /** The effect. */
  effect: PlannedEffect;
  /** Elements it starts from. */
  elements: EffectElements;
  /** Engines of the page, and the tokens they read. */
  runtime: EffectsRuntime;
}

/** Recipes that start from the key pressed; the others start from the screen. */
const KEY_RECIPES: ReadonlySet<PlannedEffect['recipe']> = new Set([
  'wave',
  'spray',
  'spark',
  'ring',
  'equalsBurst'
]);

/** Gives the selector of a key, its identifier quoted. */
const toKeySelector = (keyId: string) => `[data-key-id="${keyId.replace(/["\\]/g, '\\$&')}"]`;

/** Plays an effect that starts from the key pressed; does nothing without the key. */
const playKeyEffect = ({ effect, elements, runtime }: PlayEffectParams): void => {
  const { ambient, fx, tokens } = runtime;
  const { colors, counts, lives, sizes } = tokens;

  if (!elements.key) {
    return;
  }

  const center = getCenter(getRect(elements.key));

  switch (effect.recipe) {
    case 'wave':
      ambient.wave({ ...center, color: colors[effect.color] });
      break;
    case 'spray':
      // The mockup starts it 10px above the center of the key, rounded to `space-2` (journal J51).
      fx.burst({
        x: center.x,
        y: center.y - sizes.smallGap,
        colors: [colors.cyan, colors.cyan, colors.ink],
        ...SPRAY
      });
      break;
    case 'spark':
      fx.burst({
        ...center,
        count: counts.function,
        colors: [colors.ink],
        speed: SPARK_SPEED,
        life: lives.function
      });
      break;
    case 'ring':
      fx.ring(center);
      break;
    case 'equalsBurst':
      fx.burst({
        ...center,
        count: counts.function,
        colors: [colors.amber],
        speed: EQUALS_BURST_SPEED
      });
      break;
  }
};

/** Plays an effect that starts from the screen or the result; does nothing without them. */
const playScreenEffect = ({ effect, elements, runtime }: PlayEffectParams): void => {
  const { fx, tokens } = runtime;
  const { screen, result } = elements;

  if (!screen || !result) {
    return;
  }

  const resultRect = getRect(result);

  switch (effect.recipe) {
    case 'lineClear': {
      const screenRect = getRect(screen);
      const keysRect = elements.keys ? getRect(elements.keys) : null;

      fx.lineClear({
        ...getSweepLine({ screen: screenRect, keys: keysRect, tokens }),
        protectedRect: getResultArea({ screen: screenRect, result: resultRect })
      });
      break;
    }
    case 'dissolve':
      fx.dissolve({
        rect: resultRect,
        text: effect.text,
        font: getFont(result),
        color: tokens.colors[effect.color]
      });
      break;
    case 'shards': {
      const canShake = fx.intensity > 0 && !prefersReducedMotion();

      fx.shards(getShardsOrigin({ rect: resultRect, tokens }));

      if (canShake) {
        const { shakeDistance } = tokens.sizes;

        shakeElement({
          element: screen,
          distance: shakeDistance,
          duration: tokens.durations.shake
        });
      }

      break;
    }
  }
};

/** Plays an effect, from the key or from the screen. */
const playEffect = (params: PlayEffectParams): void => {
  const startsFromTheKey = KEY_RECIPES.has(params.effect.recipe);

  if (startsFromTheKey) {
    playKeyEffect(params);
  } else {
    playScreenEffect(params);
  }
};

/**
 * Plays the effects of a key press on the engines of the page: the wave on the dust, the rest above
 * the calculator. The key effects start from the center of the key, whether it was clicked or typed
 * on the keyboard; the shards also shake the screen, unless the effects are off or the system asks
 * for less motion, where the red glow of the screen stays alone. An effect whose element is missing
 * from the page is left out.
 */
export const playEffects = ({ plan, runtime, root = document }: PlayEffectsParams): void => {
  const elements: EffectElements = {
    key: root.querySelector(toKeySelector(plan.keyId)),
    screen: root.querySelector(`.${SCREEN_CLASS}`),
    result: root.querySelector(`.${RESULT_CLASS}`),
    keys: root.querySelector(`.${KEYS_CLASS}`)
  };

  for (const effect of plan.effects) {
    playEffect({ effect, elements, runtime });
  }
};

/** What {@link playCopyBurst} needs. */
interface PlayCopyBurstParams {
  /** Engines of the page, and the tokens they read. */
  runtime: EffectsRuntime;
  /** Where the click landed on the result; from the keyboard, none. */
  origin?: Point;
  /** Where to look for the result. @default document */
  root?: ParentNode;
}

/**
 * Plays the small cyan burst of a copy of the result (`Display` guideline): from the point of the
 * click, or from the center of the result for a copy from the keyboard, with as few points as the
 * smallest burst of the keys, `particle-function`, and their life, `life-function` (journal J124).
 * Without a point nor a result in the page, nothing plays.
 */
export const playCopyBurst = ({ runtime, origin, root = document }: PlayCopyBurstParams): void => {
  const result = root.querySelector(`.${RESULT_CLASS}`);
  const center = origin ?? (result ? getCenter(getRect(result)) : null);

  if (!center) {
    return;
  }

  const { colors, counts, lives } = runtime.tokens;

  runtime.fx.burst({
    ...center,
    count: counts.function,
    colors: [colors.cyan],
    life: lives.function
  });
};
