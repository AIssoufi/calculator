import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

import { useAppSelector } from '../../../app/hooks';
import { renderWithStore } from '../../../app/testUtils';
import { NUMBER_FORMAT } from '../../calculator/texts';
import { deleteHistoryEntry } from '../../history/historySlice';
import { createTestEntry } from '../../history/testUtils';
import type { HistoryEntry } from '../../history/types';
import { selectShownToast } from '../../toast/toastSlice';
import { SHARE_OPENER_CLASS } from '../constants';
import { openShareDialog, selectSharedEntryId } from '../shareSlice';
import { createFakeContext } from '../testUtils';
import { SHARE_PRIVACY_NOTE, SHARE_PRIVACY_NOTE_WITHOUT_NOTE } from './constants';
import { ShareDialog } from './ShareDialog';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** The note of the Share mockup. */
const NOTE = 'TVA facture Dupont';

/** The text of `1 250 × 12 % = 150`, as « Copier en texte » writes it. */
const VAT_TEXT = `1${THOUSANDS_SEPARATOR}250 × 12 % = 150`;

/** The query of the link of the Share mockup. */
const VAT_SEARCH = '?c=1250x12%25&n=TVA+facture+Dupont';

/** Box of the dialog in the tests, which jsdom does not lay out, as on the Share capture. */
const DIALOG_BOX = { x: 80, y: 54, width: 560, height: 532 };

/** The address of a PNG that the fake canvas writes. */
const PNG_URL = 'data:image/png;base64,iVBORw0KGgo=';

/** A place inside {@link DIALOG_BOX}, in CSS pixels of the window. */
const INSIDE_POINT = { clientX: 300, clientY: 300 };

/** A place on the backdrop, left of {@link DIALOG_BOX}. */
const BACKDROP_POINT = { clientX: 20, clientY: 300 };

/** A place of the pointer in the window. */
interface Point {
  /** Horizontal place, in CSS pixels. */
  clientX: number;
  /** Vertical place, in CSS pixels. */
  clientY: number;
}

/** Parameters of {@link pressDialog}. */
interface PressDialogParams {
  /** The dialog, the target of both events, as a browser gives it for its backdrop. */
  dialog: HTMLElement;
  /** Where the press starts. */
  start: Point;
  /** Where the press ends, where the browser sends its click. */
  end: Point;
}

/** Presses the pointer on the dialog, from one place to another. */
const pressDialog = ({ dialog, start, end }: PressDialogParams) => {
  fireEvent.pointerDown(dialog, start);
  fireEvent.click(dialog, end);
};

/** Renders the dialog while a calculation is shared, as the host of the page does. */
function OpenDialog() {
  const sharedEntryId = useAppSelector(selectSharedEntryId);

  return sharedEntryId === null ? null : <ShareDialog />;
}

/** Parameters of {@link renderDialog}. */
interface RenderDialogParams {
  /** The calculation of the history that the dialog shares. */
  entry?: HistoryEntry;
  /** Whether the browser offers its share menu, `navigator.share`. */
  share?: (data: ShareData) => Promise<void>;
  /** Whether the browser can copy, with the clipboard of a secure context. */
  canCopy?: boolean;
  /** Whether the click on the button that opens the dialog focused it, as Safari does not. */
  isOpenerFocused?: boolean;
}

/**
 * Renders the dialog opened from a button of the page, on a calculation of the history: `1 250 ×
 * 12 % = 150`, with the note of the Share mockup, by default.
 */
const renderDialog = ({
  entry = createTestEntry({ note: NOTE }),
  share,
  canCopy = true,
  isOpenerFocused = true
}: RenderDialogParams = {}) => {
  const writeText = vi.fn(() => Promise.resolve());
  const opener = document.createElement('button');

  document.body.append(opener);

  if (isOpenerFocused) {
    opener.focus();
  }

  const rendered = renderWithStore({
    ui: <OpenDialog />,
    entries: [entry],
    clipboard: { writeText }
  });

  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue(
    (canCopy ? { writeText } : undefined) as unknown as Clipboard
  );
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
  act(() => {
    rendered.store.dispatch(openShareDialog(entry.id));
  });
  const dialog = screen.getByRole('dialog', { name: 'Partager ce calcul' });

  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect(DIALOG_BOX));

  return { ...rendered, entry, dialog, opener, writeText };
};

