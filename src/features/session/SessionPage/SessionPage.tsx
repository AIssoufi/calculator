// The components of the design system first, so that the style of each screen overrides them.
import './designSystem.css';

import { useStore } from 'react-redux';

import { CalculatorPage } from '../../../app/App/CalculatorPage';
import type { AppStore } from '../../../app/types';
import type { SessionController } from '../client/types';
import { ConnectingScreen } from './ConnectingScreen';
import { ConnectionPill } from './ConnectionPill';
import { useSessionController } from './hooks/useSessionController';
import { JoinScreen } from './JoinScreen';
import { LostConnectionBanner } from './LostConnectionBanner';
import { SessionAnnouncer } from './SessionAnnouncer';
import { SessionErrorScreen } from './SessionErrorScreen';
import { SessionFrame } from './SessionFrame';
import { createBrowserSessionController } from './utils';

/** Props of {@link SessionPage}. */
interface SessionPageProps {
  /**
   * Creates the client of the session from the store of the app. By default, the client of the
   * invitation link of the page, in this browser.
   */
  createController?: (store: AppStore) => SessionController;
}

/** `useStore` of react-redux, typed with the store of the app. */
const useAppStore = useStore.withTypes<AppStore>();

/** Creates the client of the invitation link of the page, in this browser. */
const createDefaultController = (store: AppStore): SessionController =>
  createBrowserSessionController({ store, location: window.location });

/**
 * Renders the page of a shared session at its invitation link, `/s/<id>` (decision 0016), from
 * the chunk of the sessions: Connecting while the browser looks at the session, the page
 * « Rejoindre », Connecting again while it enters, then the calculator of the app, shared, with
 * the pill and the banner of a lost connection, which announces only its results and errors (R16);
 * or the page ErrorSession for a session it cannot enter or had to leave; or the solo calculator
 * once the participant left. Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionPage({ createController = createDefaultController }: SessionPageProps) {
  const store = useAppStore();
  const { view, controller } = useSessionController({ create: () => createController(store) });
  const leave = () => controller.leave();
  const retry = () => controller.retry();

  switch (view.screen) {
    case 'join':
      return (
        <SessionFrame>
          <JoinScreen participants={view.participants} onJoin={name => controller.join(name)} />
        </SessionFrame>
      );
    case 'closed':
      return (
        <SessionFrame>
          <SessionErrorScreen
            reason={view.reason}
            hostName={view.hostName}
            retryAt={view.retryAt}
            onSolo={leave}
            onOpenHistory={() => controller.leave({ opensHistory: true })}
            onRetry={retry}
          />
        </SessionFrame>
      );
    case 'live':
      return (
        <CalculatorPage
          status={<ConnectionPill connection={view.connection} />}
          banner={
            <>
              <LostConnectionBanner
                connection={view.connection}
                retryAt={view.retryAt}
                onRetry={retry}
              />
              <SessionAnnouncer />
            </>
          }
          isResultLive={false}
        />
      );
    case 'solo':
      return <CalculatorPage />;
    case 'connecting':
    default:
      return (
        <SessionFrame>
          <ConnectingScreen
            hostName={view.hostName}
            isSlow={view.isSlow}
            onSolo={leave}
            onCancel={() => controller.cancel()}
          />
        </SessionFrame>
      );
  }
}
