import { useEffect, useRef } from 'react';

import { Icon } from '../../../../../components/Icon';
import { CHECK_ICON_SYMBOL } from '../../../../toast/constants';
import { IMPORT_DONE_LABEL } from '../constants';
import { describeImportDone, type ImportDoneCounts } from '../utils';

/** Nothing added, the default of {@link ImportDone}. */
const NOTHING_ADDED: ImportDoneCounts = { entryCount: 0, noteCount: 0 };

/** Props of {@link ImportDone}. */
interface ImportDoneProps {
  /** What the import added, and whether it waits for the server. @default nothing */
  added?: ImportDoneCounts;
  /** Called on « Ouvrir la calculatrice ». */
  onClose?: () => void;
}

/**
 * Renders the import done (Import mockup): the banner of what was added, « 12 calculs et 3 notes
 * importés. Ils sont maintenant sur tous vos appareils. », or « 12 calculs ajoutés à votre compte.
 * Ils rejoindront vos autres appareils dès que possible. » while they wait for the server, then
 * « Ouvrir la calculatrice », which takes the focus.
 */
export function ImportDone({ added = NOTHING_ADDED, onClose }: ImportDoneProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { lead, rest } = describeImportDone(added);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  return (
    <div className="history-import__step">
      <div className="e-banner e-banner--ok" role="status">
        <Icon symbol={CHECK_ICON_SYMBOL} />
        <span>
          <strong>{lead}</strong> {rest}
        </span>
      </div>
      <button
        ref={closeButtonRef}
        type="button"
        className="e-btn e-btn--primary"
        onClick={() => onClose?.()}
      >
        {IMPORT_DONE_LABEL}
      </button>
    </div>
  );
}
