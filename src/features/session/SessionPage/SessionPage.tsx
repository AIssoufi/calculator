// The components of the design system first, so that the style of each screen overrides them.
import './designSystem.css';

import { useState } from 'react';
import { useStore } from 'react-redux';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { AppStore } from '../../../app/types';
import { selectAccountStatus, selectAccountUser, signInOpened } from '../../account/accountSlice';
import { canSignIn } from '../../account/utils/storage';
import type { SessionController } from '../client/types';
import { ConnectingScreen } from './ConnectingScreen';
import { InviteButton } from '../InviteButton';
import { ConnectionPill } from './ConnectionPill';
import { DemoScreen } from './DemoScreen';
import { useCursorRelay } from './hooks/useCursorRelay';
import { useDemoVisit } from './hooks/useDemoVisit';
import { useInviteFocusHandoff } from './hooks/useInviteFocusHandoff';
import { useSessionController } from './hooks/useSessionController';
import { InviteDialog } from './InviteDialog';
import { JoinScreen } from './JoinScreen';
import { LostConnectionBanner } from './LostConnectionBanner';
import { RemoteCursors } from './RemoteCursors';
import { ScreenCorner } from './ScreenCorner';
import { SessionAnnouncer } from './SessionAnnouncer';
import { SessionCalculatorPage } from './SessionCalculatorPage';
import { SessionErrorScreen } from './SessionErrorScreen';
import { SessionFooterTools } from './SessionFooterTools';
import { SessionFrame } from './SessionFrame';
import { SessionHistoryPanel } from './SessionHistoryPanel';
import { SessionSummary } from './SessionSummary';
import { SessionTools } from './SessionTools';
import { createBrowserSessionController, isReadOnlyView, toInvitationLink } from './utils';

/** Props of {@link SessionPage}. */
interface SessionPageProps {
  /**
   * Whether the page prepares a session that this browser hosts, as « Calculer à plusieurs » asks,
   * rather than the session of the invitation link of the address. @default false
   */
  startsHosting?: boolean;
  /**
   * Creates the client of the session from the store of the app. By default, the client of the
   * invitation link of the page, or of a new session, in this browser.
   */
  createController?: (params: CreateControllerParams) => SessionController;
}

/** Parameters of {@link SessionPageProps.createController}. */
interface CreateControllerParams {
  /** The store of the app. */
  store: AppStore;
  /** Whether the client prepares a session that this browser hosts. */
  startsHosting: boolean;
}

/** `useStore` of react-redux, typed with the store of the app. */
const useAppStore = useStore.withTypes<AppStore>();

/** Creates the client of the invitation link of the page, or of a new session, in this browser. */
const createDefaultController = ({ store, startsHosting }: CreateControllerParams) =>
  createBrowserSessionController({ store, location: window.location, startsHosting });

