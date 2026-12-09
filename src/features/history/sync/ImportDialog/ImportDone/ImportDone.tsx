import { useEffect, useRef } from 'react';

import { Icon } from '../../../../../components/Icon';
import { CHECK_ICON_PATH } from '../../../../toast/constants';
import type { ImportCounts } from '../../start';
import { IMPORT_DONE_LABEL } from '../constants';
import { describeImportDone } from '../utils';

/** Nothing added, the default of {@link ImportDone}. */
const NOTHING_ADDED: ImportCounts = { entryCount: 0, noteCount: 0 };

/** Props of {@link ImportDone}. */
interface ImportDoneProps {
  /** What the import added. @default nothing */
  added?: ImportCounts;
  /** Called on « Ouvrir la calculatrice ». */
  onClose?: () => void;
}

/**
 * Renders the import done (Import mockup): the banner of what was added, « 12 calculs et 3 notes
 * importés. Ils sont maintenant sur tous vos appareils. », then « Ouvrir la calculatrice », which
 * takes the focus.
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
        <Icon path={CHECK_ICON_PATH} />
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
