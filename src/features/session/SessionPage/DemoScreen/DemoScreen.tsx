import { useId } from 'react';

import { Effects } from '../../../effects';
import { Toast } from '../../../toast/Toast';
import { DemoGuide } from './DemoGuide';
import { DemoHeader } from './DemoHeader';
import { DemoPicture } from './DemoPicture';
import { useDemoHint } from './hooks/useDemoHint';
import { useDemoPlayer } from './hooks/useDemoPlayer';
import { useIsCalm } from './hooks/useIsCalm';
import './DemoScreen.css';

/** Props of {@link DemoScreen}. */
interface DemoScreenProps {
  /** Called to leave the demonstration. Without it, the button of the way out does nothing. */
  onLeave?: () => void;
}

/**
 * Renders the demonstration of a shared session (#414), for a visitor who has nobody to share one
 * with: Pythagore and Hypatie, two invented people, calculate together in four moments that the
 * visitor goes through with « Suivant ». It calls no server and touches neither the calculation nor
 * the history of the visitor, so that it works offline, once the sessions of the day are used up,
 * and leaves everything as it was. With the effects off, or less motion asked by the system, each
 * moment shows its end at once. Must be rendered inside a react-redux `<Provider>`, in place of the
 * calculator.
 */
export function DemoScreen({ onLeave }: DemoScreenProps) {
  const isCalm = useIsCalm();
  const { position, goNext } = useDemoPlayer({ isCalm });
  const explainPress = useDemoHint();
  const sentenceId = useId();

  return (
    <div className="demo">
      {!isCalm && <Effects />}
      <DemoHeader describedBy={sentenceId} />
      <main className="demo__main">
        <DemoPicture position={position} isCalm={isCalm} onPress={explainPress} />
        <div className="demo__foot">
          <DemoGuide
            momentIndex={position.momentIndex}
            sentenceId={sentenceId}
            onLeave={onLeave}
            onNext={goNext}
          />
          <Toast />
        </div>
      </main>
    </div>
  );
}
