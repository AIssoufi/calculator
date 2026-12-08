import { HEARTBEAT_REQUEST, HEARTBEAT_RESPONSE } from '../constants';
import type { ClientMessage, ServerMessage } from '../types';
import { HEARTBEAT_INTERVAL_MS, HEARTBEAT_TIMEOUT_MS, SOCKET_OPEN } from './constants';
import { parseServerMessage } from './messages';

/** The part of a WebSocket that a session uses, which the tests replace. */
export type SocketLike = Pick<
  WebSocket,
  'send' | 'close' | 'readyState' | 'addEventListener' | 'removeEventListener'
>;

/** Parameters of {@link openSessionSocket}. */
export interface OpenSessionSocketParams {
  /** Opens the WebSocket of the session, such as `new WebSocket(url)`. */
  create: () => SocketLike;
  /** Called once the connection is open, to say peek or hello. */
  onOpen?: () => void;
  /** Called with each message of the session that this page reads. */
  onMessage?: (message: ServerMessage) => void;
  /**
   * Called once the connection drops on its own: closed by the network or the session without a
   * message, failed, or silent past its heartbeat. Never after {@link SessionSocket.close}.
   */
  onDrop?: () => void;
}

/** A connection to a session. */
export interface SessionSocket {
  /** Sends a message, which a connection that is not open drops. */
  send: (message: ClientMessage) => void;
  /** Tells whether messages can go through the connection. */
  isOpen: () => boolean;
  /**
   * Checks every {@link HEARTBEAT_INTERVAL_MS} that the session still answers, and drops the
   * connection when nothing comes back within {@link HEARTBEAT_TIMEOUT_MS}.
   */
  startHeartbeat: () => void;
  /** Closes the connection on purpose: nothing it receives is read any more, and no drop is told. */
  close: () => void;
}

/**
 * Opens a connection to a session (decision 0016): it reads the messages of the session against
 * the shared message types, leaving out what it cannot read, and tells once when it drops. A
 * network gone silent closes no WebSocket by itself: the heartbeat, `ping` answered by `pong`
 * without waking the session, finds it.
 *
 * @returns The connection, opening.
 */
export const openSessionSocket = ({
  create,
  onOpen,
  onMessage,
  onDrop
}: OpenSessionSocketParams): SessionSocket => {
  const socket = create();
  let isActive = true;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let deadline: ReturnType<typeof setTimeout> | null = null;

  const stopHeartbeat = () => {
    if (heartbeat !== null) {
      clearInterval(heartbeat);
    }

    if (deadline !== null) {
      clearTimeout(deadline);
    }

    heartbeat = null;
    deadline = null;
  };

  const detach = () => {
    isActive = false;
    stopHeartbeat();
    socket.removeEventListener('open', handleOpen);
    socket.removeEventListener('message', handleMessage);
    socket.removeEventListener('close', handleClose);
  };

  const closeSocket = () => {
    try {
      socket.close();
    } catch {
      // A socket that cannot close is one that is closed already.
    }
  };

  const drop = () => {
    if (!isActive) {
      return;
    }

    detach();
    closeSocket();
    onDrop?.();
  };

  function handleOpen() {
    onOpen?.();
  }

  function handleMessage(event: MessageEvent) {
    if (deadline !== null) {
      clearTimeout(deadline);
      deadline = null;
    }

    if (event.data === HEARTBEAT_RESPONSE) {
      return;
    }

    const message = parseServerMessage(event.data);

    if (message) {
      onMessage?.(message);
    }
  }

  function handleClose() {
    drop();
  }

  const sendText = (text: string) => {
    if (socket.readyState !== SOCKET_OPEN) {
      return;
    }

    try {
      socket.send(text);
    } catch {
      // The close event of the socket tells the drop.
    }
  };

  socket.addEventListener('open', handleOpen);
  socket.addEventListener('message', handleMessage);
  socket.addEventListener('close', handleClose);

  return {
    send: message => sendText(JSON.stringify(message)),
    isOpen: () => isActive && socket.readyState === SOCKET_OPEN,
    startHeartbeat: () => {
      stopHeartbeat();
      heartbeat = setInterval(() => {
        sendText(HEARTBEAT_REQUEST);
        deadline ??= setTimeout(drop, HEARTBEAT_TIMEOUT_MS);
      }, HEARTBEAT_INTERVAL_MS);
    },
    close: () => {
      detach();
      closeSocket();
    }
  };
};
