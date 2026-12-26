import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { MAX_NOTE_LENGTH, NOTE_FIELD_CLASS } from '../../../../constants';
import { chooseTexts } from '../../../../../language/language';
import { NOTE_EDITOR_TEXTS } from './texts';
import './NoteEditor.css';

/** Props of {@link NoteEditor}. */
interface NoteEditorProps {
  /** Note of the calculation, which the field starts from. @default '' */
  note?: string;
  /** Called with the text typed, once « OK » or Enter saves it. */
  onSave?: (note: string) => void;
  /** Called once Escape closes the field without saving it. */
  onCancel?: () => void;
}

/**
 * Renders the field of the note of a row (mockup `HistRow`): a field of 60 characters at most,
 * named « Note du calcul » for screen readers, which takes the focus, and « OK » in amber. Enter
 * saves the note, as « OK » does; Escape closes the field without saving it, and leaves open the
 * sheet around it.
 */
export function NoteEditor({ note = '', onSave, onCancel }: NoteEditorProps) {
  const [draft, setDraft] = useState(note);
  const fieldRef = useRef<HTMLInputElement>(null);
  const { label, placeholder, save } = chooseTexts(NOTE_EDITOR_TEXTS);

  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSave?.(draft);
      return;
    }

    if (event.key === 'Escape') {
      // A modal dialog closes on Escape too, unless the key is cancelled.
      event.preventDefault();
      event.stopPropagation();
      onCancel?.();
    }
  };

  return (
    <div className="note-editor">
      <label className="note-editor__label">
        <span className="visually-hidden">{label}</span>
        <input
          ref={fieldRef}
          className={`e-input ${NOTE_FIELD_CLASS}`}
          maxLength={MAX_NOTE_LENGTH}
          placeholder={placeholder}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </label>
      <button
        type="button"
        className="e-chip e-chip--amber note-editor__save"
        onClick={() => onSave?.(draft)}
      >
        {save}
      </button>
    </div>
  );
}
