import { EFFECTS_INTENSITIES } from '../constants';
import { MAX_FRAME_MS } from './constants';
import type { CreateSparksParams, Particle, Sparks, SparksState } from './types';
import { watchElementSize, watchReducedMotion, watchVisibility } from './environment';
import { addParticles, drawFrame } from './utils/frame';
import { createFrameRateGovernor, isPhoneLayout } from './utils/frameRate';
import { createDust } from './utils/particles';
import { createRecipes } from './utils/recipes';

/** An engine that draws nothing, for a canvas without a 2D context. */
const INERT_SPARKS: Sparks = Object.freeze({
  intensity: EFFECTS_INTENSITIES.off,
  burst: () => undefined,
  ring: () => undefined,
  lineClear: () => undefined,
  dissolve: () => undefined,
  shards: () => undefined,
  trail: () => undefined,
  wave: () => undefined,
  ambient: () => undefined,
  setIntensity: () => undefined,
  destroy: () => undefined
});

/** Gives an intensity that a recipe can use: 0 for a value that is not a positive number. */
const toIntensity = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : EFFECTS_INTENSITIES.off;

/** Gives the intensity that the system setting asks for: none when it asks for less motion. */
const getSystemIntensity = (isReducedMotion: boolean): number =>
  isReducedMotion ? EFFECTS_INTENSITIES.off : EFFECTS_INTENSITIES.full;

/**
 * Creates the particle engine of the design system on a canvas: the port of `sparks.js`, with its
 * API. It reads the tokens it is given, draws in additive blending, keeps at most
 * `particle-max-live` particles, limits the density of pixels to `particle-max-dpr`, and runs its
 * loop only while something moves and the tab is visible. Without a chosen intensity, it follows
 * `prefers-reduced-motion`, live. `destroy()` removes every listener and frame, and leaves an
 * engine that does nothing.
 *
 * @example
 * const sparks = createSparks({ canvas, tokens });
 * sparks.burst({ x: 120, y: 480, cone: 2.2 });
 * sparks.destroy();
 */
export const createSparks = ({
  canvas,
  tokens,
  intensity,
  hasAdaptiveFrameRate = false,
  random = Math.random
}: CreateSparksParams): Sparks => {
  const context = canvas.getContext('2d');

  if (!context) {
    return INERT_SPARKS;
  }

  const { colors, counts, sizes } = tokens;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, tokens.maxPixelRatio || 1);
  const state: SparksState = { particles: [], dust: [], waves: [], sweeps: [], protection: null };
  const size = { width: 0, height: 0 };
  const isPhone = () =>
    isPhoneLayout({ ...size, compactWidth: sizes.compactWidth, shortHeight: sizes.shortHeight });
  const governor = hasAdaptiveFrameRate
    ? createFrameRateGovernor({ isReducedAnyway: isPhone })
    : null;
  let currentIntensity: number = EFFECTS_INTENSITIES.off;
  let dustCount = 0;
  let requestedDustCount: number | undefined;
  let isUserSet = intensity !== undefined;
  let isRunning = false;
  let isDestroyed = false;
  let frameRequest = 0;
  let lastFrameAt = 0;
  let lastDrawAt = 0;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    const hasSizeChanged = box.width !== size.width || box.height !== size.height;

    canvas.width = Math.max(1, Math.round(box.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(box.height * pixelRatio));
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    size.width = box.width;
    size.height = box.height;

    // Dust spread over the old size would stay in its part of the page, or wrap in a column.
    if (hasSizeChanged && dustCount > 0) {
      spreadDust();
    }
  };

  const hasSomethingToDraw = () =>
    state.particles.length > 0 ||
    state.waves.length > 0 ||
    state.sweeps.length > 0 ||
    state.dust.length > 0;

  const clearAll = () => {
    state.particles = [];
    state.dust = [];
    state.waves = [];
    state.sweeps = [];
    state.protection = null;
    context.clearRect(0, 0, size.width, size.height);
  };

  const frame = (now: number) => {
    if (governor && lastFrameAt > 0) {
      governor.record(now - lastFrameAt);
    }

    lastFrameAt = now;

    const sinceLastDrawMs = lastDrawAt > 0 ? now - lastDrawAt : 0;
    const isDrawing = !governor || lastDrawAt === 0 || governor.shouldDraw(sinceLastDrawMs);

    if (isDrawing) {
      const elapsedMs = Math.min(MAX_FRAME_MS, sinceLastDrawMs);

      drawFrame({
        context,
        state,
        tokens,
        size,
        now,
        elapsedMs,
        intensity: currentIntensity,
        random
      });
      lastDrawAt = now;
    }

    const isContinuing = !isDestroyed && hasSomethingToDraw() && !document.hidden;

    if (isContinuing) {
      frameRequest = requestAnimationFrame(frame);

      return;
    }

    isRunning = false;

    if (!hasSomethingToDraw()) {
      context.clearRect(0, 0, size.width, size.height);
    }
  };

  const kick = () => {
    const isIdle = !isRunning && !isDestroyed && !document.hidden;

    if (isIdle && hasSomethingToDraw()) {
      isRunning = true;
      lastFrameAt = 0;
      lastDrawAt = 0;
      frameRequest = requestAnimationFrame(frame);
    }
  };

  const add = (created: readonly Particle[]) => {
    addParticles({ state, created, maxCount: counts.maxLive });
    kick();
  };

  // Spreads the dust over the whole canvas: the count asked for, or the one of its width.
  const spreadDust = () => {
    const defaultCount = size.width < sizes.compactWidth ? counts.ambientMobile : counts.ambient;

    dustCount = Math.max(0, Math.round(requestedDustCount ?? defaultCount)) || 0;
    state.dust = [];

    if (currentIntensity) {
      const dustColors = [colors.cyan, colors.magenta, colors.ink, colors.ink, colors.amber];

      state.dust = createDust({ count: dustCount, ...size, colors: dustColors, random });
      kick();
    }
  };

  const ambient: Sparks['ambient'] = ({ count } = {}) => {
    requestedDustCount = count;
    spreadDust();
  };

  const applyIntensity = (value: number) => {
    currentIntensity = toIntensity(value);

    const isDustMissing = dustCount > 0 && state.dust.length === 0;

    if (!currentIntensity) {
      clearAll();
    } else if (isDustMissing) {
      spreadDust();
    }
  };

  resize();

  const stopWatchingSize = watchElementSize({ element: canvas, onResize: resize });
  const reducedMotion = watchReducedMotion(isReduced => {
    if (!isUserSet) {
      applyIntensity(getSystemIntensity(isReduced));
    }
  });
  const stopWatchingVisibility = watchVisibility(kick);

  currentIntensity = toIntensity(intensity ?? getSystemIntensity(reducedMotion.matches()));

  const recipes = createRecipes({
    state,
    tokens,
    random,
    getIntensity: () => currentIntensity,
    add,
    kick
  });

  return {
    get intensity() {
      return currentIntensity;
    },
    ...recipes,
    ambient,
    setIntensity: value => {
      isUserSet = value !== null;

      if (!isDestroyed) {
        applyIntensity(value ?? getSystemIntensity(reducedMotion.matches()));
      }
    },
    destroy: () => {
      isDestroyed = true;
      isRunning = false;
      currentIntensity = EFFECTS_INTENSITIES.off;
      dustCount = 0;
      cancelAnimationFrame(frameRequest);
      stopWatchingSize();
      reducedMotion.stop();
      stopWatchingVisibility();
      clearAll();
    }
  };
};
