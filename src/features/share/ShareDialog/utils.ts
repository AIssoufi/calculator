import { ENTRY_ROW_SELECTOR } from '../../history/constants';
import { SHARE_OPENER_CLASS } from '../constants';
import { SHARE_CARD_DRAWN_WIDTH, SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE } from '../utils/constants';
import {
  drawShareCard,
  getShareCardFonts,
  type ShareCardContent,
  type ShareCardTokens
} from '../utils/shareCard';
import {
  SHARE_ABORT_ERROR,
  SHARE_PRIVACY_NOTE,
  SHARE_PRIVACY_NOTE_WITHOUT_NOTE
} from './constants';

/** Parameters of {@link loadShareCardFonts}. */
interface LoadShareCardFontsParams {
  /** Fonts of the document, as `document.fonts` gives them; without them, nothing waits. */
  fontSet?: Pick<FontFaceSet, 'load'> | null;
  /** Tokens of the card, which name its fonts. */
  tokens: ShareCardTokens;
}

/**
 * Waits until the fonts of the card are loaded, so that the canvas draws with them rather than
 * with a fallback: a canvas does not wait for a font as the text of the page does.
 *
 * @returns A promise that resolves once the fonts are loaded, or once one fails to load: the card
 * is then drawn with the fallback fonts of the tokens.
 */
export const loadShareCardFonts = async ({
  fontSet,
  tokens
}: LoadShareCardFontsParams): Promise<void> => {
  if (!fontSet) {
    return;
  }

  try {
    await Promise.all(getShareCardFonts(tokens).map(font => fontSet.load(font)));
  } catch {
    // The card falls back on the next fonts of each token, as the page would.
  }
};

/**
 * Builds the path of an icon for a canvas, where the browser offers `Path2D`.
 *
 * @returns The builder, `undefined` without `Path2D`.
 */
export const getIconPathBuilder = (): ((path: string) => Path2D) | undefined =>
  typeof Path2D === 'function' ? (path: string) => new Path2D(path) : undefined;

/** Parameters of {@link createShareImage}. */
interface CreateShareImageParams {
  /** Document that makes the canvas. */
  ownerDocument: Pick<Document, 'createElement'>;
  /** What the card shows. */
  content: ShareCardContent;
  /** Tokens of the design system. */
  tokens: ShareCardTokens;
}

/**
 * Draws the image of the card, 1,200 × 630 (M6), and writes it as the address of a PNG, `data:`,
 * which needs no `blob:` address that the Content-Security-Policy would refuse (R10).
 *
 * @returns The address of the image, `null` when the browser draws nothing.
 */
export const createShareImage = ({
  ownerDocument,
  content,
  tokens
}: CreateShareImageParams): string | null => {
  const canvas = ownerDocument.createElement('canvas');
  const { width, height } = SHARE_IMAGE_SIZE;

  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  if (!context) {
    return null;
  }

  drawShareCard({
    context,
    width,
    height,
    scale: width / SHARE_CARD_DRAWN_WIDTH,
    content,
    tokens,
    createPath: getIconPathBuilder()
  });

  return canvas.toDataURL(SHARE_IMAGE_TYPE);
};

/** Parameters of {@link downloadFile}. */
interface DownloadFileParams {
  /** Document of the page, whose body holds the link for the time of its click. */
  ownerDocument: Pick<Document, 'createElement' | 'body'>;
  /** Address of the file, `data:` for the image. */
  url: string;
  /** Name under which the browser saves the file. */
  fileName: string;
}

/**
 * Downloads a file through a link with `download`, clicked then removed at once.
 */
export const downloadFile = ({ ownerDocument, url, fileName }: DownloadFileParams): void => {
  const link = ownerDocument.createElement('a');

  link.href = url;
  link.download = fileName;
  link.hidden = true;
  ownerDocument.body.append(link);
  link.click();
  link.remove();
};

/**
 * Tells whether the browser can copy a text: only with the clipboard of a secure context, as
 * `canCopyText` of the history tells it. The dialog keeps its own copy: importing that one from the
 * chunk of the history would make the bundler split the main script.
 *
 * @param clipboard - Clipboard of the browser, as `navigator.clipboard` gives it.
 * @returns Whether the clipboard can write a text.
 */
export const canWriteText = (clipboard: Partial<Clipboard> | null | undefined): boolean =>
  typeof clipboard?.writeText === 'function';

