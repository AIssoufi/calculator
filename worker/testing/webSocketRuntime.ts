import type { ServerMessage } from '../../src/features/session/types';

/**
 * The WebSockets of the runtime of Cloudflare, for the tests of the Worker, which run in Node.js
 * where neither `WebSocketPair` nor a response of status 101 exists.
 */

/** `readyState` of an open WebSocket. */
export const SOCKET_OPEN = 1;

/** `readyState` of a WebSocket that the server is closing. */
export const SOCKET_CLOSING = 2;

/** `readyState` of a closed WebSocket. */
export const SOCKET_CLOSED = 3;

/** How a WebSocket was closed. */
export interface ClosedWith {
  /** The close code. */
  code: number;
  /** The reason. */
  reason: string;
}

/** A WebSocket of the runtime, as the Worker sees it, which records what it sends. */
export class FakeSocket {
  /** Whether it is open, closing or closed. */
  readyState = SOCKET_OPEN;

  /** Messages sent to the browser, read back from JSON. */
  sent: ServerMessage[] = [];

  /** How the Worker closed the connection, or `null` while it is open. */
  closedWith: ClosedWith | null = null;

  /** Whether the Worker accepted it itself, as it does outside a Durable Object. */
  isAccepted = false;

  /** Whether a send throws, as for a connection that broke. */
  isBroken = false;

  /** What the connection keeps through the hibernation of a Durable Object. */
  private attachment: unknown = null;

  /** Accepts the connection in the Worker. */
  accept() {
    this.isAccepted = true;
  }

  /** Sends a text, which a test reads back from JSON, or throws once the connection broke. */
  send(text: string) {
    if (this.isBroken) {
      throw new Error('The connection broke.');
    }

    this.sent.push(JSON.parse(text) as ServerMessage);
  }

  /** Closes the connection from the side of the server. */
  close(code: number, reason: string) {
    this.closedWith = { code, reason };
    this.readyState = SOCKET_CLOSING;
  }

  /** Keeps a copy of a value, as the runtime does. */
  serializeAttachment(value: unknown) {
    this.attachment = structuredClone(value);
  }

  /** Gives a copy of the value kept. */
  deserializeAttachment() {
    return structuredClone(this.attachment);
  }

  /** The last message sent. */
  get last() {
    return this.sent.at(-1);
  }
}

/** A response of status 101 as the stub of {@link stubWebSocketRuntime} builds it. */
export type UpgradedResponse = Response & {
  /** 101, for a response that hands a WebSocket over. */
  upgradedStatus?: number;
  /** The end of the WebSocket that goes to the browser. */
  upgradedSocket?: FakeSocket;
};

/** What a test reads of the WebSockets that the code opened. */
export interface WebSocketRuntime {
  /** The end of the last pair of WebSockets, the one of the server, or `null` before any. */
  lastServerSocket: FakeSocket | null;
}

/**
 * Stubs `WebSocketPair`, `WebSocketRequestResponsePair` and the responses of status 101 of the
 * runtime of Cloudflare, which `vi.unstubAllGlobals` takes back. Node.js refuses a response of
 * status 101, so such a response gets a status 200 and keeps the 101 and the WebSocket aside.
 *
 * @returns The WebSockets that the code opens, read after it ran.
 */
export const stubWebSocketRuntime = (): WebSocketRuntime => {
  const runtime: WebSocketRuntime = { lastServerSocket: null };

  vi.stubGlobal(
    'WebSocketPair',
    class {
      0 = new FakeSocket();
      1 = new FakeSocket();

      constructor() {
        runtime.lastServerSocket = this[1];
      }
    }
  );
  vi.stubGlobal(
    'WebSocketRequestResponsePair',
    class {
      constructor(
        readonly request: string,
        readonly response: string
      ) {}
    }
  );
  vi.stubGlobal(
    'Response',
    class extends Response {
      readonly upgradedSocket?: FakeSocket;
      readonly upgradedStatus?: number;

      constructor(body: BodyInit | null, init: ResponseInit & { webSocket?: FakeSocket } = {}) {
        const isUpgrade = init.status === 101;

        super(body, isUpgrade ? { ...init, status: 200 } : init);

        if (isUpgrade) {
          this.upgradedStatus = 101;
          this.upgradedSocket = init.webSocket;
        }
      }
    }
  );

  return runtime;
};
