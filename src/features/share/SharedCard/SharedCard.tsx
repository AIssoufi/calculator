import { useLayoutEffect, useRef, useState } from 'react';

import { useAppDispatch } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { showCalculation } from '../../calculator/calculatorSlice';
import { EQUALS_KEY_SELECTOR } from '../../calculator/constants';
import { formatTerms } from '../../calculator/expression';
import { formatDisplayNumber } from '../../calculator/format';
import { NOTE_ICON_SYMBOL } from '../../history/constants';
import { addHistoryEntry } from '../../history/historySlice';
import { showToast } from '../../toast/toastSlice';
import { LINK_ICON_PATH } from '../utils/constants';
import { parseSharedLink, removeSharedLinkParams } from '../utils/link';
import {
  CLOSE_LABEL,
  INCOMPLETE_LINK_TOAST,
  KEEP_LABEL,
  SHARED_CARD_LABEL,
  SHARED_CARD_NAME
} from './constants';
import { useOverlayPlacement } from './hooks';
import './SharedCard.css';

/** Gives the focus to `=`, so that Enter goes on from the shared result, as « Réutiliser » does. */
const focusEquals = () => document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR)?.focus();

/**
 * Renders the card of a calculation received by link (`SharedCard` guideline, Shared mockup):
 * above the body of the calculator where both fit in the window, over the top of its screen
 * elsewhere. It holds its label, its expression and its result, its note in amber, « Garder dans
 * mon historique », which adds it to the history, and « Fermer ». On opening, it reads the address
 * once, takes the parameters of the link out of it, and shows the calculation on the screen,
 * replayed by the engine, ready to go on; a link it cannot read shows the toast « Ce lien de calcul
 * est incomplet » and leaves the calculator empty. Both buttons close the card and give the focus
 * to `=`. Must be rendered inside a react-redux `<Provider>`, in the main landmark.
 */
export function SharedCard() {
  const dispatch = useAppDispatch();
  const [shared] = useState(() => parseSharedLink(window.location.search));
  const [isOpen, setIsOpen] = useState(true);
  const cardRef = useRef<HTMLElement>(null);

  // Before the first paint, so that the card is placed for the calculation that the screen then
  // shows, rather than for an empty screen (#462).
  useLayoutEffect(() => {
    removeSharedLinkParams({ location: window.location, history: window.history });

    if (shared) {
      dispatch(showCalculation(shared.calculator));
    } else {
      dispatch(showToast({ message: INCOMPLETE_LINK_TOAST, tone: 'error' }));
    }
  }, [dispatch, shared]);

  const isShown = shared !== null && isOpen;

  useOverlayPlacement({ cardRef, isShown });

  if (!isShown) {
    return null;
  }

  const close = () => {
    focusEquals();
    setIsOpen(false);
  };

  const keep = () => {
    dispatch(addHistoryEntry(shared.recorded));
    close();
  };

  const { expression } = shared.calculator;
  const { result, note } = shared.recorded;

  return (
    <section ref={cardRef} className="e-shared-card" aria-label={SHARED_CARD_NAME}>
      <p className="e-shared-card__label">
        <Icon path={LINK_ICON_PATH} />
        {SHARED_CARD_LABEL}
      </p>
      <p className="e-shared-card__calculation">
        {formatTerms(expression.terms)}{' '}
        <span className="e-shared-card__result">{formatDisplayNumber(result)}</span>
      </p>
      {note && (
        <p className="e-shared-card__note">
          <Icon symbol={NOTE_ICON_SYMBOL} />
          <bdi>{note}</bdi>
        </p>
      )}
      <div className="e-shared-card__actions">
        <button type="button" className="e-chip e-shared-card__keep" onClick={keep}>
          {KEEP_LABEL}
        </button>
        <button type="button" className="e-chip" onClick={close}>
          {CLOSE_LABEL}
        </button>
      </div>
    </section>
  );
}
