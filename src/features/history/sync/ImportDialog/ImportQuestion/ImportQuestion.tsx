import { Icon } from '../../../../../components/Icon';
import { formatTerms } from '../../../../calculator/expression';
import { formatDisplayNumber } from '../../../../calculator/format';
import type { ImportOffer } from '../../start';
import {
  CLOUD_ICON_PATH,
  IMPORT_CONFIRM_LABEL,
  IMPORT_DECLINE_LABEL,
  IMPORT_PREVIEW_COUNT
} from '../constants';
import { describeImportOffer, describeKeptOnDevice, describeOtherEntries } from '../utils';

/** An offer without calculations, the default of {@link ImportQuestion}. */
const EMPTY_OFFER: ImportOffer = { entries: [], entryCount: 0, noteCount: 0 };

/** Props of {@link ImportQuestion}. */
interface ImportQuestionProps {
  /** What the import offers. @default no calculation */
  offer?: ImportOffer;
  /** Called on « Ajouter à mon compte ». */
  onConfirm?: () => void;
  /** Called on « Ne pas importer ». */
  onDecline?: () => void;
}

/**
 * Renders the question of the import (Import mockup): what the device holds, its three newest
 * calculations with their results, « et 9 autres », « Ajouter à mon compte », « Ne pas importer »
 * and the note that nothing is erased without the import.
 */
export function ImportQuestion({ offer = EMPTY_OFFER, onConfirm, onDecline }: ImportQuestionProps) {
  const shown = offer.entries.slice(0, IMPORT_PREVIEW_COUNT);
  const others = describeOtherEntries(offer.entryCount - shown.length);

  return (
    <div className="history-import__step">
      <p className="history-import__text">{describeImportOffer(offer)}</p>
      <div>
        <ul className="history-import__list">
          {shown.map(entry => (
            <li key={entry.id} className="history-import__row">
              <span className="history-import__expression">{formatTerms(entry.expression)}</span>
              <span className="history-import__result">= {formatDisplayNumber(entry.result)}</span>
            </li>
          ))}
        </ul>
        {others !== null && <p className="history-import__others">{others}</p>}
      </div>
      <button type="button" className="e-btn e-btn--primary" onClick={() => onConfirm?.()}>
        <Icon path={CLOUD_ICON_PATH} />
        {IMPORT_CONFIRM_LABEL}
      </button>
      <button type="button" className="e-btn" onClick={() => onDecline?.()}>
        {IMPORT_DECLINE_LABEL}
      </button>
      <p className="history-import__note">{describeKeptOnDevice(offer.entryCount)}</p>
    </div>
  );
}
