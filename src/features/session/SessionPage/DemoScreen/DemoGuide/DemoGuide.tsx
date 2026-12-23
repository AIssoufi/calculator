import { Icon } from '../../../../../components/Icon';
import { LOG_OUT_ICON_PATH } from '../../constants';
import { DEMO_MOMENTS } from '../constants';
import { getMoment, isLastMoment } from '../utils';
import { GUIDE_LABEL, LEAVE_LABEL, LEAVE_LABEL_REST, NEXT_LABEL, REPLAY_LABEL } from './constants';
import './DemoGuide.css';

/** Props of {@link DemoGuide}. */
interface DemoGuideProps {
  /** Index of the moment that it tells, from 0. @default 0 */
  momentIndex?: number;
  /** Identifier of the sentence, for the heading that it describes. None by default. */
  sentenceId?: string;
  /** Called to leave the demonstration. Without it, the button does nothing. */
  onLeave?: () => void;
  /** Called to go to the next moment, or back to the first one. Without it, nothing happens. */
  onNext?: () => void;
}

/**
 * Renders the card that guides the visitor through the demonstration, in place of the footer: the
 * sentence that tells the moment, the only status that screen readers announce, once a moment;
 * where the visitor is; « Quitter la démonstration », then « Suivant », which reads « Revoir » at
 * the last moment and keeps the focus as it does.
 */
export function DemoGuide({ momentIndex = 0, sentenceId, onLeave, onNext }: DemoGuideProps) {
  return (
    <section className="demo-guide" aria-label={GUIDE_LABEL}>
      <p id={sentenceId} className="demo-guide__sentence" role="status">
        {getMoment(momentIndex).sentence}
      </p>
      <span className="demo-guide__count">
        {momentIndex + 1} sur {DEMO_MOMENTS.length}
      </span>
      <button
        type="button"
        className="e-chip demo-guide__button demo-guide__leave"
        aria-label={`${LEAVE_LABEL} ${LEAVE_LABEL_REST}`}
        onClick={() => onLeave?.()}
      >
        <Icon path={LOG_OUT_ICON_PATH} />
        <span>
          {LEAVE_LABEL}
          <span className="demo-guide__leave-rest"> {LEAVE_LABEL_REST}</span>
        </span>
      </button>
      <button
        type="button"
        className="e-chip demo-guide__button demo-guide__next"
        onClick={() => onNext?.()}
      >
        {isLastMoment(momentIndex) ? REPLAY_LABEL : NEXT_LABEL}
      </button>
    </section>
  );
}
