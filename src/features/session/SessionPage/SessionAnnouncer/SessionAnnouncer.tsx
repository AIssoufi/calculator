import { useAppSelector } from '../../../../app/hooks';
import { selectAnnouncement } from './utils';

/**
 * Renders the live region of a shared session, hidden from sight: it says each result and each
 * error of the calculator, whoever typed it, and not the numbers typed, which the screen of a
 * session keeps out of its own live region (R16). An empty text between two results lets the same
 * result be said again. Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionAnnouncer() {
  const announcement = useAppSelector(selectAnnouncement);

  return (
    <p className="visually-hidden" role="status">
      {announcement}
    </p>
  );
}
