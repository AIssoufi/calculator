/** The bindings of the Worker, as `wrangler.jsonc` declares them. */
export interface Env {
  /** The static assets: the files of `build/`, with the 404 page of a path that matches none. */
  ASSETS: Fetcher;
}
