import '../../../../styles/loading.css';
import './AccountSkeleton.css';

/**
 * Renders the avatar of the header while the app asks the Worker for the session (Loading mockup):
 * a round skeleton of the size of the avatar, shown only after `dur-skeleton-delay`, so that a
 * quick answer never flashes it. Hidden from assistive technologies: it holds nothing yet.
 */
export function AccountSkeleton() {
  return (
    <span className="account-skeleton" aria-hidden="true">
      <span className="e-skel account-skeleton__avatar" />
    </span>
  );
}
