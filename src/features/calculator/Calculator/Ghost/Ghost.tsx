import { useAppSelector } from '../../../../app/hooks';
import { selectDisplayValue, selectHasError } from '../../calculatorSlice';
import { formatDisplayNumber } from '../../format';
import { getGhostText } from './utils';
import './Ghost.css';

/**
 * Renders the ghost digit (`Ghost` guideline of the design system): the result, repeated as a
 * giant outline behind the calculator, cut by the bottom and right edges of the page. It is
 * decorative, hidden from screen readers, empty at 0, beyond 5 characters and during an error,
 * whose word is shorter in English than in French, and absent below `bp-compact`, in landscape and in forced colors. Must be rendered inside a react-redux
 * `<Provider>`, in a positioned page.
 */
export function Ghost() {
  const result = formatDisplayNumber(useAppSelector(selectDisplayValue));
  const hasError = useAppSelector(selectHasError);
  const text = getGhostText(result);
  const isEmpty = hasError || text === '';

  if (isEmpty) {
    return null;
  }

  return (
    <div className="ghost" aria-hidden="true">
      <div className="e-ghost">{text}</div>
    </div>
  );
}
