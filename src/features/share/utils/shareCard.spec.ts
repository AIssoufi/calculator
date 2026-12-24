import indexHtml from '../../../../index.html?raw';
import { NOTE_ICON_SYMBOL } from '../../history/constants';
import { CHARACTER_WIDTH, createFakeContext, TEST_TOKENS, VAT_CONTENT } from '../testUtils';
import { NOTE_ICON_PATH } from './constants';
import {
  drawShareCard,
  fitText,
  getResultFontSize,
  getResultLineHeight,
  getShareCardFonts,
  getLineBaseline,
  readShareCardTokens,
  withHexAlpha
} from './shareCard';

describe('readShareCardTokens', () => {
  it('reads the colors, the fonts and the sizes from the styles of the page', () => {
    const style = document.createElement('div').style;

    style.setProperty('--bg-000', ' #05060d');
    style.setProperty('--font-mono', '"JetBrains Mono", monospace');
    style.setProperty('--fs-expr', '15px');
    style.setProperty('--icon-stroke', '1.75px');
    style.setProperty('--ls-logo', '0.04em');
    style.setProperty('--fs-history-result', '22px');
    style.setProperty('--fs-result-xl', '64px');
    style.setProperty('--lh-result-xl', '68px');

    expect(readShareCardTokens(style)).toMatchObject({
      background: '#05060d',
      monoFont: '"JetBrains Mono", monospace',
      exprSize: 15,
      iconStroke: 1.75,
      logoLetterSpacing: '0.04em',
      historyResultSize: 22,
      resultSize: 64,
      resultLineHeight: 68
    });
  });

  it('gives an empty text or 0 for a token missing from the styles', () => {
    const tokens = readShareCardTokens(document.createElement('div').style);

    expect(tokens.ink).toBe('');
    expect(tokens.paddingInline).toBe(0);
  });
});

describe('getShareCardFonts', () => {
  it('gives each face of the card, for the browser to load before drawing', () => {
    expect(getShareCardFonts(TEST_TOKENS)).toEqual([
      `600 13px ${TEST_TOKENS.displayFont}`,
      `500 64px ${TEST_TOKENS.displayFont}`,
      `15px ${TEST_TOKENS.monoFont}`,
      `500 13px ${TEST_TOKENS.sansFont}`
    ]);
  });
});

describe('fitText', () => {
  const { context } = createFakeContext();

  it('keeps a text that fits', () => {
    expect(fitText({ context, text: '12 + 7', maxWidth: 60, cut: 'start' })).toBe('12 + 7');
  });

  it('cuts the start of a long expression, so that the end next to the result stays', () => {
    expect(fitText({ context, text: '1 + 2 + 3 + 99', maxWidth: 70, cut: 'start' })).toBe(
      '…3 + 99'
    );
  });

  it('cuts the end of a long note', () => {
    expect(fitText({ context, text: 'TVA facture Dupont', maxWidth: 80, cut: 'end' })).toBe(
      'TVA fac…'
    );
  });

  it('never cuts inside a character outside the basic plane', () => {
    expect(fitText({ context, text: '😀😀😀😀', maxWidth: 30, cut: 'end' })).toBe('😀😀…');
  });

  it.each([
    ['no room', 0],
    ['a negative room', -10],
    ['a room that is not a number', Number.NaN]
  ])('gives an empty text for %s', (_case, maxWidth) => {
    expect(fitText({ context, text: 'TVA', maxWidth, cut: 'end' })).toBe('');
  });
});

describe('getResultFontSize', () => {
  it('keeps fs-result-xl for a result that fits', () => {
    const { context } = createFakeContext();

    expect(getResultFontSize({ context, result: '150', maxWidth: 464, tokens: TEST_TOKENS })).toBe(
      64
    );
  });

  it('makes a long result smaller, in proportion', () => {
    const { context } = createFakeContext();

    expect(
      getResultFontSize({ context, result: '−1,23456789e+11', maxWidth: 75, tokens: TEST_TOKENS })
    ).toBe(32);
  });

  it.each([
    { maxWidth: 138, fontSize: 22 },
    { maxWidth: 137, fontSize: 21 },
    { maxWidth: 100, fontSize: 16 },
    { maxWidth: 10, fontSize: 1 }
  ])(
    'shrinks a result until it fits $maxWidth px, under fs-history-result too',
    ({ maxWidth, fontSize }) => {
      const { context } = createFakeContext();
      const result = '1'.repeat(40);
      const widthInEm = (result.length * CHARACTER_WIDTH) / TEST_TOKENS.resultSize;

      expect(getResultFontSize({ context, result, maxWidth, tokens: TEST_TOKENS })).toBe(fontSize);
      expect(fontSize * widthInEm).toBeLessThanOrEqual(maxWidth);
    }
  );

  it.each([1, 0, -1])('stays at 1px, a size that a canvas accepts, in %d px', maxWidth => {
    const { context } = createFakeContext();

    expect(
      getResultFontSize({ context, result: '1'.repeat(40), maxWidth, tokens: TEST_TOKENS })
    ).toBe(1);
  });

  it.each([0, -1])(
    'takes fs-history-result when fs-result-xl is %d, missing from the styles',
    resultSize => {
      const { context } = createFakeContext();
      const tokens = { ...TEST_TOKENS, resultSize };

      expect(getResultFontSize({ context, result: '150', maxWidth: 464, tokens })).toBe(22);
    }
  );
});

