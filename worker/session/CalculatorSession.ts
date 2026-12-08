import { DurableObject } from 'cloudflare:workers';

import { HEARTBEAT_REQUEST, HEARTBEAT_RESPONSE } from '../../src/features/session/constants';
import { parseClientMessage } from '../../src/features/session/protocol';
import type { ClosedMessage, HelloMessage, ServerMessage } from '../../src/features/session/types';
import type { Env } from '../types';
import {
  ACTIVITY_STORAGE_KEY,
  ACTIVITY_WRITE_INTERVAL_MS,
  INVALID_MESSAGE_REASON,
  NORMAL_CLOSURE_CODE,
  POLICY_VIOLATION_CODE,
  REPLACED_REASON,
  SESSION_CLOSED_REASON,
  SESSION_STORAGE_KEY,
  SWITCHING_PROTOCOLS_STATUS,
  UPGRADE_REQUIRED_STATUS,
  WEBSOCKET_UPGRADE
} from './constants';
import type { Outcome, StoredSession } from './types';
import { applyCommand, type Command } from './utils/commands';
import { joinSession, peekSession } from './utils/join';
import { expireSession, getNextAlarmAt, reconcileConnections } from './utils/timers';
import { createUnavailableMessage } from './utils/unavailable';

/**
 * What a connection keeps through the hibernation of the session: the participant it carries,
 * `null` until its hello and after the session closed it, and when that participant last pressed
 * a key or moved their cursor.
 */
interface SocketAttachment {
  /** Identifier of the participant. */
  participantId: string | null;
  /** When the participant last pressed a key or moved their cursor through this connection. */
  lastActivityAt: number;
}

/** Parameters of {@link CalculatorSession.closeSocket}. */
interface CloseSocketParams {
  /** The connection. */
  socket: WebSocket;
  /** Its close code. */
  code: number;
  /** Its close reason, for the logs of the browser. */
  reason: string;
}

/** Parameters of {@link CalculatorSession.handleMessage}. */
interface HandleMessageParams {
  /** The connection that sent the message. */
  socket: WebSocket;
  /** The message, as the runtime gives it. */
  data: string | ArrayBuffer;
}

/** Parameters of {@link CalculatorSession.join}. */
interface JoinParams {
  /** The connection that said hello. */
  socket: WebSocket;
  /** The hello. */
  hello: HelloMessage;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of {@link CalculatorSession.rejectInvalid}. */
interface SocketEventParams {
  /** The connection. */
  socket: WebSocket;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of {@link CalculatorSession.command}. */
interface CommandParams {
  /** The connection that sent the command. */
  socket: WebSocket;
  /** The participant of that connection. */
  participantId: string;
  /** The command. */
  command: Command;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of {@link CalculatorSession.reconcile}. */
interface ReconcileParams {
  /** The time, in milliseconds since the epoch. */
  now: number;
  /** A connection that is closing, which counts as closed whatever its state says. */
  closingSocket?: WebSocket;
}

/** Parameters of {@link send} and {@link CalculatorSession.closeWithMessage}. */
interface SendParams<T extends ServerMessage = ServerMessage> {
  /** The connection. */
  socket: WebSocket;
  /** The message. */
  message: T;
}

/** Parameters of {@link CalculatorSession.applyOutcome}. */
interface ApplyOutcomeParams {
  /** What an event did. */
  outcome: Outcome;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Reads what a connection keeps, with safe values for one that keeps nothing yet. */
const readAttachment = (socket: WebSocket): SocketAttachment => {
  const attachment = socket.deserializeAttachment() as Partial<SocketAttachment> | null;

  return {
    participantId: attachment?.participantId ?? null,
    lastActivityAt: attachment?.lastActivityAt ?? 0
  };
};

/** Tells whether a connection is open, so that a message can go through it. */
const isOpen = (socket: WebSocket): boolean => socket.readyState === WebSocket.OPEN;

/** Sends a message through a connection, which may have closed meanwhile. */
const send = ({ socket, message }: SendParams): void => {
  try {
    socket.send(JSON.stringify(message));
  } catch (error) {
    console.error('A message of the session could not be sent.', error);
  }
};

/**
 * One shared session, a Durable Object named by the identifier of its invitation link (decision
 * 0016). It holds the only state of the calculator and of the seats, applies each key with the
 * reducer of the calculator in the order it receives them, and relays the cursors. It uses the
 * WebSocket Hibernation API: between two messages, the session sleeps, its connections stay open,
 * and it is not billed for the time; each connection keeps its participant through the sleep.
 *
 * Its state goes to its storage after each change; the time of the last activity at most once a
 * minute, and in the connections meanwhile. One alarm handles time: a dropped seat freed after 60
 * seconds, the session closed after 30 minutes without activity, and a closed session forgotten a
 * day later. `utils/` holds the rules, as pure functions; this class only connects them to the
 * runtime.
 */
export class CalculatorSession extends DurableObject<Env> {
  /** The session as stored, read when the object starts. */
  private session: StoredSession | null = null;

