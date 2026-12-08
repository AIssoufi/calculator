import type { Dispatch } from '@reduxjs/toolkit';

import type { CalculatorSliceState } from '../../calculator/calculatorSlice';
import type { KeyId } from '../../calculator/types';
import type { HistoryAuthor } from '../../history/types';
import type { Participant, ParticipantColor, SessionClosedReason } from '../types';
import type { SeatStorage } from './seat';
import type { SocketLike } from './socket';

/**
 * Who pressed `=` in a shared session: the author that the history keeps, an initial, and the first
 * name that the screen shows while the session lives (écart #269).
 */
export interface FoundAuthor {
  /** The author, as the history keeps them. */
  author: HistoryAuthor;
  /** First name of the participant, which the storage never keeps. */
  name: string;
}

/**
 * State of the connection of a session that runs: `online`, `lost` until the next attempt, whose
 * time the banner counts down, and `reconnecting` during that attempt (ConnectionLost mockup).
 */
export type LiveConnection = 'online' | 'lost' | 'reconnecting';

/** What the page of a session shows. */
export type SessionView =
  /**
   * The page Connecting: while the session is looked at before the page « Rejoindre »
   * (`isPeeking`), then while the browser enters it, slow after `dur-slow-network`.
   */
  | {
      screen: 'connecting';
      /** First name of the host, once known. */
      hostName: string | null;
      /** Whether the attempt takes longer than `dur-slow-network`. */
      isSlow: boolean;
      /** Whether the page only looks at the session, before the page « Rejoindre ». */
      isPeeking: boolean;
    }
  /** The page « Rejoindre », with the participants already there, the host first. */
  | { screen: 'join'; participants: readonly Participant[] }
  /** The shared calculator, with the state of its connection. */
  | {
      screen: 'live';
      /** State of the connection. */
      connection: LiveConnection;
      /** When the next attempt starts, in milliseconds since 1970, while the connection is lost. */
      retryAt: number | null;
    }
  /** The page ErrorSession, for the reason the session gave. */
  | {
      screen: 'closed';
      /** Why the browser is not, or no longer, in the session. */
      reason: SessionClosedReason;
      /** First name of the host, which the page names, when known. */
      hostName: string | null;
      /** When the sessions run again, for the reason `unavailable`, when known. */
      retryAt: number | null;
    }
  /** The solo calculator, after the participant left the page of the session. */
  | { screen: 'solo' };

/** Parameters of {@link PeerKeyFeedback.playPeerKey}. */
export interface PlayPeerKeyParams {
  /** Identifier of the key that another participant pressed. */
  key: KeyId;
  /** Color of that participant. */
  color: ParticipantColor;
  /** State of the calculator before the key. */
  before: CalculatorSliceState;
  /** State after it. */
  after: CalculatorSliceState;
}

/** What the page shows of a key that this browser did not press, or that the session refused. */
export interface PeerKeyFeedback {
  /** Lights a key that another participant pressed in their color, and plays its effects so. */
  playPeerKey: (params: PlayPeerKeyParams) => void;
  /** Shakes a key of this browser that the session refused, which returns to rest. */
  shakeKey: (key: KeyId) => void;
}

/** The part of the store of the app that a session uses. */
export interface SessionStore {
  /** Dispatches an action, `addListener` of Redux Toolkit included. */
  dispatch: Dispatch;
  /** Gives the state of the store, whose calculator the session follows. */
  getState: () => { calculator: CalculatorSliceState };
}

/** The events of the network that the page follows, `online` and `offline` of the window. */
export type NetworkEvents = Pick<Window, 'addEventListener' | 'removeEventListener'>;

/** Parameters of `createSessionController`. */
export interface CreateSessionControllerParams {
  /** Identifier of the session, from the invitation link, not checked yet. */
  sessionId: string;
  /** The store of the app, whose calculator shows the session. */
  store: SessionStore;
  /** Opens a WebSocket to the session. */
  createSocket: () => SocketLike;
  /** Storage of the tab, which keeps its seat, or `null` when the browser refuses it. */
  storage?: SeatStorage | null;
  /** How long an attempt to reach the session waits before it shows as slow, `dur-slow-network`. */
  slowDelayMs?: number;
  /** Lights and plays the keys of the others, and shakes a refused key. */
  feedback?: PeerKeyFeedback;
  /** Puts the address of the solo calculator in place of the invitation link. */
  goToSolo?: () => void;
  /** Opens the history, as « Voir mon historique » asks. */
  openHistory?: () => void;
  /** Events of the network, `online` and `offline`. Without them, none is followed. */
  network?: NetworkEvents | null;
  /** Gives the time, in milliseconds since 1970. @default Date.now */
  now?: () => number;
}

/** Parameters of {@link SessionController.leave}. */
export interface LeaveParams {
  /** Whether the history opens on the solo calculator, as « Voir mon historique » asks. @default false */
  opensHistory?: boolean;
}

/** The client of one session, which the page of the session renders and drives. */
export interface SessionController {
  /** Gives what the page shows; the same object until it changes. */
  getSnapshot: () => SessionView;
  /** Calls a function at each change of what the page shows; returns the way to stop. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Looks at the session, or enters it again with the seat this tab keeps; after a
   * {@link SessionController.stop}, starts over.
   */
  start: () => void;
  /**
   * Enters the session with a first name, from the page « Rejoindre ».
   *
   * @returns `false` for a first name that is empty or too long once cleaned, which enters nothing.
   */
  join: (name: string) => boolean;
  /** « Annuler » of the page Connecting: gives the seat up and goes back to « Rejoindre ». */
  cancel: () => void;
  /** « Réessayer », « Rouvrir le lien », or the new attempt of the banner, at once. */
  retry: () => void;
  /** Leaves the session for the solo calculator, with its history open or not. */
  leave: (params?: LeaveParams) => void;
  /**
   * Stops everything: the connection, its timers, and the listeners of the keys and of the
   * network. The page keeps what it shows until the next {@link SessionController.start}.
   */
  stop: () => void;
}
