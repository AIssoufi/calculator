/**
 * Methods of the console whose output fails a test: React prints its warnings with them, such as
 * an update outside `act` or an `act` that was not awaited.
 */
export const GUARDED_CONSOLE_METHODS = ['error', 'warn'] as const;

/**
 * Messages that the guard drops, neither printed nor failing a test, as they depend on the load of
 * the machine rather than on the test: in development, the checks of Redux Toolkit on the state and the actions warn when one
 * takes more than 32 ms, which a busy machine reaches with a tiny state.
 */
export const IGNORED_CONSOLE_MESSAGES: readonly RegExp[] = [
  /took \d+ms, which is more than the warning threshold of \d+ms/
];

/** Advice that follows the count of messages in the error of a test that printed some. */
export const CONSOLE_FAILURE_ADVICE =
  'which a test must not do: fix what they report, or spy on the method in the test when a ' +
  'message is expected.';
