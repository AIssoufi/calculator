import { applySessionState, type CalculatorSliceState } from '../../calculator/calculatorSlice';
import type { KeyId } from '../../calculator/types';
import { addHistoryEntry, setSessionRecording } from '../../history/historySlice';
import { showToast } from '../../toast/toastSlice';
import { DEFAULT_GUEST_ROLE, MAX_PARTICIPANTS } from '../constants';
import { HOST_COLOR } from '../participantColors';
import { isRandomId, normalizeName } from '../protocol';
import type {
  ClosedMessage,
  GuestRole,
  JoinIntent,
  Participant,
  ParticipantsMessage,
  PeerCursorMessage,
  PreviewMessage,
  RefusedMessage,
  ResultMessage,
  ServerMessage,
  StateMessage,
  WelcomeMessage
} from '../types';
import {
  CURSOR_SEND_INTERVAL_MS,
  RECONNECT_TIMEOUT_MS,
  RECONNECTED_TOAST,
  REFUSED_KEY_TOAST,
  RETRY_DELAY_MS
} from './constants';
import { findAuthor } from './authors';
import { createCursorBoard } from './cursorBoard';
import { createCursorSender } from './cursorSender';
import { createKeyLightBoard } from './keyLightBoard';
import { listenToLocalKeys } from './keyRelay';
import { isSameState, predictState } from './prediction';
import { findHostName, getInitial } from '../utils';
import { createRandomId, forgetSeat, readSeat, type StoredSeat, writeSeat } from './seat';
import { openSessionSocket, type SessionSocket } from './socket';
import type {
  CreateSessionControllerParams,
  LeaveParams,
  LiveConnection,
  SessionController,
  SessionView
} from './types';
import { findConnectedIds, findDeparted, getDepartureToast, getRemovalToast } from './utils';

/** What the connection of the page does: look at the session, enter it, or run in it. */
type SocketPhase = 'peek' | 'hello' | 'live';

/** Does nothing, for the options left out. */
const ignore = () => {};

/** Parameters of `showLive`, inside {@link createSessionController}. */
interface ShowLiveParams {
  /** State of the connection. */
  connection: LiveConnection;
  /** When the next attempt starts, while the connection is lost. @default null */
  retryAt?: number | null;
}

/** Tells whether the session gave a reason after which this browser keeps no seat. */
const endsTheSeat = ({ reason }: ClosedMessage): boolean => reason !== 'unavailable';

/**
 * Creates the client of one shared session (decision 0016), which the page of the session renders:
 * it looks at the session for the page « Rejoindre », enters it with a first name or with the seat
 * the tab keeps, then shows its state on the calculator of the app. A key pressed here shows at
 * once and goes to the session; the keys of the others light up and play in their color, and a
 * refused key shakes. When the connection drops, the calculator stays usable on its own, the banner
 * counts down to a new attempt every 5 s, and the session's state comes back with nothing replayed.
 * Each result of the session goes to the history with the initial of who pressed `=`; while the
 * connection is lost, the calculations made here go there with the initial of this browser.
 *
 * A browser may also host a session: it prepares one with a new link, creates it with its first
 * name the first time the link is given out, then chooses what the guests may do, removes one,
 * or ends the session. A participant who leaves shows a toast to the others.
 *
 * @returns The client, which does nothing before {@link SessionController.start}, and can start again
 * after {@link SessionController.stop}.
 */
