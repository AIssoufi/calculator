import { HISTORY_PANEL_SELECTOR, HISTORY_SHEET_CLASS } from '../history/constants';
import {
  APPLE_PLATFORM_PATTERN,
  COPY_SHORTCUT_KEYS,
  EDITABLE_SELECTOR,
  ESCAPE_KEY,
  HISTORY_SHORTCUT_KEYS,
  OPEN_LAYER_SELECTOR,
  SHORTCUTS_LIST_KEYS
} from './constants';
import type { OpenDialog, PageShortcut, ShortcutPress } from './types';

/**
 * Tells whether the target of a keyboard event is a field, or inside one, whose typing belongs to
 * it, such as the search of the history.
 *
 * @param target - Target of a keyboard event; anything other than an element is not one.
 * @returns Whether the target is, or is inside, an element of {@link EDITABLE_SELECTOR}.
 */
export const isEditableTarget = (target: unknown): boolean =>
  target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null;

/**
 * Tells whether an element sits in the panel of the history, which leaves the page when H closes
 * it: the focus it holds then goes back to « Historique ».
 *
 * @param element - The element that has the focus; anything other than an element is not in it.
 * @returns Whether the element is, or is inside, the element of {@link HISTORY_PANEL_SELECTOR}.
 */
export const isInHistoryPanel = (element: unknown): boolean =>
  element instanceof Element && element.closest(HISTORY_PANEL_SELECTOR) !== null;

/**
 * Tells what is open above the page. An open menu counts as another dialog, in the sheet of the
 * history too.
 *
 * @param root - Where to look for dialogs and menus. @default document
 * @returns `none`, `historySheet` when the sheet of the history is the only one, or `other`.
 */
export const getOpenDialog = (root: ParentNode = document): OpenDialog => {
  const layers = [...root.querySelectorAll(OPEN_LAYER_SELECTOR)];

  if (layers.length === 0) {
    return 'none';
  }

  const isHistorySheetAlone = layers.every(layer => layer.classList.contains(HISTORY_SHEET_CLASS));

  return isHistorySheetAlone ? 'historySheet' : 'other';
};

/**
 * Tells whether a dialog or a menu is open above the page, such as the sheet of the history or the
 * account menu.
 *
 * @param root - Where to look for one. @default document
 * @returns Whether the page holds an element of {@link OPEN_LAYER_SELECTOR}.
 */
export const isDialogOpen = (root: ParentNode = document): boolean =>
  getOpenDialog(root) !== 'none';

/**
 * Tells whether a key press is an auto-repeat of Escape. A held Escape counts as one press: it
 * closes what is on top, and its repeats neither close what is under it nor clear the calculation.
 *
 * @param press - The key press, such as a `keydown` event.
 * @returns Whether it repeats {@link ESCAPE_KEY}.
 */
export const isRepeatedEscape = ({ key, repeat = false }: ShortcutPress): boolean =>
  key === ESCAPE_KEY && repeat;

/**
 * Tells whether the page holds selected text, which Ctrl C or ⌘C then copies as the browser does.
 *
 * @param selection - Selection of the document, as `document.getSelection()` gives it.
 * @returns Whether it holds at least one character; `false` without a selection.
 */
export const hasSelectedText = (selection: Pick<Selection, 'toString'> | null): boolean =>
  selection !== null && selection.toString() !== '';

/**
 * Tells whether the command key of a platform is ⌘ rather than Ctrl.
 *
 * @param platform - Name of the platform, as `navigator.platform` gives it, such as `MacIntel`.
 * @returns Whether it is macOS, iOS or iPadOS; `false` for anything that is not a text.
 * @example isApplePlatform('MacIntel') // true
 */
export const isApplePlatform = (platform: unknown): boolean =>
  typeof platform === 'string' && APPLE_PLATFORM_PATTERN.test(platform);

/** Parameters of {@link matchPageShortcut}. */
interface MatchPageShortcutParams {
  /** The key press, such as a `keydown` event. */
  press: ShortcutPress;
  /** Whether the command key of the platform is ⌘, on a Mac, rather than Ctrl. @default false */
  isApple?: boolean;
  /** Whether the key was typed in a field, which keeps it. @default false */
  isInField?: boolean;
  /** Whether the page holds selected text, which the browser copies itself. @default false */
  hasSelection?: boolean;
  /** What is open above the page, a dialog or a menu. @default 'none' */
  openDialog?: OpenDialog;
}

/**
 * Tells which shortcut of the page a key press asks for (Settings mockup):
 *
 * - H opens or closes the history, and also closes its sheet; any other dialog or a menu keeps it.
 * - Ctrl C, or ⌘C on a Mac, copies the result, unless text is selected, which the browser copies,
 *   or a dialog or a menu is open; with Shift or Alt, it is a shortcut of the browser.
 * - `?`, typed with Shift or without, opens the Settings panel on the list of the shortcuts, unless
 *   a dialog or a menu is open, the sheet of the history included.
 *
 * A key held down repeats nothing, a key typed in a field or composed by an input method belongs to
 * them, and any other combination with Ctrl, ⌘ or Alt is left to the browser.
 *
 * @returns The shortcut, or `null` for a press that asks for none.
 * @example matchPageShortcut({ press: { key: 'c', metaKey: true }, isApple: true }) // 'copyResult'
 */
export const matchPageShortcut = ({
  press,
  isApple = false,
  isInField = false,
  hasSelection = false,
  openDialog = 'none'
}: MatchPageShortcutParams): PageShortcut | null => {
  const isReadablePress = typeof press?.key === 'string';

  if (!isReadablePress) {
    return null;
  }

  const { key, ctrlKey = false, metaKey = false, altKey = false, shiftKey = false } = press;
  const isIgnoredPress = Boolean(press.repeat) || Boolean(press.isComposing) || isInField;

  if (isIgnoredPress) {
    return null;
  }

  const holdsPlatformCommandKey = isApple ? metaKey && !ctrlKey : ctrlKey && !metaKey;
  const holdsCommandKeyAlone = holdsPlatformCommandKey && !altKey && !shiftKey;
  const isCopyPress = COPY_SHORTCUT_KEYS.includes(key) && holdsCommandKeyAlone;

  if (isCopyPress) {
    const leavesCopyToBrowser = hasSelection || openDialog !== 'none';

    return leavesCopyToBrowser ? null : 'copyResult';
  }

  const holdsModifier = ctrlKey || metaKey || altKey;

  if (holdsModifier) {
    return null;
  }

  const isShortcutsListPress = SHORTCUTS_LIST_KEYS.includes(key);

  if (isShortcutsListPress) {
    return openDialog === 'none' ? 'showShortcuts' : null;
  }

  const isHistoryPress = HISTORY_SHORTCUT_KEYS.includes(key);
  const isHistoryReachable = openDialog !== 'other';

  return isHistoryPress && isHistoryReachable ? 'toggleHistory' : null;
};
