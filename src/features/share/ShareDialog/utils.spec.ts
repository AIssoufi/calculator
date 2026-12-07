import { SHARE_OPENER_CLASS } from '../constants';
import { createFakeContext, TEST_TOKENS, VAT_CONTENT } from '../testUtils';
import { SHARE_PRIVACY_NOTE, SHARE_PRIVACY_NOTE_WITHOUT_NOTE } from './constants';
import {
  canWriteText,
  createShareImage,
  downloadFile,
  getFocusReturnTarget,
  getIconPathBuilder,
  getPrivacyLineClassName,
  getPrivacyLines,
  isBackdropPoint,
  isShareFailure,
  loadShareCardFonts
} from './utils';

/** The address of a PNG that the fake canvas writes. */
const PNG_URL = 'data:image/png;base64,iVBORw0KGgo=';

/** Creates a document whose canvas draws with a fake context, or with none, as jsdom. */
const createCanvasDocument = (hasContext = true) => {
  const fake = createFakeContext();
  const canvas = document.createElement('canvas');
  const toDataURL = vi.fn(() => PNG_URL);

  vi.spyOn(canvas, 'getContext').mockReturnValue(
    (hasContext ? fake.context : null) as unknown as ReturnType<typeof canvas.getContext>
  );
  canvas.toDataURL = toDataURL;

  return {
    ownerDocument: { createElement: vi.fn(() => canvas) },
    canvas,
    toDataURL,
    ...fake
  };
};

describe('loadShareCardFonts', () => {
  it('loads each face of the card', async () => {
    const load = vi.fn(() => Promise.resolve([]));

    await loadShareCardFonts({ fontSet: { load }, tokens: TEST_TOKENS });

    expect(load).toHaveBeenCalledTimes(4);
    expect(load).toHaveBeenCalledWith(`500 64px ${TEST_TOKENS.displayFont}`);
  });

  it('waits for nothing without the fonts of the document', async () => {
    await expect(loadShareCardFonts({ fontSet: null, tokens: TEST_TOKENS })).resolves.toBe(
      undefined
    );
    await expect(loadShareCardFonts({ tokens: TEST_TOKENS })).resolves.toBe(undefined);
  });

  it('resolves when a font fails to load, so that the card draws with the fallback fonts', async () => {
    const load = vi.fn(() => Promise.reject(new Error('NetworkError')));

    await expect(loadShareCardFonts({ fontSet: { load }, tokens: TEST_TOKENS })).resolves.toBe(
      undefined
    );
  });
});

describe('getIconPathBuilder', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds a Path2D where the browser offers it', () => {
    const Path2DStub = vi.fn(function Path2D(this: { path: string }, path: string) {
      this.path = path;
    });

    vi.stubGlobal('Path2D', Path2DStub);

    expect(getIconPathBuilder()?.('M0 0')).toEqual({ path: 'M0 0' });
  });

  it('gives no builder without Path2D, as jsdom', () => {
    vi.stubGlobal('Path2D', undefined);

    expect(getIconPathBuilder()).toBeUndefined();
  });
});

describe('createShareImage', () => {
  it('draws the card on a canvas of 1,200 × 630, at the scale of the card of 512 × 200', () => {
    const { ownerDocument, canvas, toDataURL, scales, texts } = createCanvasDocument();

    expect(createShareImage({ ownerDocument, content: VAT_CONTENT, tokens: TEST_TOKENS })).toBe(
      PNG_URL
    );
    expect(ownerDocument.createElement).toHaveBeenCalledWith('canvas');
    expect([canvas.width, canvas.height]).toEqual([1200, 630]);
    expect(scales[0]).toEqual([1200 / 512, 1200 / 512]);
    expect(texts.map(({ text }) => text)).toContain('150');
    expect(toDataURL).toHaveBeenCalledWith('image/png');
  });

  it('gives null when the browser gives no context to draw on', () => {
    const { ownerDocument, toDataURL } = createCanvasDocument(false);

    expect(
      createShareImage({ ownerDocument, content: VAT_CONTENT, tokens: TEST_TOKENS })
    ).toBeNull();
    expect(toDataURL).not.toHaveBeenCalled();
  });
});

describe('downloadFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('clicks a hidden link to the file, with its name, then removes it', () => {
    const clicked: Pick<HTMLAnchorElement, 'href' | 'download' | 'hidden' | 'isConnected'>[] = [];

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
      this: HTMLAnchorElement
    ) {
      clicked.push({
        href: this.href,
        download: this.download,
        hidden: this.hidden,
        isConnected: this.isConnected
      });
    });

    downloadFile({ ownerDocument: document, url: PNG_URL, fileName: 'calcul-150.png' });

    expect(clicked).toEqual([
      { href: PNG_URL, download: 'calcul-150.png', hidden: true, isConnected: true }
    ]);
    expect(document.querySelector('a')).toBeNull();
  });
});