export const createSessionController = ({
  sessionId: initialSessionId = '',
  startsHosting = false,
  store,
  createSocket,
  storage = null,
  slowDelayMs = 0,
  cursorAwayDelayMs = 0,
  feedback,
  keyLightBoard = createKeyLightBoard(),
  goToSolo = ignore,
  goToSession = ignore,
  openHistory = ignore,
  network = null,
  createId = createRandomId,
  now = Date.now,
  canShowCursors = () => false
}: CreateSessionControllerParams): SessionController => {
  const listeners = new Set<() => void>();
  let sessionId = initialSessionId;
  // A session about to be prepared shows the solo calculator, which hosting keeps, rather than
  // Connecting for the instant before `start`.
  let view: SessionView = startsHosting
    ? { screen: 'solo' }
    : { screen: 'connecting', hostName: null, isSlow: false, isPeeking: true };
  let seat: StoredSeat = { secret: '', name: null, hostName: null };
  let socket: SessionSocket | null = null;
  let phase: SocketPhase | null = null;
  let participants: readonly Participant[] = [];
  let you: string | null = null;
  let guestRole: GuestRole = DEFAULT_GUEST_ROLE;
  let chosenGuestRole: GuestRole | null = null;
  let helloIntent: JoinIntent = 'join';
  let removedIds = new Set<string>();
  let confirmed: CalculatorSliceState | null = null;
  let pendingKeys: KeyId[] = [];
  let hasBeenLive = false;
  let slowTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let stopLocalKeys: (() => void) | null = null;
  let lastKeyBy: string | null = null;
  const cursorBoard = createCursorBoard({ awayDelayMs: cursorAwayDelayMs });
  const cursorSender = createCursorSender({
    send: position => socket?.send({ type: 'cursor', position }),
    intervalMs: CURSOR_SEND_INTERVAL_MS,
    now
  });

  const setView = (next: SessionView) => {
    view = next;

    for (const listener of listeners) {
      listener();
    }
  };

  /** Shows the shared calculator, with the state of its connection and its participants. */
  const showLive = ({ connection, retryAt = null }: ShowLiveParams) => {
    setView({
      screen: 'live',
      connection,
      retryAt,
      sessionId,
      participants,
      you: you ?? '',
      guestRole,
      lastKeyBy,
      joinedAt: seat.joinedAt ?? now()
    });
  };

  /** Shows the participants and the role of the guests in the shared calculator. */
  const refreshLive = () => {
    if (view.screen === 'live') {
      showLive({ connection: view.connection, retryAt: view.retryAt });
    }
  };

  /** Tells whether this browser is in the session as its host, and online. */
  const isOnlineHost = () => {
    const isOnline = phase === 'live' && view.screen === 'live' && view.connection === 'online';
    const isHost = participants.some(participant => participant.id === you && participant.isHost);

    return isOnline && isHost;
  };

  const clearSlowTimer = () => {
    if (slowTimer !== null) {
      clearTimeout(slowTimer);
      slowTimer = null;
    }
  };

  const clearRetryTimer = () => {
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const scheduleRetry = ({ delayMs, run }: { delayMs: number; run: () => void }) => {
    clearRetryTimer();
    retryTimer = setTimeout(() => {
      retryTimer = null;
      run();
    }, delayMs);
  };

  /** Shows Connecting, slow once `dur-slow-network` went by since the first attempt. */
  const showConnecting = (isPeeking: boolean) => {
    const isAlreadySlow = view.screen === 'connecting' && view.isSlow;

    setView({ screen: 'connecting', hostName: seat.hostName, isSlow: isAlreadySlow, isPeeking });

    if (isAlreadySlow || slowTimer !== null) {
      return;
    }

    slowTimer = setTimeout(() => {
      slowTimer = null;

      if (view.screen === 'connecting') {
        setView({ ...view, isSlow: true });
      }
    }, slowDelayMs);
  };

  const saveSeat = () => {
    writeSeat({ storage, sessionId, seat });
  };

  const closeSocket = () => {
    socket?.close();
    socket = null;
    phase = null;
  };

  /** Puts the state of the session on the calculator, with the keys still on their way. */
  const showState = () => {
    if (confirmed === null) {
      return;
    }

    const shown = predictState({ confirmed, pendingKeys });

    if (!isSameState({ first: shown, second: store.getState().calculator })) {
      store.dispatch(applySessionState(shown));
    }
  };

  /** Tells the history how to record the calculations, as the session is online or not. */
  const recordCalculations = (isOnline: boolean) => {
    const found = findAuthor({ participants, participantId: you, you });

    store.dispatch(setSessionRecording(found === null ? null : { author: found.author, isOnline }));
  };

  /**
   * Forgets the cursors of the others and the one of this browser, and who pressed the last key,
   * which no connection follows any more.
   */
  const forgetLiveMoves = () => {
    cursorBoard.clear();
    cursorSender.reset();
    lastKeyBy = null;
  };

  const stopLive = () => {
    stopLocalKeys?.();
    stopLocalKeys = null;
    pendingKeys = [];
    forgetLiveMoves();
    keyLightBoard.clear();
    store.dispatch(setSessionRecording(null));
  };

  const showClosed = ({ reason, hostName, retryAt }: ClosedMessage) => {
    clearSlowTimer();
    clearRetryTimer();
    setView({
      screen: 'closed',
      reason,
      hostName: hostName ?? seat.hostName,
      retryAt: retryAt ?? null
    });
  };

  const handlePreview = (message: PreviewMessage) => {
    if (phase !== 'peek') {
      return;
    }

    participants = message.participants;
    seat = { ...seat, hostName: findHostName(participants) };
    clearSlowTimer();
    clearRetryTimer();

    if (participants.length >= MAX_PARTICIPANTS) {
      closeSocket();
      showClosed({ type: 'closed', reason: 'full' });

      return;
    }

    setView({ screen: 'join', participants });
  };

  const sendLocalKey = (key: KeyId) => {
    const isOnline = phase === 'live' && view.screen === 'live' && view.connection === 'online';

    if (!isOnline || !socket) {
      return;
    }

    pendingKeys.push(key);
    socket.send({ type: 'key', key });
  };

  const handleWelcome = (message: WelcomeMessage) => {
    const isComeback = hasBeenLive;

    clearSlowTimer();
    clearRetryTimer();
    phase = 'live';
    hasBeenLive = true;
    you = message.you;
    participants = message.participants;
    guestRole = message.guestRole;
    confirmed = message.calculator;
    pendingKeys = [];
    forgetLiveMoves();
    seat = {
      ...seat,
      hostName: findHostName(participants) ?? seat.hostName,
      joinedAt: seat.joinedAt ?? now()
    };
    saveSeat();
    showState();
    stopLocalKeys ??= listenToLocalKeys({ dispatch: store.dispatch, onKey: sendLocalKey });
    recordCalculations(true);
    socket?.startHeartbeat();
    showLive({ connection: 'online' });
    sendChangesMadeOffline();

    if (isComeback) {
      store.dispatch(showToast({ message: RECONNECTED_TOAST }));
    }
  };

  /**
   * Tells the session what changed here before it could hear it: the role of the guests chosen
   * before the session existed, and a first name changed while the connection was lost.
   */
  function sendChangesMadeOffline() {
    const role = chosenGuestRole;
    const name = seat.name;
    const nameInSession = participants.find(participant => participant.id === you)?.name;
    const isRoleChosenOffline = role !== null && role !== guestRole;
    const isRenamedOffline = name !== null && nameInSession !== undefined && nameInSession !== name;

    chosenGuestRole = null;

    if (isRoleChosenOffline && isOnlineHost()) {
      sendGuestRole(role);
    }

    if (isRenamedOffline) {
      sendName(name);
    }
  }

  /** Chooses the role of the guests in the session, before the session confirms it. */
  function sendGuestRole(role: GuestRole) {
    guestRole = role;
    socket?.send({ type: 'guestRole', role });
    refreshLive();
  }

  /** Gives the session a new first name, before the session confirms it. */
  function sendName(name: string) {
    participants = participants.map(participant =>
      participant.id === you ? { ...participant, name } : participant
    );
    socket?.send({ type: 'rename', name });
    refreshLive();
  }

  /** Keeps the new participants, and tells who left the session meanwhile. */
  const handleParticipants = (message: ParticipantsMessage) => {
    const departed = findDeparted({
      before: participants,
      after: message.participants,
      ignoredIds: removedIds
    });

    participants = message.participants;
    guestRole = message.guestRole;
    cursorBoard.keepOnly(findConnectedIds(participants));
    refreshLive();

    for (const participant of departed) {
      store.dispatch(showToast({ message: getDepartureToast(participant.name) }));
    }
  };

  const handleState = (message: StateMessage) => {
    if (phase !== 'live' || confirmed === null) {
      return;
    }

    const before = confirmed;
    const isOwnKey = message.by === you;

    confirmed = message.calculator;

    if (isOwnKey) {
      pendingKeys.shift();
    }

    showState();

    if (lastKeyBy !== message.by) {
      lastKeyBy = message.by;
      refreshLive();
    }

    if (!isOwnKey) {
      const presser = participants.find(participant => participant.id === message.by);

      feedback?.playPeerKey({
        key: message.key,
        color: presser?.color ?? HOST_COLOR,
        before,
        after: message.calculator,
        initial: findRingInitial(presser)
      });
    }
  };

  /**
   * Gives the initial that the ring on the key of another participant shows: none when their
   * cursor, which this screen draws, names them already, or when nobody knows them.
   */
  const findRingInitial = (presser: Participant | undefined): string | null => {
    if (!presser) {
      return null;
    }

    const isNamedByCursor = canShowCursors() && cursorBoard.has(presser.id);

    return isNamedByCursor ? null : getInitial(presser.name);
  };

  /** Moves the cursor of another participant who is in the session. */
  const handleCursor = ({ participantId, position }: PeerCursorMessage) => {
    const isOtherParticipant = participantId !== you;
    const isConnected = findConnectedIds(participants).has(participantId);

    if (phase === 'live' && isOtherParticipant && isConnected) {
      cursorBoard.move({ participantId, position });
    }
  };

  const handleRefused = (message: RefusedMessage) => {
    if (phase !== 'live') {
      return;
    }

    pendingKeys.shift();
    showState();
    feedback?.shakeKey(message.key);
    store.dispatch(showToast({ message: REFUSED_KEY_TOAST, tone: 'error' }));
  };

  /**
   * Keeps a result of the session in the history, with the initial of who pressed `=`, and their
   * first name for the screen only.
   */
  const handleResult = ({ calculation, by }: ResultMessage) => {
    if (phase !== 'live') {
      return;
    }

    const found = findAuthor({ participants, participantId: by, you });
    const entry =
      found === null
        ? calculation
        : { ...calculation, author: found.author, authorName: found.name };

    store.dispatch(addHistoryEntry(entry));
  };

  const handleClosed = (message: ClosedMessage) => {
    closeSocket();
    stopLive();

    if (endsTheSeat(message)) {
      forgetSeat({ storage, sessionId });
    }

    showClosed(message);
  };

  const handleMessage = (message: ServerMessage) => {
    switch (message.type) {
      case 'preview':
        handlePreview(message);
        break;
      case 'welcome':
        handleWelcome(message);
        break;
      case 'state':
        handleState(message);
        break;
      case 'result':
        handleResult(message);
        break;
      case 'refused':
        handleRefused(message);
        break;
      case 'participants':
        handleParticipants(message);
        break;
      case 'cursor':
        handleCursor(message);
        break;
      case 'closed':
        handleClosed(message);
        break;
    }
  };

  /** Shows the connection lost, and plans the next attempt in 5 s, as the banner counts it. */
  const showLost = () => {
    closeSocket();
    pendingKeys = [];
    forgetLiveMoves();
    recordCalculations(false);
    showLive({ connection: 'lost', retryAt: now() + RETRY_DELAY_MS });
    scheduleRetry({ delayMs: RETRY_DELAY_MS, run: reconnect });
  };

  /** Opens a new connection, which says peek or hello once it opens. */
  const connect = ({ nextPhase, onOpen }: { nextPhase: SocketPhase; onOpen: () => void }) => {
    closeSocket();
    phase = nextPhase;
    socket = openSessionSocket({ create: createSocket, onOpen, onMessage: handleMessage, onDrop });
  };

  const sayHello = (intent: JoinIntent) => {
    socket?.send({
      type: 'hello',
      intent,
      secret: seat.secret,
      name: seat.name ?? ''
    });
  };

  const peek = () => {
    showConnecting(true);
    connect({ nextPhase: 'peek', onOpen: () => socket?.send({ type: 'peek' }) });
  };

  const enter = (intent: JoinIntent) => {
    showConnecting(false);

    if (phase === 'peek' && socket?.isOpen()) {
      phase = 'hello';
      sayHello(intent);

      return;
    }

    connect({ nextPhase: 'hello', onOpen: () => sayHello(intent) });
  };

  function reconnect() {
    clearRetryTimer();
    showLive({ connection: 'reconnecting' });
    connect({ nextPhase: 'hello', onOpen: () => sayHello('resume') });
    scheduleRetry({ delayMs: RECONNECT_TIMEOUT_MS, run: showLost });
  }

  /** Opens a connection that creates the session prepared here, or enters it once it exists. */
  function connectAsHost() {
    connect({ nextPhase: 'hello', onOpen: () => sayHello('create') });
  }

  function onDrop() {
    socket = null;

    if (view.screen === 'live') {
      showLost();

      return;
    }

    if (view.screen === 'hosting' && view.isCreating) {
      phase = null;
      scheduleRetry({ delayMs: RETRY_DELAY_MS, run: connectAsHost });

      return;
    }

    if (view.screen !== 'connecting') {
      phase = null;

      return;
    }

    const retry = view.isPeeking ? peek : () => enter(helloIntent);

    phase = null;
    scheduleRetry({ delayMs: RETRY_DELAY_MS, run: retry });
  }

  const handleOffline = () => {
    const isOnline = view.screen === 'live' && view.connection === 'online';

    if (isOnline) {
      showLost();
    }
  };

  const handleOnline = () => {
    const isLost = view.screen === 'live' && view.connection === 'lost';

    if (isLost) {
      reconnect();
    }
  };

  const stopNetworkEvents = () => {
    network?.removeEventListener('offline', handleOffline);
    network?.removeEventListener('online', handleOnline);
  };

  const sayLeave = () => {
    const hasSeat = phase === 'hello' || phase === 'live';

    if (hasSeat) {
      socket?.send({ type: 'leave' });
    }
  };

  const startNetworkEvents = () => {
    network?.addEventListener('offline', handleOffline);
    network?.addEventListener('online', handleOnline);
  };

  const stopAll = () => {
    clearSlowTimer();
    clearRetryTimer();
    closeSocket();
    stopLive();
    stopNetworkEvents();
  };

  /** Forgets everything the page knew of a session, before it looks at one or prepares one. */
  const resetSession = () => {
    hasBeenLive = false;
    participants = [];
    confirmed = null;
    you = null;
    guestRole = DEFAULT_GUEST_ROLE;
    chosenGuestRole = null;
    removedIds = new Set();
  };

  /** Prepares a session that this browser will host, with a new link and a new secret. */
  const prepareHosting = () => {
    sessionId = createId();
    seat = { secret: createId(), name: null, hostName: null };
    helloIntent = 'create';
    setView({ screen: 'hosting', sessionId, guestRole, isCreating: false });
  };

  return {
    getSnapshot: () => view,
    subscribe: listener => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    start: () => {
      stopAll();
      resetSession();

      const isPreparingHosting = startsHosting && readSeat({ storage, sessionId }) === null;

      if (isPreparingHosting) {
        prepareHosting();

        return;
      }

      if (!isRandomId(sessionId)) {
        showClosed({ type: 'closed', reason: 'unknown' });

        return;
      }

      seat = readSeat({ storage, sessionId }) ?? {
        secret: createId(),
        name: null,
        hostName: null
      };
      startNetworkEvents();

      if (seat.name === null) {
        peek();
      } else {
        enter(helloIntent);
      }
    },
    host: () => {
      const isInSession = view.screen === 'live' || view.screen === 'hosting';

      if (isInSession) {
        return;
      }

      stopAll();
      resetSession();
      prepareHosting();
    },
    create: name => {
      const cleanName = normalizeName(name);

      if (view.screen !== 'hosting' || cleanName === null) {
        return false;
      }

      if (view.isCreating) {
        return true;
      }

      seat = { ...seat, name: cleanName, hostName: cleanName };
      saveSeat();
      goToSession(sessionId);
      startNetworkEvents();
      setView({ ...view, isCreating: true });
      connectAsHost();

      return true;
    },
    rename: name => {
      const cleanName = normalizeName(name);

      if (view.screen !== 'live' || cleanName === null) {
        return false;
      }

      if (cleanName === seat.name) {
        return true;
      }

      const isHost = participants.some(participant => participant.id === you && participant.isHost);

      seat = { ...seat, name: cleanName, hostName: isHost ? cleanName : seat.hostName };
      saveSeat();

      if (view.connection === 'online') {
        sendName(cleanName);
      }

      return true;
    },
    chooseGuestRole: role => {
      if (view.screen === 'hosting') {
        chosenGuestRole = role;
        guestRole = role;
        setView({ ...view, guestRole: role });

        return;
      }

      const isChange = role !== guestRole;

      if (isChange && isOnlineHost()) {
        sendGuestRole(role);
      }
    },
    remove: participantId => {
      const guest = participants.find(participant => participant.id === participantId);
      const canRemove = guest !== undefined && !guest.isHost && isOnlineHost();

      if (!canRemove) {
        return;
      }

      removedIds.add(guest.id);
      participants = participants.filter(participant => participant !== guest);
      socket?.send({ type: 'remove', participantId });
      refreshLive();
      store.dispatch(showToast({ message: getRemovalToast(guest.name) }));
    },
    end: () => {
      if (!isOnlineHost()) {
        return;
      }

      socket?.send({ type: 'end' });
      stopAll();
      forgetSeat({ storage, sessionId });
      goToSolo();
      setView({ screen: 'solo' });
    },
    join: name => {
      const cleanName = normalizeName(name);

      if (view.screen !== 'join' || cleanName === null) {
        return false;
      }

      seat = { ...seat, name: cleanName };
      saveSeat();
      enter('join');

      return true;
    },
    cancel: () => {
      if (view.screen !== 'connecting') {
        return;
      }

      if (view.isPeeking) {
        stopAll();
        goToSolo();
        setView({ screen: 'solo' });

        return;
      }

      clearSlowTimer();
      clearRetryTimer();
      sayLeave();
      closeSocket();
      seat = { ...seat, name: null };
      saveSeat();

      if (participants.length > 0) {
        setView({ screen: 'join', participants });
      } else {
        peek();
      }
    },
    retry: () => {
      if (view.screen === 'live' && view.connection === 'lost') {
        reconnect();

        return;
      }

      if (view.screen !== 'closed') {
        return;
      }

      if (seat.name === null) {
        peek();
      } else {
        enter(helloIntent);
      }
    },
    leave: ({ opensHistory = false }: LeaveParams = {}) => {
      sayLeave();
      stopAll();
      forgetSeat({ storage, sessionId });
      goToSolo();
      setView({ screen: 'solo' });

      if (opensHistory) {
        openHistory();
      }
    },
    moveCursor: position => {
      const isOnline = phase === 'live' && view.screen === 'live' && view.connection === 'online';

      if (!isOnline) {
        return;
      }

      if (position === null) {
        cursorSender.leave();
      } else {
        cursorSender.move(position);
      }
    },
    getCursors: cursorBoard.getCursors,
    subscribeCursors: cursorBoard.subscribe,
    getKeyLights: keyLightBoard.getLights,
    subscribeKeyLights: keyLightBoard.subscribe,
    stop: stopAll
  };
};
