import { useAppSelector } from '../../../app/hooks';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { PANEL_LAYOUT_QUERY } from '../../history/constants';
import { selectExplanation } from '../../history/viewSlice';
import { ExplanationPanel } from './ExplanationPanel';
import { ExplanationSheet } from './ExplanationSheet';

/**
 * Renders the explanation of the order of the operations while it is open (#413), where the history
 * shows: in its panel beside the body on the desktop, in a sheet elsewhere; nothing while it is
 * closed. Must be rendered inside a react-redux `<Provider>`, in the grid of the page.
 */
export function Explanation() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const explanation = useAppSelector(selectExplanation);

  if (explanation === null) {
    return null;
  }

  return showsPanel ? (
    <ExplanationPanel explanation={explanation} />
  ) : (
    <ExplanationSheet explanation={explanation} />
  );
}
