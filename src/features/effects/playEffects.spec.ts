import { createFakeRuntime, stubMatchMedia } from './testUtils';
import type { EffectsPlan, PlannedEffect, Rect } from './types';
import { playCopyBurst, playEffects } from './playEffects';

const KEY_BOX = { x: 100, y: 500, width: 80, height: 60 };
const SCREEN_BOX = { x: 20, y: 100, width: 350, height: 164 };
const RESULT_BOX = { x: 40, y: 180, width: 310, height: 64 };
/** Size and family of the result, whose family browsers quote and jsdom 31 does not. */
const RESULT_FONT = /64px ("Chakra Petch"|Chakra Petch)/;

/** Gives an element a box in the viewport. */
const placeElement = ({ element, box }: { element: Element | null; box: Rect }) => {
  if (element) {
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect(box));
  }
};

/** Builds the page: a key, the screen and its result, and the keypad when given its box. */
const renderPage = ({
  hasKey = true,
  hasScreen = true,
  keysBox = null
}: { hasKey?: boolean; hasScreen?: boolean; keysBox?: Rect | null } = {}) => {
  document.body.innerHTML = `
    ${hasKey ? '<button data-key-id="operator-+">+</button>' : ''}
    ${keysBox ? '<div class="e-keys"></div>' : ''}
    ${hasScreen ? '<div class="e-screen"><div class="e-screen__result">1 250</div></div>' : ''}
  `;
  placeElement({ element: document.querySelector('[data-key-id]'), box: KEY_BOX });
  placeElement({ element: document.querySelector('.e-screen'), box: SCREEN_BOX });
  placeElement({ element: document.querySelector('.e-screen__result'), box: RESULT_BOX });

  if (keysBox) {
    placeElement({ element: document.querySelector('.e-keys'), box: keysBox });
  }

  const screen = document.querySelector('.e-screen');
  const animate = vi.fn();

  if (screen) {
    screen.animate = animate;
  }

  return { animate };
};

/** Plays effects from the key `+` on fake engines. */
const play = ({ effects, intensity = 1 }: { effects: PlannedEffect[]; intensity?: number }) => {
  const runtime = createFakeRuntime(intensity);
  const plan: EffectsPlan = { keyId: 'operator-+', effects };

  playEffects({ plan, runtime });

  return runtime;
};

const KEY_CENTER = { x: 140, y: 530 };

