import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { getTexts } from '../../language/language';
import { NOTE_ICON_SYMBOL, PANEL_LAYOUT_QUERY } from '../constants';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { HISTORY_TEXTS } from '../texts';
import { addLastEntryNote, selectLastEntry } from '../viewSlice';
import './LastNote.css';

/**
 * Renders, under the result of a `=`, the chip « Ajouter une note », which opens the history on the
 * field of the note of that calculation, in the panel or in the sheet; once the note is saved, the
 * note itself, in amber (Main). Nothing shows once the next key leaves that result, nor where the
 * screen cannot hold them without pushing the keys: on a phone, the box around them measures the
 * room that the screen leaves, and hides them without it (#415). It sits apart from the result,
 * which alone is announced. Must be rendered inside a react-redux `<Provider>`, in the screen.
 */
export function LastNote() {
  const dispatch = useAppDispatch();
  const lastEntry = useAppSelector(selectLastEntry);
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);

  if (!lastEntry) {
    return null;
  }

  return (
    <div className="last-note">
      {lastEntry.note ? (
        <div className="e-screen__note">{lastEntry.note}</div>
      ) : (
        <button
          type="button"
          className="e-chip e-chip--amber"
          onClick={() => dispatch(addLastEntryNote({ inPanel: showsPanel }))}
        >
          <Icon symbol={NOTE_ICON_SYMBOL} />
          {getTexts(HISTORY_TEXTS).addNote}
        </button>
      )}
    </div>
  );
}
