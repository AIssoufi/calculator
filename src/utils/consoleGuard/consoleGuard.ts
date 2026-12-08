import {
  CONSOLE_FAILURE_ADVICE,
  GUARDED_CONSOLE_METHODS,
  IGNORED_CONSOLE_MESSAGES
} from './constants';

/** Method of the console whose output fails a test. */
export type GuardedConsoleMethod = (typeof GUARDED_CONSOLE_METHODS)[number];

/** Console the guard wraps: the methods it guards, at least. */
export type GuardedConsole = Pick<Console, GuardedConsoleMethod>;

/** Parameters of {@link guardConsole}. */
interface GuardConsoleParams {
  /** Console whose guarded methods the guard wraps, such as the global `console`. */
  target: GuardedConsole;
  /**
   * Patterns of the messages that the guard drops, matched against the text that
   * {@link describeConsoleCall} writes. @default IGNORED_CONSOLE_MESSAGES
   */
  ignoredMessages?: readonly RegExp[];
}

/** Parameters of {@link isIgnoredConsoleMessage}. */
interface IsIgnoredConsoleMessageParams {
  /** Message as {@link describeConsoleCall} writes it. */
  message: string;
  /** Patterns of the messages that the guard drops. */
  ignoredMessages: readonly RegExp[];
}

/** Guard that {@link guardConsole} gives back. */
export interface ConsoleGuard {
  /** Gives the messages printed since the last call, oldest first, and forgets them. */
  takeMessages: () => string[];
  /**
   * Throws an error that quotes the messages printed since the last call, if there are any, and
   * forgets them: a test hook calls it to fail the test that printed them.
   */
  assertNothingPrinted: () => void;
}

/** Parameters of {@link describeConsoleCall}. */
interface DescribeConsoleCallParams {
  /** Method of the console that was called. */
  method: GuardedConsoleMethod;
  /** Arguments it received. */
  args: unknown[];
}

/**
 * Writes an argument of the console as text, without ever throwing: an object that cannot become
 * a string, such as one without prototype, gives its type tag instead.
 *
 * @param argument - Argument a method of the console received.
 * @returns The argument as text.
 * @example
 * describeConsoleArgument(new Error('lost')); // 'Error: lost'
 * describeConsoleArgument(Object.create(null)); // '[object Object]'
 */
export const describeConsoleArgument = (argument: unknown): string => {
  if (typeof argument === 'string') return argument;

  try {
    return String(argument);
  } catch {
    return Object.prototype.toString.call(argument);
  }
};

/**
 * Writes a call of the console as one line of text, named after its method.
 *
 * @returns The method, then its arguments separated by spaces.
 * @example
 * describeConsoleCall({ method: 'warn', args: ['Slow', 3] }); // 'console.warn: Slow 3'
 */
export const describeConsoleCall = ({ method, args }: DescribeConsoleCallParams): string =>
  `console.${method}: ${args.map(describeConsoleArgument).join(' ')}`;

/**
 * Tells whether the guard drops a message of the console, as one of the patterns matches it.
 *
 * @returns `true` when a pattern matches the message.
 * @example
 * isIgnoredConsoleMessage({ message: 'console.warn: Slow', ignoredMessages: [/Slow/] }); // true
 */
export const isIgnoredConsoleMessage = ({
  message,
  ignoredMessages
}: IsIgnoredConsoleMessageParams): boolean =>
  ignoredMessages.some(pattern => pattern.test(message));

/**
 * Writes the error of a test that printed messages to the console.
 *
 * @param messages - Messages printed, as {@link describeConsoleCall} writes them.
 * @returns Their count and what to do, then each message on its own line.
 */
export const describeConsoleFailure = (messages: string[]): string => {
  const count = messages.length === 1 ? '1 message' : `${messages.length} messages`;

  const intro = `The test printed ${count} to the console, ${CONSOLE_FAILURE_ADVICE}`;

  return [intro, ...messages].join('\n');
};

/**
 * Wraps the error and warning methods of a console, so that a test which prints to them can be
 * failed: each call still prints, and the guard keeps its text until it is taken. A message that
 * an ignored pattern matches neither prints nor stays, so that it never clutters the output. A
 * test that expects a message spies on the method, which replaces the wrapper until the spy is
 * restored.
 *
 * @returns The guard, which gives the messages printed and fails on them.
 * @example
 * const consoleGuard = guardConsole({ target: console });
 * afterEach(consoleGuard.assertNothingPrinted);
 */
export const guardConsole = ({
  target,
  ignoredMessages = IGNORED_CONSOLE_MESSAGES
}: GuardConsoleParams): ConsoleGuard => {
  let messages: string[] = [];

  GUARDED_CONSOLE_METHODS.forEach(method => {
    const print = target[method];

    target[method] = (...args: unknown[]) => {
      const message = describeConsoleCall({ method, args });
      if (isIgnoredConsoleMessage({ message, ignoredMessages })) return;

      print.apply(target, args);
      messages.push(message);
    };
  });

  const takeMessages = () => {
    const taken = messages;
    messages = [];
    return taken;
  };

  const assertNothingPrinted = () => {
    const printed = takeMessages();
    if (printed.length === 0) return;

    throw new Error(describeConsoleFailure(printed));
  };

  return { takeMessages, assertNothingPrinted };
};