describe('canWriteText', () => {
  it('tells that a clipboard with writeText can copy', () => {
    expect(canWriteText({ writeText: () => Promise.resolve() })).toBe(true);
  });

  it.each([
    ['no clipboard, outside a secure context', undefined],
    ['a null clipboard', null],
    ['a clipboard without writeText', {}],
    ['a writeText that is not a function', { writeText: 'yes' } as unknown as Partial<Clipboard>]
  ])('tells that %s cannot copy', (_case, clipboard) => {
    expect(canWriteText(clipboard)).toBe(false);
  });
});

describe('isBackdropPoint', () => {
  const dialog = document.createElement('dialog');
  const content = document.createElement('p');

  beforeEach(() => {
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 80, y: 54, width: 560, height: 532 })
    );
  });

  it('tells a press on the dialog outside its box, on the backdrop', () => {
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 20, clientY: 300 })).toBe(true);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 300, clientY: 600 })).toBe(true);
  });

  it('keeps a press inside the box, on its edges included', () => {
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 300, clientY: 300 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 80, clientY: 54 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 640, clientY: 586 })).toBe(false);
  });

  it('keeps a press on the content of the dialog, or on nothing', () => {
    expect(isBackdropPoint({ dialog, target: content, clientX: 20, clientY: 300 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: null, clientX: 20, clientY: 300 })).toBe(false);
  });
});

describe('isShareFailure', () => {
  it('says nothing of a share menu closed by the person', () => {
    expect(isShareFailure(new DOMException('Closed', 'AbortError'))).toBe(false);
  });

  it('tells any other failure, whatever was thrown', () => {
    expect(isShareFailure(new DOMException('Refused', 'NotAllowedError'))).toBe(true);
    expect(isShareFailure(new TypeError('Bad data'))).toBe(true);
    expect(isShareFailure('AbortError')).toBe(true);
    expect(isShareFailure(undefined)).toBe(true);
  });
});

describe('getFocusReturnTarget', () => {
  const ENTRY_ID = '0b6f7c1e-2a1f-4c4e-9d3b-1f7a1c2b3d4e';

  /** Adds a row of the history with its « Partager le calcul ». */
  const addRow = (entryId: string) => {
    const row = document.createElement('li');
    const shareButton = document.createElement('button');

    row.dataset.entryId = entryId;
    shareButton.className = SHARE_OPENER_CLASS;
    row.append(shareButton);
    document.body.append(row);

    return shareButton;
  };

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('gives back the button that opened the dialog', () => {
    const opener = document.createElement('button');

    document.body.append(opener);
    addRow(ENTRY_ID);

    expect(getFocusReturnTarget({ opener, ownerDocument: document, entryId: ENTRY_ID })).toBe(
      opener
    );
  });

  it('gives « Partager le calcul » of the row when the click focused nothing, as in Safari', () => {
    addRow('another');
    const shareButton = addRow(ENTRY_ID);

    expect(
      getFocusReturnTarget({ opener: document.body, ownerDocument: document, entryId: ENTRY_ID })
    ).toBe(shareButton);
    expect(getFocusReturnTarget({ opener: null, ownerDocument: document, entryId: ENTRY_ID })).toBe(
      shareButton
    );
  });

  it('gives « Partager le calcul » of the row when the opener left the page', () => {
    const shareButton = addRow(ENTRY_ID);
    const opener = document.createElement('button');

    expect(getFocusReturnTarget({ opener, ownerDocument: document, entryId: ENTRY_ID })).toBe(
      shareButton
    );
  });

  it('gives nothing once the row left the history too, or for an unknown identifier', () => {
    addRow(ENTRY_ID);

    expect(
      getFocusReturnTarget({ opener: null, ownerDocument: document, entryId: 'gone' })
    ).toBeNull();
    expect(getFocusReturnTarget({ opener: null, ownerDocument: document, entryId: '' })).toBeNull();
  });
});

describe('getPrivacyLines', () => {
  it('shows the line with the note while « Inclure la note » is on, the other one kept hidden', () => {
    expect(getPrivacyLines({ hasNote: true, includesNote: true })).toEqual([
      { text: SHARE_PRIVACY_NOTE, isShown: true },
      { text: SHARE_PRIVACY_NOTE_WITHOUT_NOTE, isShown: false }
    ]);
  });

  it('shows the line without the note once « Inclure la note » is off, in the same order', () => {
    expect(getPrivacyLines({ hasNote: true, includesNote: false })).toEqual([
      { text: SHARE_PRIVACY_NOTE, isShown: false },
      { text: SHARE_PRIVACY_NOTE_WITHOUT_NOTE, isShown: true }
    ]);
  });

  it('gives the line without the note alone for a calculation without one, whatever the switch', () => {
    for (const includesNote of [true, false]) {
      expect(getPrivacyLines({ hasNote: false, includesNote })).toEqual([
        { text: SHARE_PRIVACY_NOTE_WITHOUT_NOTE, isShown: true }
      ]);
    }
  });
});

describe('getPrivacyLineClassName', () => {
  it('gives a shown line its class alone, by default too', () => {
    expect(getPrivacyLineClassName(true)).toBe('e-share__privacy-line');
    expect(getPrivacyLineClassName()).toBe('e-share__privacy-line');
  });

  it('marks a hidden line, which keeps its place', () => {
    expect(getPrivacyLineClassName(false)).toBe('e-share__privacy-line is-hidden');
  });
});
