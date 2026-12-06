import { useAppSelector } from '../../../../app/hooks';
import { selectDisplayValue } from '../../calculatorSlice';
import { formatFrenchNumber } from '../../format';
import { getGhostText } from './utils';
import './Ghost.css';

/**
 * Renders the ghost digit (`Ghost` guideline of the design system): the result, repeated as a
 * giant outline behind the calculator, cut by the bottom and right edges of the page. It is
 * decorative, hidden from screen readers, empty at 0 and beyond 5 characters, and absent below
 * `bp-compact`, in landscape and in forced colors. Must be rendered inside a react-redux
 * `<Provider>`, in a positioned page.
 */
export function Ghost() {
  const result = formatFrenchNumber(useAppSelector(selectDisplayValue));
  const text = getGhostText(result);

  if (text === '') {
    return null;
  }

  return (
    <div className="ghost" aria-hidden="true">
      <div className="e-ghost">{text}</div>
    </div>
  );
}
