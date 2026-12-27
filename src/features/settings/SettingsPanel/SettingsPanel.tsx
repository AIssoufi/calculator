import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type SyntheticEvent
} from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { useBackdropClose } from '../../../hooks/useBackdropClose';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { getFocusReturnTarget } from '../../../utils/focusReturn';
import { createSheetDragHandler } from '../../../utils/sheetDrag';
import { PANEL_LAYOUT_QUERY } from '../../history/constants';
import { chooseTexts, getTexts } from '../../language/language';
import { canChooseLanguage } from '../../language/utils';
import { closeSettingsPanel, selectOpenSettingsSection } from '../settingsSlice';
import { SETTINGS_TEXTS } from '../texts';
import {
  BODY_CLASS_NAME,
  BODY_SELECTOR,
  CLOSE_ICON_PATH,
  MODAL_CLASS_NAME,
  SHEET_CLASS_NAME
} from './constants';
import { EffectsControl } from './EffectsControl';
import { usePreviewSparks } from './hooks/usePreviewSparks';
import { LanguageControl } from './LanguageControl';
import { ShortcutList } from './ShortcutList';
import { SETTINGS_PANEL_TEXTS } from './texts';
import { scrollToChild } from './utils';
import './SettingsPanel.css';

/** Props of {@link SettingsPanel}. */
interface SettingsPanelProps {
  /** Host name of the page, which offers the choice of the language or not. @default location.hostname */
  hostname?: string;
}

/**
 * Renders the Settings panel (Settings mockup): its title « Réglages » and « Fermer », the setting
 * « Effets », whose choice plays a preview burst on a canvas of its own above the scrim, the setting
 * « Langue », everywhere but on the live site until #501, then the list of the keyboard shortcuts.
 * A modal dialog that keeps the focus, first on « Fermer »: in the middle of the window where the
 * history is a panel, and a sheet from the bottom elsewhere, whose content scrolls and which a drag
 * downwards closes (`Sheet` guideline). Opened from « Raccourcis clavier » or `?`, it scrolls to the
 * list of the shortcuts. « Fermer », Escape or a press beside it close it, and the focus goes back to
 * where it was. Must be rendered inside a react-redux `<Provider>`, while the panel is open.
 */
export function SettingsPanel({ hostname = window.location.hostname }: SettingsPanelProps) {
  const dispatch = useAppDispatch();
  const section = useAppSelector(selectOpenSettingsSection);
  const showsModal = useMediaQuery(PANEL_LAYOUT_QUERY);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shortcutsHeadingRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openerRef = useRef<Element | null>(null);
  const titleId = useId();

  const close = () => {
    dispatch(closeSettingsPanel());
  };

  const backdropHandlers = useBackdropClose({ onClose: close });
  const startDrag = createSheetDragHandler({
    onClose: close,
    scrollerSelector: BODY_SELECTOR
  });
  const playPreview = usePreviewSparks(canvasRef);

  useLayoutEffect(() => {
    openerRef.current ??= document.activeElement;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }

    return () => {
      getFocusReturnTarget({ opener: openerRef.current, ownerDocument: document })?.focus();
    };
  }, []);

  // After the dialog opens, so that the list is laid out: the body alone scrolls, and « Fermer »
  // keeps the focus, at the top of the panel.
  useEffect(() => {
    const body = bodyRef.current;
    const heading = shortcutsHeadingRef.current;
    const opensOnShortcuts = section === 'shortcuts';

    if (!opensOnShortcuts || !body || !heading) {
      return;
    }

    scrollToChild({ container: body, child: heading });
  }, [section]);

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const startPress = (event: PointerEvent<HTMLDialogElement>) => {
    backdropHandlers.onPointerDown(event);

    if (!showsModal) {
      startDrag(event);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={showsModal ? MODAL_CLASS_NAME : SHEET_CLASS_NAME}
      aria-labelledby={titleId}
      onCancel={cancel}
      onPointerDown={startPress}
      onClick={backdropHandlers.onClick}
    >
      {!showsModal && <div className="e-sheet__handle" aria-hidden="true" />}
      <div className="settings__header">
        <h2 id={titleId} className="settings__title">
          {getTexts(SETTINGS_TEXTS).label}
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="e-iconbtn e-iconbtn--ghost"
          aria-label={chooseTexts(SETTINGS_PANEL_TEXTS).close}
          onClick={close}
        >
          <Icon path={CLOSE_ICON_PATH} />
        </button>
      </div>
      <div ref={bodyRef} className={BODY_CLASS_NAME}>
        <EffectsControl onChoose={playPreview} />
        <hr className="settings__rule" />
        {canChooseLanguage(hostname) && (
          <>
            <LanguageControl />
            <hr className="settings__rule" />
          </>
        )}
        <ShortcutList headingRef={shortcutsHeadingRef} />
      </div>
      <canvas ref={canvasRef} className="e-particles e-particles--fx" aria-hidden="true" />
    </dialog>
  );
}