  /** When a participant last pressed a key, moved their cursor or entered the session. */
  private lastActivityAt = 0;

  /** When the time of the last activity was last written to the storage. */
  private writtenActivityAt = 0;

  /** When the alarm rings, or `null` when none is set. */
  private alarmAt: number | null = null;

  /**
   * Reads the session from its storage before any event, and answers the heartbeat of the
   * browsers without waking up.
   */
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(HEARTBEAT_REQUEST, HEARTBEAT_RESPONSE)
    );
    void ctx.blockConcurrencyWhile(() => this.load());
  }

  /**
   * Opens the WebSocket of a browser, which then says hello. The Worker sends here only the
   * requests that open a WebSocket, at the path of the session.
   */
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== WEBSOCKET_UPGRADE) {
      return new Response(null, {
        status: UPGRADE_REQUIRED_STATUS,
        headers: { Upgrade: WEBSOCKET_UPGRADE }
      });
    }

    const [client, server] = Object.values(new WebSocketPair());
    const attachment: SocketAttachment = { participantId: null, lastActivityAt: 0 };

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(attachment);

    return new Response(null, { status: SWITCHING_PROTOCOLS_STATUS, webSocket: client });
  }

  /**
   * Reads the state of the session from its storage, without writing anything, so that the uptime
   * monitor learns that the sessions run (`status.ts`). It fails as the storage does, such as past
   * a daily limit of the Workers Free plan; a session that the object holds or not changes nothing.
   * The Worker calls it over RPC, on the session of the monitor only.
   */
  async checkStorage(): Promise<void> {
    await this.ctx.storage.get(SESSION_STORAGE_KEY);
  }