/**
 * Renders the page of a shared session (decision 0016), from the chunk of the sessions. At its
 * invitation link, `/s/<id>`: Connecting while the browser looks at the session, the page
 * « Rejoindre », with « Me connecter d'abord » for a visitor whose browser gives a local storage
 * (#323) and the first name of the account proposed once signed in, Connecting again while it
 * enters, then the calculator of the app,
 * shared, with « En direct », whose session it is, the participants, « Inviter » and « Quitter la
 * session » in its header (those two buttons under the keys of a phone, where « Réglages » leaves
 * the header), the banner of a lost connection, the cursors of the others over the calculator
 * while this one sends its own, who pressed the last key on the screen, and only its results, its
 * errors and the change of the rights of a guest announced; for a guest who may only watch, while
 * the connection holds, « Lecture seule » on the screen and inactive keys (#419); or the page
 * ErrorSession for a session it cannot enter or had to leave; or the solo calculator once the
 * participant left. From « Calculer à plusieurs », the solo calculator
 * with Inviter open, until the link of the new session first goes out. Inviter closes on the solo
 * calculator, and closing it before the session exists gives the session up (écart #279). « Voir
 * une démonstration », in Inviter before the session exists and on the page of unavailable
 * sessions, gives the session up and opens the demonstration (#414), which goes back to the solo
 * calculator. « Calculer à plusieurs » that holds the focus as the session starts to run hands it
 * to « Inviter » (#351). Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionPage({
  startsHosting = false,
  createController = createDefaultController
}: SessionPageProps) {
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const isSignedOut = useAppSelector(selectAccountStatus) === 'signedOut';
  const offersSignIn = isSignedOut && canSignIn();
  const accountName = useAppSelector(selectAccountUser)?.displayName;
  const { view, controller } = useSessionController({
    create: () => createController({ store, startsHosting })
  });
  const [isInviteOpen, setIsInviteOpen] = useState(startsHosting);
  const demo = useDemoVisit();
  const trackStartButton = useInviteFocusHandoff();
  const leave = () => controller.leave();
  const retry = () => controller.retry();

  const openSignIn = () => {
    dispatch(signInOpened());
  };

  useCursorRelay({
    isEnabled: view.screen === 'live',
    onMove: position => controller.moveCursor(position)
  });

  const openInvite = () => {
    setIsInviteOpen(true);
  };

  const closeInvite = () => {
    const isSessionUnborn = view.screen === 'hosting' && !view.isCreating;

    setIsInviteOpen(false);

    if (isSessionUnborn) {
      controller.leave();
    }
  };

  const hostAgain = () => {
    controller.host();
    setIsInviteOpen(true);
  };

  const openDemo = () => {
    setIsInviteOpen(false);
    controller.leave();
    demo.open();
  };

  if (demo.isOpen) {
    return <DemoScreen onLeave={demo.leave} />;
  }

  switch (view.screen) {
    case 'join':
      return (
        <SessionFrame>
          <JoinScreen
            participants={view.participants}
            accountName={accountName}
            canSignIn={offersSignIn}
            onSignIn={openSignIn}
            onJoin={name => controller.join(name)}
          />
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
            onOpenDemo={openDemo}
          />
        </SessionFrame>
      );
    case 'hosting':
      return (
        <SessionCalculatorPage
          tools={<InviteButton ref={trackStartButton} onClick={openInvite} />}
          dialog={
            isInviteOpen && (
              <InviteDialog
                link={toInvitationLink({
                  origin: window.location.origin,
                  sessionId: view.sessionId
                })}
                isHost
                isDraft
                guestRole={view.guestRole}
                onCreate={name => controller.create(name)}
                onChooseGuestRole={role => controller.chooseGuestRole(role)}
                onOpenDemo={openDemo}
                onClose={closeInvite}
              />
            )
          }
        />
      );
    case 'live': {
      const isHost = view.participants.some(
        participant => participant.id === view.you && participant.isHost
      );
      const isOnline = view.connection === 'online';
      const isReadOnly = isReadOnlyView({ isHost, isOnline, guestRole: view.guestRole });

      return (
        <SessionCalculatorPage
          status={
            <>
              <ConnectionPill connection={view.connection} />
              <SessionSummary participants={view.participants} you={view.you} />
            </>
          }
          tools={
            <SessionTools
              participants={view.participants}
              you={view.you}
              onInvite={openInvite}
              onLeave={leave}
            />
          }
          footerTools={<SessionFooterTools onInvite={openInvite} onLeave={leave} />}
          hidesSettingsOnPhone
          dialog={
            isInviteOpen && (
              <InviteDialog
                link={toInvitationLink({
                  origin: window.location.origin,
                  sessionId: view.sessionId
                })}
                isHost={isHost}
                canManage={isOnline}
                participants={view.participants}
                you={view.you}
                guestRole={view.guestRole}
                onRename={name => controller.rename(name)}
                onChooseGuestRole={role => controller.chooseGuestRole(role)}
                onRemove={participant => controller.remove(participant.id)}
                onEnd={() => controller.end()}
                onClose={closeInvite}
              />
            )
          }
          banner={
            <>
              <LostConnectionBanner
                connection={view.connection}
                retryAt={view.retryAt}
                onRetry={retry}
              />
              <SessionAnnouncer isOnline={isOnline} isReadOnly={isReadOnly} />
            </>
          }
          isResultLive={false}
          areKeysInactive={isReadOnly}
          keyLights={controller}
          calculatorOverlay={<RemoteCursors source={controller} participants={view.participants} />}
          screenCorner={
            <ScreenCorner
              isReadOnly={isReadOnly}
              participants={view.participants}
              you={view.you}
              lastKeyBy={view.lastKeyBy}
            />
          }
          historyPanel={
            <SessionHistoryPanel
              joinedAt={view.joinedAt}
              participants={view.participants}
              you={view.you}
              guestRole={view.guestRole}
            />
          }
        />
      );
    }
    case 'solo':
      return (
        <SessionCalculatorPage
          tools={<InviteButton ref={trackStartButton} onClick={hostAgain} />}
        />
      );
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
