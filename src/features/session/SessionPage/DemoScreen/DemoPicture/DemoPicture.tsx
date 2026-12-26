import { useRef } from 'react';

import { useMediaQuery } from '../../../../../hooks/useMediaQuery';
import {
  selectArmedOperator,
  selectCanClearEntry,
  selectDisplayValue,
  selectExpression
} from '../../../../calculator/calculatorSlice';
import { KeyGrid } from '../../../../calculator/Calculator/KeyPad/KeyGrid';
import { ScreenReadout } from '../../../../calculator/Calculator/Screen/ScreenReadout';
import { PANEL_LAYOUT_QUERY } from '../../../../history/constants';
import { HOVER_QUERY } from '../../constants';
import { KeyAuthor } from '../../KeyAuthor';
import { KeyLightsProvider } from '../../KeyLightsProvider';
import { RemoteCursors } from '../../RemoteCursors';
import { DEMO_PEOPLE, FIRST_POSITION } from '../constants';
import type { DemoPosition } from '../types';
import {
  getDemoLights,
  getDemoState,
  getHistoryEntries,
  getLastAuthor,
  getPressedKeys,
  isLastMoment
} from '../utils';
import { DemoHistory } from './DemoHistory';
import { useDemoCursors } from './hooks/useDemoCursors';
import { useDemoEffects } from './hooks/useDemoEffects';
import '../../../../calculator/Calculator/Calculator.css';
import './DemoPicture.css';

/** Props of {@link DemoPicture}. */
interface DemoPictureProps {
  /** Where the demonstration is. The start of the first moment by default. */
  position?: DemoPosition;
  /** Whether nothing may move: no travel of the cursors and no effect. @default false */
  isCalm?: boolean;
  /** Called on a press on the picture, which acts on nothing. Without it, nothing happens. */
  onPress?: () => void;
}

/**
 * Renders the picture of the demonstration: the calculator that two invented people share, its
 * screen with who pressed the last key, their cursors, and the history of the session, drawn by the
 * components of a real session from local data. A wide window shows the history beside the
 * calculator; another shows it in place of the keys, at the last moment, which is about it.
 *
 * It is a picture: hidden from screen readers, which hear the sentence of the guide, inert for the
 * keyboard, and a press on it computes nothing. It reads no store.
 */
export function DemoPicture({
  position = FIRST_POSITION,
  isCalm = false,
  onPress
}: DemoPictureProps) {
  const calcRef = useRef<HTMLDivElement>(null);
  const hasPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const showsCursors = useMediaQuery(HOVER_QUERY);
  const cursorSource = useDemoCursors({ calcRef, position });
  const { momentIndex } = position;
  const calculatorState = { calculator: getDemoState(position) };
  const isAboutHistory = isLastMoment(momentIndex);
  const isHistoryInPlaceOfKeys = isAboutHistory && !hasPanel;
  const history = (
    <DemoHistory
      entries={getHistoryEntries(position)}
      isPanel={hasPanel}
      isHighlighted={isAboutHistory}
    />
  );

  useDemoEffects({
    calcRef,
    momentIndex,
    pressedCount: getPressedKeys(position).length,
    isCalm
  });

  return (
    <div
      className={`demo-picture${isCalm ? ' is-calm' : ''}`}
      aria-hidden="true"
      onClick={() => onPress?.()}
    >
      <div className="demo-picture__content" inert>
        <div ref={calcRef} className="e-calc demo-calc">
          <ScreenReadout
            displayValue={selectDisplayValue(calculatorState)}
            expression={selectExpression(calculatorState)}
            corner={
              <KeyAuthor participants={DEMO_PEOPLE} participantId={getLastAuthor(position)?.id} />
            }
          />
          {isHistoryInPlaceOfKeys ? (
            history
          ) : (
            <KeyLightsProvider lights={getDemoLights({ position, showsInitial: !showsCursors })}>
              <KeyGrid
                canClearEntry={selectCanClearEntry(calculatorState)}
                armedOperator={selectArmedOperator(calculatorState)}
              />
            </KeyLightsProvider>
          )}
          <RemoteCursors source={cursorSource} participants={DEMO_PEOPLE} />
        </div>
        {hasPanel && history}
      </div>
    </div>
  );
}