describe('getResultLineHeight', () => {
  it('keeps lh-result-xl for a result at fs-result-xl', () => {
    expect(getResultLineHeight({ fontSize: 64, tokens: TEST_TOKENS })).toBe(68);
  });

  it('makes the line of a smaller result smaller, in proportion', () => {
    expect(getResultLineHeight({ fontSize: 32, tokens: TEST_TOKENS })).toBe(34);
  });

  it.each([0, -1])(
    'keeps lh-result-xl when fs-result-xl is %d, missing from the styles',
    resultSize => {
      const tokens = { ...TEST_TOKENS, resultSize };

      expect(getResultLineHeight({ fontSize: 0, tokens })).toBe(68);
    }
  );
});

describe('withHexAlpha', () => {
  it('adds the alpha to a color of six hexadecimal digits', () => {
    expect(withHexAlpha({ color: '#ffc83d', alpha: '55' })).toBe('#ffc83d55');
    expect(withHexAlpha({ color: '#FFC83D', alpha: 'aB' })).toBe('#FFC83DaB');
  });

  it('keeps any other color as it is, opaque rather than unreadable', () => {
    for (const color of ['#fc3', '#ffc83d80', 'rgb(255 200 61)', 'oklch(0.8 0.15 85)', '']) {
      expect(withHexAlpha({ color, alpha: '55' })).toBe(color);
    }
  });

  it('keeps the color for an alpha that is not two hexadecimal digits', () => {
    for (const alpha of ['5', '555', 'zz', '']) {
      expect(withHexAlpha({ color: '#ffc83d', alpha })).toBe('#ffc83d');
    }
  });
});

describe('getLineBaseline', () => {
  it('centers the ascent and the descent of the font in the line, as CSS does', () => {
    const { context } = createFakeContext({ ascent: 50, descent: 20 });

    expect(getLineBaseline({ context, text: '150', lineTop: 100, lineHeight: 60 })).toEqual({
      y: 145,
      baseline: 'alphabetic'
    });
  });

  it('measures the font on its alphabetic baseline, whatever the context had', () => {
    const { context } = createFakeContext({ ascent: 12, descent: 4 });
    const baselines: string[] = [];
    const measureText = context.measureText.bind(context);

    context.textBaseline = 'middle';
    context.measureText = (text: string) => {
      baselines.push(context.textBaseline);

      return measureText(text);
    };
    getLineBaseline({ context, text: 'TVA', lineTop: 0, lineHeight: 18 });

    expect(baselines).toEqual(['alphabetic']);
  });

  it('takes the middle of the line without the metrics of the font, as in an older browser', () => {
    const { context } = createFakeContext();

    expect(getLineBaseline({ context, text: '150', lineTop: 100, lineHeight: 60 })).toEqual({
      y: 130,
      baseline: 'middle'
    });
  });

  it('takes the middle of the line when the browser gives metrics that are not numbers', () => {
    const { context } = createFakeContext({ ascent: Number.NaN, descent: 20 });

    expect(getLineBaseline({ context, text: '', lineTop: 0, lineHeight: 0 })).toEqual({
      y: 0,
      baseline: 'middle'
    });
  });
});

