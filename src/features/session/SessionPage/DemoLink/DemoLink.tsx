import { DEMO_LINK_LABEL } from './constants';
import './DemoLink.css';

/** Props of {@link DemoLink}. */
interface DemoLinkProps {
  /** Called when the visitor asks for the demonstration. Without it, a press does nothing. */
  onOpen?: () => void;
}

/**
 * Renders « Voir une démonstration », the way to the demonstration of a shared session for a
 * visitor alone: in Inviter, and on the page of sessions that are unavailable. It looks like a link
 * and is a button, since the demonstration has no address. It takes the size of the text around it.
 */
export function DemoLink({ onOpen }: DemoLinkProps) {
  return (
    <button type="button" className="demo-link" onClick={() => onOpen?.()}>
      {DEMO_LINK_LABEL}
    </button>
  );
}
