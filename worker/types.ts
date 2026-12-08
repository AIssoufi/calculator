import type { CalculatorSession } from './session/CalculatorSession';

/** The bindings of the Worker, as `wrangler.jsonc` declares them. */
export interface Env {
  /** The static assets: the files of `build/`, with the 404 page of a path that matches none. */
  ASSETS: Fetcher;
  /** The shared sessions, one Durable Object for each, named by its identifier (decision 0016). */
  SESSIONS: DurableObjectNamespace<CalculatorSession>;
}
