import type { Dispatch } from '@reduxjs/toolkit';

import { PANEL_LAYOUT_QUERY } from '../../history/constants';
import { openHistorySheet, selectIsPanelOpen, toggleHistoryPanel } from '../../history/viewSlice';
import { parseTokenTime } from '../../effects/utils/tokens';
import { SOLO_PATH } from '../client/constants';
import { createSessionController } from '../client/controller';
import { createKeyLightBoard } from '../client/keyLightBoard';
import { createPeerKeyFeedback } from '../client/peerFeedback';
import type { SessionController, SessionStore } from '../client/types';
import { SESSION_SOCKET_PATH_PREFIX } from '../constants';
import type { GuestRole } from '../types';
import {
  CURSOR_AWAY_TOKEN,
  ELISION_PATTERN,
  HOVER_QUERY,
  SECURE_PROTOCOL,
  SESSION_PAGE_PREFIX,
  SLOW_NETWORK_TOKEN
} from './constants';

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

/** Parameters of {@link toInvitationLink}. */
export interface ToInvitationLinkParams {
  /** Origin of the site, such as `location.origin`. */
  origin: string;
  /** Identifier of the session. */
  sessionId: string;
}

/**
 * Gives the invitation link of a session, `/s/<id>` on the site (decision 0016).
 *
 * @returns The link.
 * @example
 * toInvitationLink({ origin: 'https://calculator.issoufi.fr', sessionId });
 * // 'https://calculator.issoufi.fr/s/<id>'
 */
export const toInvitationLink = ({ origin, sessionId }: ToInvitationLinkParams): string =>
  `${origin}${SESSION_PAGE_PREFIX}${encodeURIComponent(sessionId)}`;

/** Parameters of {@link createBrowserSessionController}. */
export interface CreateBrowserSessionControllerParams {
  /** The store of the app, whose calculator shows the session and whose history opens. */
  store: SessionStore & { getState: () => ReturnType<SessionStore['getState']> & HistoryViewState };
  /** Address of the page: the invitation link, or the solo calculator for a new session. */
  location: Pick<Location, 'pathname' | 'protocol' | 'host'>;
  /**
   * Whether the client prepares a session that this browser hosts, rather than the session of the
   * address. @default false
   */
  startsHosting?: boolean;
}

/**
 * Creates the client of the session of the invitation link in this browser, or of a new session
 * that it hosts: its WebSocket on the host of the page, the storage of the tab, the slow and away
 * delays of the tokens, the light of the keys of the others, the address of the invitation link or of the
 * solo calculator put in place without loading the page, and the `online` and `offline` events of
 * the window.
 *
 * @returns The client, not started.
 */
export const createBrowserSessionController = ({
  store,
  location,
  startsHosting = false
}: CreateBrowserSessionControllerParams): SessionController => {
  const keyLightBoard = createKeyLightBoard();
  let sessionId = getSessionId(location.pathname);

  return createSessionController({
    sessionId,
    startsHosting,
    store,
    createSocket: () => new WebSocket(toSessionSocketUrl({ location, sessionId })),
    storage: getTabStorage(),
    slowDelayMs: parseTokenTime(readDocumentProperty(SLOW_NETWORK_TOKEN)),
    cursorAwayDelayMs: parseTokenTime(readDocumentProperty(CURSOR_AWAY_TOKEN)),
    feedback: createPeerKeyFeedback({ keyLightBoard, readProperty: readDocumentProperty }),
    keyLightBoard,
    goToSolo: () => {
      window.history.replaceState(null, '', SOLO_PATH);
    },
    goToSession: id => {
      sessionId = id;
      window.history.replaceState(null, '', `${SESSION_PAGE_PREFIX}${encodeURIComponent(id)}`);
    },
    openHistory: () => {
      openHistory({ store, isPanelLayout: isPanelLayout() });
    },
    network: window,
    canShowCursors: canHover
  });
};

/**
 * Tells whether the main pointer of the device hovers, as a mouse does and a finger does not: such
 * a screen draws the cursors of the others (`Presence` guideline, « Sur mobile »).
 *
 * @returns `false` where the browser cannot tell.
 */
export const canHover = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(HOVER_QUERY).matches;

/**
 * Puts « de » before a first name, elided before a vowel or an « h », as French writes it.
 *
 * @param name - The first name.
 * @returns « d'Adam », « de Sarah ».
 */
export const toOfName = (name: string): string =>
  ELISION_PATTERN.test(name) ? `d'${name}` : `de ${name}`;

/**
 * Puts « que » before a first name, elided the same way.
 *
 * @param name - The first name.
 * @returns « qu'Adam », « que Sarah ».
 */
export const toThatName = (name: string): string =>
  ELISION_PATTERN.test(name) ? `qu'${name}` : `que ${name}`;

/** Parameters of {@link isReadOnlyView}. */
export interface IsReadOnlyViewParams {
  /** Whether this browser hosts the session: the host always calculates. @default false */
  isHost?: boolean;
  /** Whether the connection holds: without it, the calculator serves alone. @default false */
  isOnline?: boolean;
  /** What the guests may do. @default 'calculate' */
  guestRole?: GuestRole;
}

/**
 * Tells whether this browser may only watch the calculator of the session at this moment: a guest
 * under « Peuvent regarder », while the connection holds.
 *
 * @returns `true` when the keys do nothing here.
 * @example isReadOnlyView({ isHost: false, isOnline: true, guestRole: 'watch' }); // true
 */
export const isReadOnlyView = ({
  isHost = false,
  isOnline = false,
  guestRole = 'calculate'
}: IsReadOnlyViewParams = {}): boolean => {
  const mayOnlyWatch = !isHost && guestRole === 'watch';

  return isOnline && mayOnlyWatch;
};
