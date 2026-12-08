/**
 * The part of `cloudflare:workers` that the code of the Worker imports, for its tests, which run
 * in Node.js where only the runtime of Cloudflare provides that module: `vite.config.js` gives
 * this file in its place to the tests of the Worker.
 */

/**
 * The base class of a Durable Object, which keeps the state and the bindings it receives, as the
 * one of the runtime does.
 */
export class DurableObject<Env = unknown> {
  /** The state of the object: its storage, its WebSockets and its alarm. */
  protected ctx: DurableObjectState;

  /** The bindings of the Worker. */
  protected env: Env;

  /** Keeps the state and the bindings of the object. */
  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }
}