beforeEach(() => {
  stubMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('playEffects', () => {
  describe('from the key', () => {
    beforeEach(() => {
      renderPage();
    });

    it('sends the wave on the dust, from the center of the key, in its color', () => {
      const { ambient, fx, tokens } = play({ effects: [{ recipe: 'wave', color: 'magenta' }] });

      expect(ambient.wave).toHaveBeenCalledWith({ ...KEY_CENTER, color: tokens.colors.magenta });
      expect(fx.wave).not.toHaveBeenCalled();
    });

    it('throws the spray `space-2` above the center, in a cone', () => {
      const { fx, tokens } = play({ effects: [{ recipe: 'spray' }] });
      const { cyan, ink } = tokens.colors;

      expect(fx.burst).toHaveBeenCalledWith({
        x: 140,
        y: 530 - tokens.sizes.smallGap,
        colors: [cyan, cyan, ink],
        cone: 2.2,
        speed: 3.2
      });
    });

    it('throws the spark: `particle-function` ink points for `life-function`', () => {
      const { fx, tokens } = play({ effects: [{ recipe: 'spark' }] });

      expect(fx.burst).toHaveBeenCalledWith({
        ...KEY_CENTER,
        count: tokens.counts.function,
        colors: [tokens.colors.ink],
        speed: 2.4,
        life: tokens.lives.function
      });
    });

    it('throws the ring from the center of the key', () => {
      const { fx } = play({ effects: [{ recipe: 'ring' }] });

      expect(fx.ring).toHaveBeenCalledWith(KEY_CENTER);
    });

    it('throws a small amber burst for a `=` that computes nothing', () => {
      const { fx, tokens } = play({ effects: [{ recipe: 'equalsBurst' }] });

      expect(fx.burst).toHaveBeenCalledWith({
        ...KEY_CENTER,
        count: tokens.counts.function,
        colors: [tokens.colors.amber],
        speed: 2
      });
    });
  });

  describe('from the screen', () => {
    it('clears the line under the screen, and keeps the area of the result clear', () => {
      renderPage();

      const { fx } = play({ effects: [{ recipe: 'lineClear' }] });

      expect(fx.lineClear).toHaveBeenCalledWith({
        rect: { x: 20 - 32, y: 264 + 8, width: 350 + 64, height: 0 },
        isVertical: false,
        protectedRect: { x: 20, y: 180, width: 350, height: 264 - 180 }
      });
    });

    it('clears the line down the joint when the keys stand right of the screen', () => {
      renderPage({ keysBox: { x: 394, y: 20, width: 376, height: 368 } });

      const { fx } = play({ effects: [{ recipe: 'lineClear' }] });

      expect(fx.lineClear).toHaveBeenCalledWith({
        rect: { x: (370 + 394) / 2, y: 20 - 32, width: 0, height: 368 + 64 },
        isVertical: true,
        protectedRect: { x: 20, y: 180, width: 350, height: 264 - 180 }
      });
    });

    it('dissolves the text given, in the font and the box of the result', () => {
      renderPage();

      const result = document.querySelector<HTMLElement>('.e-screen__result');

      result?.style.setProperty('font', '500 64px "Chakra Petch"');

      const { fx, tokens } = play({
        effects: [{ recipe: 'dissolve', text: '1 250', color: 'red' }]
      });

      expect(fx.dissolve).toHaveBeenCalledWith({
        rect: RESULT_BOX,
        text: '1 250',
        font: expect.stringMatching(RESULT_FONT),
        color: tokens.colors.red
      });
    });

    it('throws the shards from the right end of the result, and shakes the screen', () => {
      const { animate } = renderPage();
      const { fx, tokens } = play({ effects: [{ recipe: 'shards' }] });

      expect(fx.shards).toHaveBeenCalledWith({ x: 350 - 64, y: 212 });
      expect(animate).toHaveBeenCalledWith(expect.any(Array), {
        duration: tokens.durations.shake
      });
    });

    it('does not shake the screen when the effects are off', () => {
      const { animate } = renderPage();

      play({ effects: [{ recipe: 'shards' }], intensity: 0 });

      expect(animate).not.toHaveBeenCalled();
    });

    it('does not shake the screen when the system asks for less motion', () => {
      stubMatchMedia(true);

      const { animate } = renderPage();
      const { fx } = play({ effects: [{ recipe: 'shards' }] });

      expect(fx.shards).toHaveBeenCalledOnce();
      expect(animate).not.toHaveBeenCalled();
    });
  });

  it('leaves out the effects of the key when it is not on the page', () => {
    renderPage({ hasKey: false });

    const { ambient, fx } = play({
      effects: [{ recipe: 'wave', color: 'amber' }, { recipe: 'ring' }, { recipe: 'lineClear' }]
    });

    expect(ambient.wave).not.toHaveBeenCalled();
    expect(fx.ring).not.toHaveBeenCalled();
    expect(fx.lineClear).toHaveBeenCalledOnce();
  });

  it('leaves out the effects of the screen when it is not on the page', () => {
    renderPage({ hasScreen: false });

    const { fx } = play({
      effects: [{ recipe: 'ring' }, { recipe: 'shards' }, { recipe: 'lineClear' }]
    });

    expect(fx.ring).toHaveBeenCalledOnce();
    expect(fx.shards).not.toHaveBeenCalled();
    expect(fx.lineClear).not.toHaveBeenCalled();
  });

  it('finds a key whose identifier holds a quote', () => {
    document.body.innerHTML = '<button data-key-id=\'say-"hi"\'>hi</button>';

    const runtime = createFakeRuntime();

    playEffects({ plan: { keyId: 'say-"hi"', effects: [{ recipe: 'ring' }] }, runtime });

    expect(runtime.fx.ring).toHaveBeenCalledOnce();
  });
});

describe('playCopyBurst', () => {
  it('plays a small cyan burst from the point of the click', () => {
    renderPage();
    const runtime = createFakeRuntime();
    const { colors, counts, lives } = runtime.tokens;

    playCopyBurst({ runtime, origin: { x: 300, y: 200 } });

    expect(runtime.fx.burst).toHaveBeenCalledExactlyOnceWith({
      x: 300,
      y: 200,
      count: counts.function,
      colors: [colors.cyan],
      life: lives.function
    });
    expect(runtime.ambient.burst).not.toHaveBeenCalled();
  });

  it('plays it from the center of the result for a copy from the keyboard', () => {
    renderPage();
    const runtime = createFakeRuntime();

    playCopyBurst({ runtime });

    expect(runtime.fx.burst).toHaveBeenCalledWith(expect.objectContaining({ x: 195, y: 212 }));
  });

  it('plays it from the point given even without a result in the page', () => {
    renderPage({ hasScreen: false });
    const runtime = createFakeRuntime();

    playCopyBurst({ runtime, origin: { x: 0, y: 0 } });

    expect(runtime.fx.burst).toHaveBeenCalledWith(expect.objectContaining({ x: 0, y: 0 }));
  });

  it('plays nothing without a point nor a result', () => {
    renderPage({ hasScreen: false });
    const runtime = createFakeRuntime();

    expect(() => playCopyBurst({ runtime })).not.toThrow();
    expect(runtime.fx.burst).not.toHaveBeenCalled();
  });

  it('leaves the intensity to the engine, which draws nothing when the effects are off', () => {
    renderPage();
    const runtime = createFakeRuntime(0);

    playCopyBurst({ runtime });

    expect(runtime.fx.burst).toHaveBeenCalledOnce();
    expect(runtime.fx.intensity).toBe(0);
  });
});