  /**
   * Handles a message of a browser: a peek or its hello first, then its commands. A message that
   * is not valid, a peek or a second hello after the hello, or a command before it closes the
   * connection. A message that cannot be handled, such as a key whose state cannot be written past
   * the daily rows of the Workers Free plan, closes every connection with the reason
   * `unavailable`.
   */
  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer): Promise<void> {
    try {
      await this.handleMessage({ socket, data });
    } catch (error) {
      await this.closeAsUnavailable(error);
    }
  }

  /** Handles a message of a browser, which {@link webSocketMessage} describes. */
  private async handleMessage({ socket, data }: HandleMessageParams): Promise<void> {
    const message = parseClientMessage(data);
    const { participantId } = readAttachment(socket);
    const now = Date.now();

    if (message === null) {
      await this.rejectInvalid({ socket, now });

      return;
    }

    const isEntryMessage = message.type === 'hello' || message.type === 'peek';
    const hasEntered = participantId !== null;
    const isEntryAfterHello = isEntryMessage && hasEntered;
    const isCommandBeforeHello = !isEntryMessage && !hasEntered;

    if (isEntryAfterHello || isCommandBeforeHello) {
      await this.rejectInvalid({ socket, now });

      return;
    }

    await this.reconcile({ now });

    if (message.type === 'peek') {
      this.peek(socket);

      return;
    }

    if (message.type === 'hello') {
      await this.join({ socket, hello: message, now });

      return;
    }

    if (participantId !== null) {
      await this.command({ socket, participantId, command: message, now });
    }
  }

  /** Keeps the seat of a participant whose connection closed, for the time the rules allow. */
  async webSocketClose(socket: WebSocket): Promise<void> {
    await this.reconcile({ now: Date.now(), closingSocket: socket });
  }

  /** Handles a connection that failed as one that closed. */
  async webSocketError(socket: WebSocket): Promise<void> {
    await this.reconcile({ now: Date.now(), closingSocket: socket });
  }

  /** Applies what time does to the session: freed seats, inactivity, forgetting. */
  async alarm(): Promise<void> {
    const now = Date.now();

    this.alarmAt = null;
    await this.reconcile({ now });
    await this.applyOutcome({
      outcome: expireSession({ session: this.session, lastActivityAt: this.lastActivityAt, now }),
      now
    });
  }

  /** Reads the session, the time of its last activity and its alarm. */
  private async load(): Promise<void> {
    const storage = this.ctx.storage;
    const [session, writtenActivityAt, alarmAt] = await Promise.all([
      storage.get<StoredSession>(SESSION_STORAGE_KEY),
      storage.get<number>(ACTIVITY_STORAGE_KEY),
      storage.getAlarm()
    ]);
    const socketActivity = this.ctx
      .getWebSockets()
      .map(socket => readAttachment(socket).lastActivityAt);

    this.session = session ?? null;
    this.writtenActivityAt = writtenActivityAt ?? 0;
    this.lastActivityAt = Math.max(this.writtenActivityAt, ...socketActivity);
    this.alarmAt = alarmAt;
  }

  /**
   * Shows the session to a browser before its hello, which it may then send through the same
   * connection; a session that does not run tells why and closes the connection.
   */
  private peek(socket: WebSocket): void {
    const message = peekSession(this.session);

    if (message.type === 'closed') {
      this.closeWithMessage({ socket, message });

      return;
    }

    send({ socket, message });
  }

  /** Lets a browser in, or tells it why not and closes its connection. */
  private async join({ socket, hello, now }: JoinParams): Promise<void> {
    const result = joinSession({
      session: this.session,
      hello,
      newParticipantId: crypto.randomUUID()
    });

    if (result.status === 'refused') {
      this.closeWithMessage({ socket, message: result.refusal });

      return;
    }

    for (const older of this.getSockets(result.participantId)) {
      this.closeSocket({ socket: older, code: NORMAL_CLOSURE_CODE, reason: REPLACED_REASON });
    }

    socket.serializeAttachment({ participantId: result.participantId, lastActivityAt: now });
    this.recordActivity(now);
    await this.applyOutcome({ outcome: result.outcome, now });
  }

  /** Applies a command of a participant, whose connection closes when the session closed. */
  private async command({ socket, participantId, command, now }: CommandParams): Promise<void> {
    const session = this.session;

    if (session?.status !== 'open') {
      const message: ClosedMessage =
        session === null
          ? { type: 'closed', reason: 'unknown' }
          : { type: 'closed', reason: session.reason, hostName: session.hostName };

      this.closeWithMessage({ socket, message });

      return;
    }

    const isActivity = command.type === 'key' || command.type === 'cursor';

    if (isActivity) {
      socket.serializeAttachment({ participantId, lastActivityAt: now });
      this.recordActivity(now);
    }

    await this.applyOutcome({
      outcome: applyCommand({ session, participantId, command, now }),
      now
    });
  }

  /** Closes the connection of a browser that sent a message the session does not accept. */
  private async rejectInvalid({ socket, now }: SocketEventParams): Promise<void> {
    this.closeSocket({ socket, code: POLICY_VIOLATION_CODE, reason: INVALID_MESSAGE_REASON });
    await this.reconcile({ now });
  }

  /** Brings the seats in line with the connections that are open. */
  private async reconcile({ now, closingSocket }: ReconcileParams): Promise<void> {
    if (this.session?.status !== 'open') {
      return;
    }

    const isStillOpen = (socket: WebSocket) => socket !== closingSocket && isOpen(socket);
    const connectedIds = new Set(
      this.ctx
        .getWebSockets()
        .filter(isStillOpen)
        .map(socket => readAttachment(socket).participantId)
        .filter(participantId => participantId !== null)
    );

    await this.applyOutcome({
      outcome: reconcileConnections({ session: this.session, connectedIds, now }),
      now
    });
  }

  /**
   * Carries out what an event did: sends its messages, closes the connections it ends, writes the
   * session when it changed, and sets the next alarm.
   */
  private async applyOutcome({ outcome, now }: ApplyOutcomeParams): Promise<void> {
    for (const { to, message } of outcome.deliveries) {
      for (const participantId of to) {
        for (const socket of this.getSockets(participantId)) {
          send({ socket, message });
        }
      }
    }

    for (const participantId of outcome.closing) {
      for (const socket of this.getSockets(participantId)) {
        this.closeSocket({ socket, code: NORMAL_CLOSURE_CODE, reason: SESSION_CLOSED_REASON });
      }
    }

    await this.saveSession(outcome.session);
    await this.saveActivity(now);
    await this.scheduleAlarm(now);

    if (outcome.closing.length > 0) {
      await this.reconcile({ now });
    }
  }

  /** Writes the session when it changed, or deletes everything once it has nothing to keep. */
  private async saveSession(session: StoredSession | null): Promise<void> {
    if (session === this.session) {
      return;
    }

    this.session = session;

    if (session === null) {
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
      this.alarmAt = null;
      this.writtenActivityAt = 0;

      return;
    }

    await this.ctx.storage.put(SESSION_STORAGE_KEY, session);
  }

  /** Writes the time of the last activity, at most once every {@link ACTIVITY_WRITE_INTERVAL_MS}. */
  private async saveActivity(now: number): Promise<void> {
    const isDue = now - this.writtenActivityAt >= ACTIVITY_WRITE_INTERVAL_MS;
    const hasNewActivity = this.lastActivityAt > this.writtenActivityAt;

    if (this.session === null || !isDue || !hasNewActivity) {
      return;
    }

    await this.ctx.storage.put(ACTIVITY_STORAGE_KEY, this.lastActivityAt);
    this.writtenActivityAt = this.lastActivityAt;
  }

  /**
   * Sets the alarm for the next deadline of the session, unless one rings sooner: a sooner alarm
   * only finds nothing due and sets the next one, which spares a write on each key. An alarm due
   * now is the one that rings, which does not count.
   */
  private async scheduleAlarm(now: number): Promise<void> {
    const nextAlarmAt = getNextAlarmAt({
      session: this.session,
      lastActivityAt: this.lastActivityAt
    });
    const isSetSooner =
      this.alarmAt !== null &&
      this.alarmAt > now &&
      nextAlarmAt !== null &&
      this.alarmAt <= nextAlarmAt;

    if (nextAlarmAt === null || isSetSooner) {
      return;
    }

    await this.ctx.storage.setAlarm(nextAlarmAt);
    this.alarmAt = nextAlarmAt;
  }

  /** Notes an activity, which pushes the closing for inactivity back. */
  private recordActivity(now: number): void {
    this.lastActivityAt = Math.max(this.lastActivityAt, now);
  }

  /** Gives the open connections of a participant. */
  private getSockets(participantId: string): WebSocket[] {
    const carriesParticipant = (socket: WebSocket) =>
      isOpen(socket) && readAttachment(socket).participantId === participantId;

    return this.ctx.getWebSockets().filter(carriesParticipant);
  }

  /**
   * Tells every browser that the session cannot run for now, and until when if a daily limit of
   * the Workers Free plan is the cause, then closes their connections. The session then reads its
   * storage again, which holds the last state it could keep, so that it never shows a state it
   * could not write.
   */
  private async closeAsUnavailable(error: unknown): Promise<void> {
    console.error('A message of the session could not be handled.', error);

    const message = createUnavailableMessage({ error, now: Date.now() });

    for (const socket of this.ctx.getWebSockets().filter(isOpen)) {
      this.closeWithMessage({ socket, message });
    }

    await this.load();
  }

  /** Sends a browser why the session refused or closed it, then closes its connection. */
  private closeWithMessage({ socket, message }: SendParams<ClosedMessage>): void {
    send({ socket, message });
    this.closeSocket({ socket, code: NORMAL_CLOSURE_CODE, reason: SESSION_CLOSED_REASON });
  }

  /**
   * Closes a connection, which first forgets its participant, so that its closing does not count
   * as a drop.
   */
  private closeSocket({ socket, code, reason }: CloseSocketParams): void {
    const attachment: SocketAttachment = { ...readAttachment(socket), participantId: null };

    socket.serializeAttachment(attachment);

    try {
      socket.close(code, reason);
    } catch (error) {
      console.error('A connection of the session could not be closed.', error);
    }
  }
}