describe('ShareDialog', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens as a modal dialog, the focus on « Fermer »', () => {
    const { dialog } = renderDialog();

    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('heading', { level: 2, name: 'Partager ce calcul' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('shows the card as an image named after the calculation and its note', () => {
    const { dialog } = renderDialog();

    expect(within(dialog).getByRole('img', { name: `${VAT_TEXT} · ${NOTE}` })).toBeVisible();
    expect(dialog.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the link of the calculation and its note in a field that cannot be typed in', () => {
    renderDialog();

    const field = screen.getByRole('textbox', { name: 'Lien du calcul' });

    expect(field).toHaveValue(`${window.location.origin}/${VAT_SEARCH}`);
    expect(field).toHaveAttribute('readonly');
  });

  it('includes the note, then leaves it out of the link and the card with « Inclure la note »', async () => {
    const { user } = renderDialog();
    const noteSwitch = screen.getByRole('switch', { name: 'Inclure la note' });

    expect(noteSwitch).toHaveAttribute('aria-checked', 'true');

    await user.click(noteSwitch);

    expect(noteSwitch).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('textbox', { name: 'Lien du calcul' })).toHaveValue(
      `${window.location.origin}/?c=1250x12%25`
    );
    expect(screen.getByRole('img', { name: VAT_TEXT })).toBeVisible();
  });

  it('toggles « Inclure la note » with a press anywhere on its row, as the Switch guideline asks', async () => {
    const { user } = renderDialog();

    await user.click(screen.getByText('Inclure la note'));

    expect(screen.getByRole('switch', { name: 'Inclure la note' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  it('offers no « Inclure la note » for a calculation without a note', () => {
    renderDialog({ entry: createTestEntry() });

    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByRole('img', { name: VAT_TEXT })).toBeVisible();
  });

  it('offers no « Inclure la note » for a note of spaces alone, which nothing would carry', () => {
    renderDialog({ entry: createTestEntry({ note: ' \t ' }) });

    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByText(SHARE_PRIVACY_NOTE_WITHOUT_NOTE)).not.toHaveAttribute('aria-hidden');
    expect(screen.queryByText(SHARE_PRIVACY_NOTE)).toBeNull();
  });

  it('says what the link carries under the actions: the calculation, then its note if it goes', async () => {
    const { user } = renderDialog();
    const withNote = screen.getByText(SHARE_PRIVACY_NOTE);
    const withoutNote = screen.getByText(SHARE_PRIVACY_NOTE_WITHOUT_NOTE);

    expect(withNote).not.toHaveAttribute('aria-hidden');
    expect(withoutNote).toHaveAttribute('aria-hidden', 'true');
    expect(withoutNote).toHaveClass('is-hidden');

    await user.click(screen.getByRole('switch', { name: 'Inclure la note' }));

    expect(withoutNote).not.toHaveAttribute('aria-hidden');
    expect(withNote).toHaveAttribute('aria-hidden', 'true');
    expect(withNote).toHaveClass('is-hidden');
  });

  it('copies the link with « Copier le lien », then says « Lien copié » inside the dialog', async () => {
    const { user, dialog, writeText } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Copier le lien' }));

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/${VAT_SEARCH}`);
    expect(await within(dialog).findByText('Lien copié')).toBeVisible();
  });

  it('copies the calculation as text with « Copier en texte », then says « Copié »', async () => {
    const { user, dialog, writeText } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Copier en texte' }));

    expect(writeText).toHaveBeenCalledWith(`${VAT_TEXT} · ${NOTE}`);
    expect(await within(dialog).findByText('Copié')).toBeVisible();
  });

  it('offers no copy where the browser cannot copy, outside a secure context', () => {
    renderDialog({ canCopy: false });

    expect(screen.queryByRole('button', { name: 'Copier le lien' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copier en texte' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Lien du calcul' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Télécharger l’image' })).toBeVisible();
  });

  it('offers the link of a rounded result, with its full value', async () => {
    const share = vi.fn(() => Promise.resolve());
    const { user } = renderDialog({
      entry: createTestEntry({
        expression: [
          {
            type: 'number',
            value: '0.333333333333',
            fullValue: '0.3333333333333333',
            isRounded: true
          },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1',
        isResultRounded: true
      }),
      share
    });
    const link = `${window.location.origin}/?c=0.3333333333333333x3`;

    expect(screen.getByRole('textbox', { name: 'Lien du calcul' })).toHaveValue(link);
    expect(screen.getByRole('button', { name: 'Copier le lien' })).toBeVisible();
    expect(screen.getByText(SHARE_PRIVACY_NOTE_WITHOUT_NOTE)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Partager…' }));

    expect(share).toHaveBeenCalledWith({
      title: 'Calcul partagé',
      text: '0,333333333333 × 3 = 1',
      url: link
    });
  });

  it('offers no link for a row kept before #149, which gives another result', () => {
    renderDialog({
      entry: createTestEntry({
        expression: [
          { type: 'number', value: '0.333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1'
      }),
      share: vi.fn(() => Promise.resolve())
    });

    expect(screen.queryByRole('textbox', { name: 'Lien du calcul' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copier le lien' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Copier en texte' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Partager…' })).toBeVisible();
    expect(screen.queryByText(/^Le lien contient/)).toBeNull();
  });

  it('offers « Partager… » only where the browser has a share menu', () => {
    renderDialog();

    expect(screen.queryByRole('button', { name: 'Partager…' })).toBeNull();
  });

  it('opens the share menu of the system with the calculation and its link', async () => {
    const share = vi.fn(() => Promise.resolve());
    const { user } = renderDialog({ share });

    await user.click(screen.getByRole('button', { name: 'Partager…' }));

    expect(share).toHaveBeenCalledWith({
      title: 'Calcul partagé',
      text: `${VAT_TEXT} · ${NOTE}`,
      url: `${window.location.origin}/${VAT_SEARCH}`
    });
  });

  it('shares the text alone when no link can carry the calculation', async () => {
    const share = vi.fn(() => Promise.resolve());
    const { user } = renderDialog({
      entry: createTestEntry({
        expression: [
          { type: 'number', value: '0.333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1'
      }),
      share
    });

    await user.click(screen.getByRole('button', { name: 'Partager…' }));

    expect(share).toHaveBeenCalledWith({ title: 'Calcul partagé', text: '0,333333333333 × 3 = 1' });
  });

  it('says nothing once the share menu is closed without sharing', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('Share canceled', 'AbortError')));
    const { user, dialog, store } = renderDialog({ share });

    await user.click(screen.getByRole('button', { name: 'Partager…' }));

    await waitFor(() => expect(share).toHaveBeenCalled());
    await act(() => Promise.resolve());

    expect(selectShownToast(store.getState())).toBeNull();
    expect(dialog.querySelector('.e-toast')).toBeNull();
  });

  it('says « Partage impossible » when the share menu fails', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('Not allowed', 'NotAllowedError')));
    const { user, dialog } = renderDialog({ share });

    await user.click(screen.getByRole('button', { name: 'Partager…' }));

    expect(await within(dialog).findByText('Partage impossible')).toBeVisible();
  });

  it('draws the note in the image cleaned, as the link and the text carry it', async () => {
    const { context, texts } = createFakeContext();

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as ReturnType<HTMLCanvasElement['getContext']>
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(PNG_URL);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { user, dialog } = renderDialog({
      entry: createTestEntry({ note: '  TVA\n facture \tDupont ' })
    });

    await user.click(screen.getByRole('button', { name: 'Télécharger l’image' }));

    expect(await within(dialog).findByText('Image enregistrée')).toBeVisible();
    expect(texts.map(({ text }) => text)).toContain(NOTE);
  });

  it('downloads the image as calcul-150.png, then says « Image enregistrée »', async () => {
    const { context } = createFakeContext();
    const downloads: string[][] = [];

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as ReturnType<HTMLCanvasElement['getContext']>
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(PNG_URL);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
      this: HTMLAnchorElement
    ) {
      downloads.push([this.href, this.download]);
    });
    const { user, dialog } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Télécharger l’image' }));

    expect(await within(dialog).findByText('Image enregistrée')).toBeVisible();
    expect(downloads).toEqual([[PNG_URL, 'calcul-150.png']]);
  });

  it('says « Image impossible à enregistrer » when the browser draws no image', async () => {
    const { user, dialog } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Télécharger l’image' }));

    expect(await within(dialog).findByText('Image impossible à enregistrer')).toBeVisible();
  });

  it('closes with « Fermer », then gives the focus back to the button that opened it', async () => {
    const { user, store, opener } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(store.getState().share.sharedEntryId).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('closes with Escape', () => {
    const { store, dialog } = renderDialog();

    fireEvent(dialog, new Event('cancel', { cancelable: true }));

    expect(store.getState().share.sharedEntryId).toBeNull();
  });

  it('closes with a press beside it, on the backdrop, and stays open with one inside', () => {
    const { store, dialog } = renderDialog();

    pressDialog({ dialog, start: INSIDE_POINT, end: INSIDE_POINT });

    expect(store.getState().share.sharedEntryId).not.toBeNull();

    pressDialog({ dialog, start: BACKDROP_POINT, end: BACKDROP_POINT });

    expect(store.getState().share.sharedEntryId).toBeNull();
  });

  it('stays open after a press that starts inside it and ends on the backdrop, as a selection', () => {
    const { store, dialog } = renderDialog();

    pressDialog({ dialog, start: INSIDE_POINT, end: BACKDROP_POINT });

    expect(store.getState().share.sharedEntryId).not.toBeNull();
  });

  it('stays open after a press that starts on the backdrop and ends inside it', () => {
    const { store, dialog } = renderDialog();

    pressDialog({ dialog, start: BACKDROP_POINT, end: INSIDE_POINT });

    expect(store.getState().share.sharedEntryId).not.toBeNull();
  });

  it('gives the focus to « Partager le calcul » of the row when its click did not focus it', async () => {
    const row = document.createElement('li');
    const rowShareButton = document.createElement('button');
    const entry = createTestEntry({ note: NOTE });

    row.dataset.entryId = entry.id;
    rowShareButton.className = SHARE_OPENER_CLASS;
    row.append(rowShareButton);
    document.body.append(row);
    const { user, opener } = renderDialog({ entry, isOpenerFocused: false });

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(opener).not.toHaveFocus();
    expect(rowShareButton).toHaveFocus();
    row.remove();
  });

  it('closes when its calculation leaves the history', () => {
    const { store, entry } = renderDialog();

    act(() => {
      store.dispatch(deleteHistoryEntry(entry.id));
    });

    expect(store.getState().share.sharedEntryId).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes at once when opened on a calculation that is not in the history', () => {
    const { store } = renderWithStore({ ui: <OpenDialog />, entries: [createTestEntry()] });

    act(() => {
      store.dispatch(openShareDialog('gone'));
    });

    expect(store.getState().share.sharedEntryId).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