describe('drawShareCard', () => {
  it('draws each line on the baseline that CSS gives it, with the metrics of the font', () => {
    const { context, texts } = createFakeContext({ ascent: 15, descent: 5 });

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: VAT_CONTENT,
      tokens: TEST_TOKENS
    });

    expect(texts.map(({ text, y, textBaseline }) => ({ text, y, textBaseline }))).toEqual([
      { text: 'Calculatrice', y: 34, textBaseline: 'alphabetic' },
      { text: 'calculator.issoufi.fr', y: 180, textBaseline: 'bottom' },
      { text: 'TVA facture Dupont', y: 176, textBaseline: 'alphabetic' },
      { text: '150', y: 129, textBaseline: 'alphabetic' },
      { text: '1 250 × 12 % =', y: 80, textBaseline: 'alphabetic' }
    ]);
  });

  it('draws the card of the Share mockup: its name, its address, and the calculation on the right', () => {
    const { context, texts } = createFakeContext();

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: VAT_CONTENT,
      tokens: TEST_TOKENS
    });

    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 512, 200);
    expect(texts).toEqual([
      expect.objectContaining({ text: 'Calculatrice', x: 50, y: 29, fillStyle: TEST_TOKENS.ink }),
      expect.objectContaining({
        text: 'calculator.issoufi.fr',
        x: 24,
        y: 180,
        fillStyle: TEST_TOKENS.inkFaint
      }),
      expect.objectContaining({
        text: 'TVA facture Dupont',
        x: 488,
        y: 171,
        fillStyle: TEST_TOKENS.amber,
        textAlign: 'right'
      }),
      expect.objectContaining({
        text: '150',
        x: 488,
        y: 124,
        font: `500 64px ${TEST_TOKENS.displayFont}`,
        fillStyle: TEST_TOKENS.ink,
        textAlign: 'right'
      }),
      expect.objectContaining({
        text: '1 250 × 12 % =',
        x: 488,
        y: 75,
        fillStyle: TEST_TOKENS.inkMuted,
        textAlign: 'right'
      })
    ]);
  });

  it('draws the sign of the logo at the top left, logo-mark-sm centered on the line of the name', () => {
    const { context, scales } = createFakeContext();

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: VAT_CONTENT,
      tokens: TEST_TOKENS
    });

    // The tile spans 18px from the padding, 20 + 18 / 2 = 29 being the middle of the name.
    expect(context.translate).toHaveBeenCalledWith(24, 20);
    expect(scales[1]).toEqual([18 / 64, 18 / 64]);
    expect(context.stroke).toHaveBeenCalledWith();
    expect(context.strokeStyle).toBe(TEST_TOKENS.line);
  });

  it('leaves the sign out, and the name at the padding plus its gap, without logo-mark-sm', () => {
    const { context, texts } = createFakeContext();

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: VAT_CONTENT,
      tokens: { ...TEST_TOKENS, logoMarkSize: 0 }
    });

    expect(context.moveTo).not.toHaveBeenCalled();
    expect(texts[0]).toMatchObject({ text: 'Calculatrice', x: 32 });
  });

  it('draws the icon of the note before it, in amber, when the browser builds paths', () => {
    const { context, strokedPaths } = createFakeContext();
    const createPath = vi.fn((path: string) => ({ path }) as unknown as Path2D);

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: VAT_CONTENT,
      tokens: TEST_TOKENS,
      createPath
    });

    expect(createPath).toHaveBeenCalledWith(NOTE_ICON_PATH);
    expect(strokedPaths).toEqual([{ path: NOTE_ICON_PATH }]);
    expect(context.translate).toHaveBeenCalledWith(488 - 180 - 20, 171 - 8);
  });

  it('draws the icon of the note with the outline that the page shows', () => {
    const page = new DOMParser().parseFromString(indexHtml, 'text/html');
    const outline = page.querySelector(`symbol${NOTE_ICON_SYMBOL} > path`);

    expect(outline?.getAttribute('d')).toBe(NOTE_ICON_PATH);
  });

  it('draws the image of 1,200 × 630 at its scale, anchored to the corners', () => {
    const { context, texts, scales } = createFakeContext();
    const scale = 1200 / 512;

    drawShareCard({
      context,
      width: 1200,
      height: 630,
      scale,
      content: VAT_CONTENT,
      tokens: TEST_TOKENS
    });

    expect(scales[0]).toEqual([scale, scale]);
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 512, 630 / scale);
    expect(texts.find(({ text }) => text === '150')).toMatchObject({ x: 488 });
  });

  it('draws the result right above the address without a note', () => {
    const { context, texts } = createFakeContext();

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: { ...VAT_CONTENT, note: '' },
      tokens: TEST_TOKENS
    });

    expect(texts.map(({ text }) => text)).toEqual([
      'Calculatrice',
      'calculator.issoufi.fr',
      '150',
      '1 250 × 12 % ='
    ]);
    expect(texts.find(({ text }) => text === '150')).toMatchObject({ y: 146 });
  });

  describe('a result on the line of the address, without a note', () => {
    /** A card of 516, so that the room right of the address is 250: 468 − 210 for it − 8. */
    const CARD_WIDTH = 516;
    /** A result as wide as the room right of the address, in the fake context. */
    const RESULT_AS_WIDE_AS_ROOM = '9'.repeat(25);
    /** A result one character wider than the room right of the address. */
    const RESULT_WIDER_THAN_ROOM = '9'.repeat(26);

    /** What the card of the mockup shows, with another result and its own note and address. */
    interface DrawCardParams {
      /** Result of the card. */
      result: string;
      /** Note of the card, none by default. */
      note?: string;
      /** Address of the site, the one of the mockup by default. */
      host?: string;
    }

    /** Draws the card of the mockup at {@link CARD_WIDTH} with another result. */
    const drawCard = ({ result, note = '', host = VAT_CONTENT.host }: DrawCardParams) => {
      const { context, texts } = createFakeContext();

      drawShareCard({
        context,
        width: CARD_WIDTH,
        height: 200,
        scale: 1,
        content: { ...VAT_CONTENT, result, note, host },
        tokens: TEST_TOKENS
      });

      return {
        result: texts.find(({ text }) => text === result),
        expression: texts.find(({ text }) => text === VAT_CONTENT.expression)
      };
    };

    it('keeps its line when it fits right of the address, to the last pixel', () => {
      expect(drawCard({ result: RESULT_AS_WIDE_AS_ROOM }).result).toMatchObject({ y: 146 });
    });

    it('goes a line above the address when it is wider than the room right of it', () => {
      expect(drawCard({ result: RESULT_WIDER_THAN_ROOM }).result).toMatchObject({ y: 124 });
    });

    it('goes where a note puts it, with the expression above it', () => {
      const withoutNote = drawCard({ result: RESULT_WIDER_THAN_ROOM });
      const withNote = drawCard({ result: RESULT_WIDER_THAN_ROOM, note: 'TVA' });

      expect(withoutNote.result?.y).toBe(withNote.result?.y);
      expect(withoutNote.expression?.y).toBe(withNote.expression?.y);
      expect(withoutNote.expression).toMatchObject({ y: 75 });
    });

    it('keeps its size above the address, on the right of the card', () => {
      expect(drawCard({ result: RESULT_WIDER_THAN_ROOM }).result).toMatchObject({
        x: CARD_WIDTH - TEST_TOKENS.paddingInline,
        font: `500 64px ${TEST_TOKENS.displayFont}`,
        textAlign: 'right'
      });
    });

    it('goes above the address also when it is made smaller for the width of the card', () => {
      const drawn = drawCard({ result: '9'.repeat(50) }).result;
      // 500 wide for 468: 59px, on a line of 68 × 59 / 64, its bottom at 180 − 18 − 4.
      const resultLine = (68 * 59) / 64;

      expect(drawn?.font).toBe(`500 59px ${TEST_TOKENS.displayFont}`);
      expect(drawn?.y).toBe(158 - resultLine / 2);
    });

    it('keeps its line when there is no address to cover, even wider than the card', () => {
      const drawn = drawCard({ result: '9'.repeat(47), host: '' }).result;
      // 470 wide for 468: 63px, on a line of 68 × 63 / 64, its bottom on the address line, 180.
      const resultLine = (68 * 63) / 64;

      expect(drawn?.font).toBe(`500 63px ${TEST_TOKENS.displayFont}`);
      expect(drawn?.y).toBe(180 - resultLine / 2);
    });

    it('goes above the address of the image of 1,200 × 630 too', () => {
      const { context, texts } = createFakeContext();
      const scale = 1200 / 512;

      drawShareCard({
        context,
        width: 1200,
        height: 630,
        scale,
        content: { ...VAT_CONTENT, result: RESULT_WIDER_THAN_ROOM, note: '' },
        tokens: TEST_TOKENS
      });

      const addressBottom = 630 / scale - TEST_TOKENS.paddingBlock;
      const resultLineBottom = addressBottom - TEST_TOKENS.labelLineHeight - TEST_TOKENS.lineGap;

      expect(texts.find(({ text }) => text === RESULT_WIDER_THAN_ROOM)?.y).toBeCloseTo(
        resultLineBottom - 68 / 2
      );
    });
  });

  it('cuts a long note before the address, and the start of a long expression', () => {
    const { context, texts } = createFakeContext();
    const expression = `${Array.from({ length: 30 }, (_term, index) => index + 1).join(' + ')} =`;

    drawShareCard({
      context,
      width: 512,
      height: 200,
      scale: 1,
      content: { ...VAT_CONTENT, expression, note: 'n'.repeat(60) },
      tokens: TEST_TOKENS
    });

    const note = texts.find(({ fillStyle }) => fillStyle === TEST_TOKENS.amber)?.text ?? '';
    const drawnExpression = texts.at(-1)?.text ?? '';

    expect(note.endsWith('…')).toBe(true);
    expect(Array.from(note).length * CHARACTER_WIDTH).toBeLessThanOrEqual(464 - 210 - 8);
    expect(drawnExpression.startsWith('…')).toBe(true);
    expect(drawnExpression.endsWith('29 + 30 =')).toBe(true);
    expect(Array.from(drawnExpression).length * CHARACTER_WIDTH).toBeLessThanOrEqual(464);
  });
});