/** Parameters of {@link isBackdropPoint}. */
interface IsBackdropPointParams {
  /** The dialog. */
  dialog: Element;
  /** What the pointer is on, the `target` of its event. */
  target: EventTarget | null;
  /** Horizontal place of the pointer in the window, in CSS pixels. */
  clientX: number;
  /** Vertical place of the pointer in the window, in CSS pixels. */
  clientY: number;
}

/**
 * Tells whether the pointer is on the backdrop of a modal dialog: the browser gives the dialog
 * itself as the target of a press there, at a place outside its box.
 *
 * @returns Whether the pointer is on the backdrop, rather than on the dialog or its content.
 */
export const isBackdropPoint = ({
  dialog,
  target,
  clientX,
  clientY
}: IsBackdropPointParams): boolean => {
  const isOnDialog = target === dialog;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  const isInsideBox = clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;

  return isOnDialog && !isInsideBox;
};

/**
 * Tells whether the share menu of the system failed for another reason than being closed by the
 * person, which rejects with an `AbortError` and says nothing went wrong.
 *
 * @param error - What `navigator.share` rejected with.
 * @returns Whether the failure deserves a toast.
 */
export const isShareFailure = (error: unknown): boolean => {
  const isClosedMenu = error instanceof DOMException && error.name === SHARE_ABORT_ERROR;

  return !isClosedMenu;
};

/** Parameters of {@link getFocusReturnTarget}. */
interface GetFocusReturnTargetParams {
  /** What had the focus when the dialog opened, as `document.activeElement` gave it. */
  opener: Element | null;
  /** Document of the page. */
  ownerDocument: Pick<Document, 'body' | 'querySelectorAll'>;
  /** Identifier of the calculation of the dialog. */
  entryId: string;
}

/**
 * Finds what takes the focus back once the dialog closes: the button that opened it, or, when the
 * browser did not focus that button on its click (Safari) or it left the page, « Partager le
 * calcul » of the row of the calculation.
 *
 * @returns The element to focus, or `null` when the row left the history too.
 */
export const getFocusReturnTarget = ({
  opener,
  ownerDocument,
  entryId
}: GetFocusReturnTargetParams): HTMLElement | null => {
  const isOpenerShown =
    opener instanceof HTMLElement && opener.isConnected && opener !== ownerDocument.body;

  if (isOpenerShown) {
    return opener;
  }

  const row = [...ownerDocument.querySelectorAll<HTMLElement>(ENTRY_ROW_SELECTOR)].find(
    ({ dataset }) => dataset.entryId === entryId
  );

  return row?.querySelector<HTMLElement>(`.${SHARE_OPENER_CLASS}`) ?? null;
};

/** A line under the actions of the dialog. */
export interface PrivacyLine {
  /** Text of the line. */
  text: string;
  /** Whether the line shows; a hidden one only keeps its place. */
  isShown: boolean;
}

/** Parameters of {@link getPrivacyLines}. */
interface GetPrivacyLinesParams {
  /** Whether the calculation has a note, so that « Inclure la note » shows. */
  hasNote: boolean;
  /** Whether « Inclure la note » is on. */
  includesNote: boolean;
}

/**
 * Gives the lines under the actions, which say what the link carries (Q66). When the calculation
 * has a note, both lines stay in the page, the one that does not hold hidden: the longer keeps the
 * height of the dialog, so that « Inclure la note » never resizes it and moves it under the
 * pointer.
 *
 * @returns The lines, in the order of the page.
 */
export const getPrivacyLines = ({
  hasNote,
  includesNote
}: GetPrivacyLinesParams): PrivacyLine[] => {
  if (!hasNote) {
    return [{ text: SHARE_PRIVACY_NOTE_WITHOUT_NOTE, isShown: true }];
  }

  return [
    { text: SHARE_PRIVACY_NOTE, isShown: includesNote },
    { text: SHARE_PRIVACY_NOTE_WITHOUT_NOTE, isShown: !includesNote }
  ];
};

/**
 * Gives the classes of a line under the actions: a hidden one keeps its place, out of sight.
 *
 * @param isShown - Whether the line shows.
 * @returns The classes of the line.
 */
export const getPrivacyLineClassName = (isShown = true): string =>
  isShown ? 'e-share__privacy-line' : 'e-share__privacy-line is-hidden';
