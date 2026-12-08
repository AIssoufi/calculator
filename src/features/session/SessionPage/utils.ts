import type { Dispatch } from '@reduxjs/toolkit';

import { PANEL_LAYOUT_QUERY } from '../../history/constants';
import { openHistorySheet, selectIsPanelOpen, toggleHistoryPanel } from '../../history/viewSlice';
import { parseTokenTime } from '../../effects/utils/tokens';
import { SOLO_PATH } from '../client/constants';
import { createSessionController } from '../client/controller';
import { createPeerKeyFeedback } from '../client/peerFeedback';
import type { SessionController, SessionStore } from '../client/types';
import { SESSION_SOCKET_PATH_PREFIX } from '../constants';
import { SECURE_PROTOCOL, SESSION_PAGE_PREFIX, SLOW_NETWORK_TOKEN } from './constants';

/**
 * Reads a CSS variable of the root of the document, as `tokens.css` of the design system defines
 * it.
 *
 * @param name - Name of the variable, with its leading `--`.
 * @returns Its value, or `''` when the page does not define it.
 */
export const readDocumentProperty = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name);

/**
 * Gives the identifier of a session from the address of its invitation link, `/s/<id>`, decoded
 * but not checked: the session refuses an identifier it does not know.
 *
 * @param pathname - The path of the address of the page.
 * @returns The identifier, or an empty text for another path or one that cannot be decoded.
 * @example getSessionId('/s/q7Hk2Lm9Xa4TbN8vRc3PwE'); // 'q7Hk2Lm9Xa4TbN8vRc3PwE'
 */
export const getSessionId = (pathname: string): string => {
  if (!pathname.startsWith(SESSION_PAGE_PREFIX)) {
    return '';
  }

  try {
    return decodeURIComponent(pathname.slice(SESSION_PAGE_PREFIX.length));
  } catch {
    return '';
  }
};

/** Parameters of {@link toSessionSocketUrl}. */
export interface ToSessionSocketUrlParams {
  /** Address of the page: its protocol and its host. */
  location: Pick<Location, 'protocol' | 'host'>;
  /** Identifier of the session. */
  sessionId: string;
}

/**
 * Gives the address of the WebSocket of a session, on the host of the page: `wss:` on a page in
 * HTTPS, `ws:` on the development server in HTTP.
 *
 * @returns The address.
 * @example
 * toSessionSocketUrl({ location: { protocol: 'https:', host: 'calculator.issoufi.fr' }, sessionId });
 * // 'wss://calculator.issoufi.fr/session/<id>'
 */
export const toSessionSocketUrl = ({ location, sessionId }: ToSessionSocketUrlParams): string => {
  const protocol = location.protocol === SECURE_PROTOCOL ? 'wss:' : 'ws:';

  return `${protocol}//${location.host}${SESSION_SOCKET_PATH_PREFIX}${encodeURIComponent(sessionId)}`;
};

/**
 * Gives the storage of the tab, which keeps the seat of the tab in a session.
 *
 * @returns `sessionStorage`, or `null` when the browser refuses it, as some do in a private window
 * or with cookies blocked.
 */
export const getTabStorage = (): Storage | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

/** Parameters of {@link openHistory}. */
export interface OpenHistoryParams {
  /** The store of the app, whose view of the history opens. */
  store: { dispatch: Dispatch; getState: () => HistoryViewState };
  /** Whether the layout of the window shows the history as a panel, `PANEL_LAYOUT_QUERY`. */
  isPanelLayout: boolean;
}

/** The part of the state of the store that tells whether the panel of the history is open. */
type HistoryViewState = Parameters<typeof selectIsPanelOpen>[0];

/**
 * Opens the history, as « Voir mon historique » asks once the participant left the session: the
 * panel of a wide window, left open if it is, or the sheet of a narrow one.
 */
export const openHistory = ({ store, isPanelLayout }: OpenHistoryParams): void => {
  if (!isPanelLayout) {
    store.dispatch(openHistorySheet());

    return;
  }

  if (!selectIsPanelOpen(store.getState())) {
    store.dispatch(toggleHistoryPanel());
  }
};

/**
 * Tells whether the window shows the history as a panel beside the calculator.
 *
 * @returns `false` where the browser cannot tell.
 */
export const isPanelLayout = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(PANEL_LAYOUT_QUERY).matches;

/** Parameters of {@link createBrowserSessionController}. */
export interface CreateBrowserSessionControllerParams {
  /** The store of the app, whose calculator shows the session and whose history opens. */
  store: SessionStore & { getState: () => ReturnType<SessionStore['getState']> & HistoryViewState };
  /** Address of the page: the invitation link. */
  location: Pick<Location, 'pathname' | 'protocol' | 'host'>;
}

/**
 * Creates the client of the session of the invitation link in this browser: its WebSocket on the
 * host of the page, the storage of the tab, the slow delay of the tokens, the light of the keys of
 * the others, the address of the solo calculator put back without loading the page, and the
 * `online` and `offline` events of the window.
 *
 * @returns The client, not started.
 */
export const createBrowserSessionController = ({
  store,
  location
}: CreateBrowserSessionControllerParams): SessionController => {
  const sessionId = getSessionId(location.pathname);

  return createSessionController({
    sessionId,
    store,
    createSocket: () => new WebSocket(toSessionSocketUrl({ location, sessionId })),
    storage: getTabStorage(),
    slowDelayMs: parseTokenTime(readDocumentProperty(SLOW_NETWORK_TOKEN)),
    feedback: createPeerKeyFeedback({ readProperty: readDocumentProperty }),
    goToSolo: () => {
      window.history.replaceState(null, '', SOLO_PATH);
    },
    openHistory: () => {
      openHistory({ store, isPanelLayout: isPanelLayout() });
    },
    network: window
  });
};
