import type { Dispatch } from '@reduxjs/toolkit';

import type { CalculatorSliceState } from '../../calculator/calculatorSlice';
import type { KeyId } from '../../calculator/types';
import type { HistoryAuthor } from '../../history/types';
import type {
  CursorPosition,
  GuestRole,
  Participant,
  ParticipantColor,
  SessionClosedReason
} from '../types';
import type { KeyLightBoard } from './keyLightBoard';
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

/** The cursor of another participant, as the page shows it over the calculator. */
export interface PeerCursor {
  /** Identifier of the participant. */
  participantId: string;
  /** Where their pointer is, in fractions of the calculator. */
  position: CursorPosition;
  /** Whether their pointer has not moved for the delay of absence (`is-away`). */
  isAway: boolean;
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
  /**
   * The calculator alone, under Inviter, while this browser prepares a session it will host: the
   * session exists once its link is first given out, which {@link SessionController.create} does.
   */
  | {
      screen: 'hosting';
      /** Identifier of the session to come, the end of its invitation link. */
      sessionId: string;
      /** What the guests will be allowed to do, as the host chose it before the session exists. */
      guestRole: GuestRole;
      /** Whether the session is on its way, created but not entered yet. */
      isCreating: boolean;
    }
  /** The shared calculator, with the state of its connection and its participants. */
  | {
      screen: 'live';
      /** State of the connection. */
      connection: LiveConnection;
      /** When the next attempt starts, in milliseconds since 1970, while the connection is lost. */
      retryAt: number | null;
      /** Identifier of the session, the end of its invitation link. */
      sessionId: string;
      /** Participants, in order of arrival, this browser included. */
      participants: readonly Participant[];
      /** Identifier of the participant that this browser is. */
      you: string;
      /** What the guests may do. */
      guestRole: GuestRole;
      /**
       * Identifier of the participant whose key the session applied last, whom the screen names
       * (« Sarah », or « Vous » for this browser), or `null` before any key and while the
       * connection is lost.
       */
      lastKeyBy: string | null;
      /**
       * When this tab first entered the session, in milliseconds since the epoch, kept across a
       * reload: the panel « Historique de la session » lists the calculations made since.
       */
      joinedAt: number;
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
  /**
   * Initial of that participant, which a ring shows on the key when no cursor of theirs shows on
   * this screen, as on a phone (`Presence` guideline, CollabMobile mockup); `null` when their
   * cursor names them already.
   */
  initial: string | null;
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
  /**
   * Identifier of the session, from the invitation link, not checked yet; ignored when
   * `startsHosting` prepares a new one.
   */
  sessionId?: string;
  /**
   * Whether the client starts by preparing a session that this browser hosts, as « Calculer à
   * plusieurs » asks, rather than looking at the session of `sessionId`; once that session exists,
   * a new start enters it again with the seat the tab keeps. @default false
   */
  startsHosting?: boolean;
  /** Puts the invitation link of a session in the address bar, once this browser created it. */
  goToSession?: (sessionId: string) => void;
  /** Makes a random identifier of 128 bits, for a new session and the secret of its host. */
  createId?: () => string;
  /** The store of the app, whose calculator shows the session. */
  store: SessionStore;
  /** Opens a WebSocket to the session. */
  createSocket: () => SocketLike;
  /** Storage of the tab, which keeps its seat, or `null` when the browser refuses it. */
  storage?: SeatStorage | null;
  /** How long an attempt to reach the session waits before it shows as slow, `dur-slow-network`. */
  slowDelayMs?: number;
  /**
   * How long the cursor of another participant stays still before it shows as away, `is-away` and
   * « Sarah · inactif », the `dur-away` token (design system README, « Collaboration en direct »).
   * @default 0, a cursor that never shows as away
   */
  cursorAwayDelayMs?: number;
  /** Lights and plays the keys of the others, and shakes a refused key. */
  feedback?: PeerKeyFeedback;
  /**
   * The keys that `feedback` lights, which the client gives to the page and puts out when it stops.
   * Without it, no key is ever lit.
   */
  keyLightBoard?: KeyLightBoard;
  /** Puts the address of the solo calculator in place of the invitation link. */
  goToSolo?: () => void;
  /** Opens the history, as « Voir mon historique » asks. */
  openHistory?: () => void;
  /** Events of the network, `online` and `offline`. Without them, none is followed. */
  network?: NetworkEvents | null;
  /** Gives the time, in milliseconds since 1970. @default Date.now */
  now?: () => number;
  /**
   * Tells whether this screen draws the cursors of the others, as a screen with a pointer that
   * hovers does; a phone shows the initial of the participant on their keys instead.
   * @default a function that gives `false`
   */
  canShowCursors?: () => boolean;
}

/** Parameters of {@link SessionController.leave}. */
export interface LeaveParams {
  /** Whether the history opens on the solo calculator, as « Voir mon historique » asks. @default false */
  opensHistory?: boolean;
}

/** What lights a key of the keypad for a while. */
export type KeyLight =
  /** Another participant pressed the key (`Presence` guideline). */
  | {
      type: 'peer';
      /** Color of that participant, which the key takes. */
      color: ParticipantColor;
      /**
       * Their initial, on the corner of the key where no cursor names them, as on a phone; `null`
       * or an empty text shows none.
       */
      initial: string | null;
    }
  /**
   * The session refused the key of this browser, which glows red when it may not shake: the
   * effects are off, or the system asks for less motion.
   */
  | { type: 'refused' };

/** The keys that are lit, by their identifiers; a key that is not there is out. */
export type KeyLights = Readonly<Partial<Record<KeyId, KeyLight>>>;

/** Where the lit keys come from: the client of the session. */
export interface KeyLightSource {
  /** Gives the lit keys; the same object until one changes. */
  getKeyLights: () => KeyLights;
  /** Calls a function at each change of the lit keys; returns the way to stop. */
  subscribeKeyLights: (listener: () => void) => () => void;
}

/**
 * The client of one session, which the page of the session renders and drives. It also gives the
 * keypad the keys that the session lights.
 */
export interface SessionController extends KeyLightSource {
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
  /**
   * « Calculer à plusieurs » on the solo calculator: prepares a new session that this browser will
   * host, with a new link, which does not exist before {@link SessionController.create}.
   */
  host: () => void;
  /**
   * Creates the session being prepared, with this browser as its host, the first time its link is
   * given out, and puts the link in the address bar.
   *
   * @returns `false` for a first name that is empty or too long once cleaned, or when no session
   * is being prepared, which creates nothing.
   */
  create: (name: string) => boolean;
  /**
   * « Votre prénom, vu par les invités » changed once the session runs: tells the session the new
   * first name.
   *
   * @returns `false` for a first name that is empty or too long once cleaned, or outside a session.
   */
  rename: (name: string) => boolean;
  /** « Peuvent calculer » or « Peuvent regarder », the choice of the host. */
  chooseGuestRole: (role: GuestRole) => void;
  /** « Retirer », by the host: the guest leaves the session and cannot come back with this link. */
  remove: (participantId: string) => void;
  /** « Terminer », by the host: ends the session for everyone, and opens the solo calculator. */
  end: () => void;
  /** « Réessayer », « Rouvrir le lien », or the new attempt of the banner, at once. */
  retry: () => void;
  /** Leaves the session for the solo calculator, with its history open or not. */
  leave: (params?: LeaveParams) => void;
  /**
   * Tells the session where the pointer of this browser is over the calculator, at most 10 times a
   * second, or `null` once it left the calculator or the tab is hidden; nothing while offline.
   */
  moveCursor: (position: CursorPosition | null) => void;
  /** Gives the cursors of the other participants; the same array until one changes. */
  getCursors: () => readonly PeerCursor[];
  /** Calls a function at each change of the cursors of the others; returns the way to stop. */
  subscribeCursors: (listener: () => void) => () => void;
  /**
   * Stops everything: the connection, its timers, and the listeners of the keys and of the
   * network. The page keeps what it shows until the next {@link SessionController.start}.
   */
  stop: () => void;
}
