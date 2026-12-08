import {
  describeConsoleArgument,
  describeConsoleCall,
  describeConsoleFailure,
  guardConsole,
  isIgnoredConsoleMessage
} from './consoleGuard';
import { IGNORED_CONSOLE_MESSAGES } from './constants';

/** Warning that the checks of Redux Toolkit print on a busy machine. */
const SLOW_CHECK_WARNING =
  'ImmutableStateInvariantMiddleware took 45ms, which is more than the warning threshold of 32ms.';

/** Warning of React on an `act` that was not awaited. */
const ACT_WARNING =
  'A component suspended inside an `act` scope, but the `act` call was not awaited.';

/** Creates a console whose methods record their calls and print nothing. */
const createFakeConsole = () => ({ error: vi.fn(), warn: vi.fn(), log: vi.fn() });

describe('describeConsoleArgument', () => {
  it('keeps a string as it is, an empty one included', () => {
    expect(describeConsoleArgument('An update to %s')).toBe('An update to %s');
    expect(describeConsoleArgument('')).toBe('');
  });

  it('writes an error with its name and its message', () => {
    expect(describeConsoleArgument(new TypeError('lost'))).toBe('TypeError: lost');
  });

  it('writes the other values as String does', () => {
    expect(describeConsoleArgument(3)).toBe('3');
    expect(describeConsoleArgument(Number.NaN)).toBe('NaN');
    expect(describeConsoleArgument(null)).toBe('null');
    expect(describeConsoleArgument(undefined)).toBe('undefined');
    expect(describeConsoleArgument(Symbol('key'))).toBe('Symbol(key)');
    expect(describeConsoleArgument({ a: 1 })).toBe('[object Object]');
  });

  it('gives the type tag of an object that cannot become a string, rather than throwing', () => {
    const throwing = {
      toString: () => {
        throw new Error('no text');
      }
    };

    expect(describeConsoleArgument(Object.create(null))).toBe('[object Object]');
    expect(describeConsoleArgument(throwing)).toBe('[object Object]');
  });
});

describe('describeConsoleCall', () => {
  it('names the method, then joins the arguments with spaces', () => {
    expect(describeConsoleCall({ method: 'warn', args: ['Slow', 3, null] })).toBe(
      'console.warn: Slow 3 null'
    );
  });

  it('names the method alone of a call without arguments', () => {
    expect(describeConsoleCall({ method: 'error', args: [] })).toBe('console.error: ');
  });
});

describe('isIgnoredConsoleMessage', () => {
  const ignoredMessages = IGNORED_CONSOLE_MESSAGES;

  it('ignores the slow checks of Redux Toolkit, whatever their durations', () => {
    const message = describeConsoleCall({ method: 'warn', args: [SLOW_CHECK_WARNING] });

    expect(isIgnoredConsoleMessage({ message, ignoredMessages })).toBe(true);
    expect(
      isIgnoredConsoleMessage({
        message: message.replace('45ms', '1200ms').replace('32ms', '64ms'),
        ignoredMessages
      })
    ).toBe(true);
  });

  it('never ignores a warning of React, nor an empty message', () => {
    const message = describeConsoleCall({ method: 'error', args: [ACT_WARNING] });

    expect(isIgnoredConsoleMessage({ message, ignoredMessages })).toBe(false);
    expect(isIgnoredConsoleMessage({ message: '', ignoredMessages })).toBe(false);
  });

  it('ignores nothing without patterns', () => {
    expect(isIgnoredConsoleMessage({ message: SLOW_CHECK_WARNING, ignoredMessages: [] })).toBe(
      false
    );
  });
});

describe('describeConsoleFailure', () => {
  it('counts a single message, then quotes it on its own line', () => {
    const [intro, ...lines] = describeConsoleFailure(['console.error: lost']).split('\n');

    expect(intro).toMatch(/^The test printed 1 message to the console, /);
    expect(lines).toEqual(['console.error: lost']);
  });

  it('counts several messages, then quotes each on its own line, oldest first', () => {
    const [intro, ...lines] = describeConsoleFailure(['console.error: a', 'console.warn: b']).split(
      '\n'
    );

    expect(intro).toMatch(/^The test printed 2 messages to the console, /);
    expect(lines).toEqual(['console.error: a', 'console.warn: b']);
  });
});

describe('guardConsole', () => {
  it('still prints each call, with its arguments, from the console', () => {
    const target = createFakeConsole();
    const { error, warn } = target;
    guardConsole({ target });

    target.error('An update to %s', 'HistoryRow');
    target.warn('Slow');

    expect(error).toHaveBeenCalledExactlyOnceWith('An update to %s', 'HistoryRow');
    expect(error.mock.contexts[0]).toBe(target);
    expect(warn).toHaveBeenCalledExactlyOnceWith('Slow');
  });

  it('gives the errors and the warnings printed, oldest first, then forgets them', () => {
    const target = createFakeConsole();
    const consoleGuard = guardConsole({ target });

    target.warn('first');
    target.error(ACT_WARNING);

    expect(consoleGuard.takeMessages()).toEqual([
      'console.warn: first',
      `console.error: ${ACT_WARNING}`
    ]);
    expect(consoleGuard.takeMessages()).toEqual([]);
  });

  it('leaves the other methods of the console alone', () => {
    const target = createFakeConsole();
    const { log } = target;
    const consoleGuard = guardConsole({ target });

    target.log('progress');

    expect(target.log).toBe(log);
    expect(consoleGuard.takeMessages()).toEqual([]);
  });

  it('drops the slow checks of Redux Toolkit, neither printed nor kept', () => {
    const target = createFakeConsole();
    const { error, warn } = target;
    const consoleGuard = guardConsole({ target });

    target.warn(SLOW_CHECK_WARNING);
    target.error(SLOW_CHECK_WARNING);

    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(consoleGuard.takeMessages()).toEqual([]);
  });

  it('drops what the given patterns match, and only that', () => {
    const target = createFakeConsole();
    const { error, warn } = target;
    const consoleGuard = guardConsole({ target, ignoredMessages: [/^console\.warn: Noisy/] });

    target.warn('Noisy library');
    target.error('Noisy library');
    target.warn(SLOW_CHECK_WARNING);

    expect(warn).toHaveBeenCalledExactlyOnceWith(SLOW_CHECK_WARNING);
    expect(error).toHaveBeenCalledExactlyOnceWith('Noisy library');
    expect(consoleGuard.takeMessages()).toEqual([
      'console.error: Noisy library',
      `console.warn: ${SLOW_CHECK_WARNING}`
    ]);
  });

  it('keeps nothing that a spy on the method swallows, until the spy is restored', () => {
    const target = createFakeConsole();
    const consoleGuard = guardConsole({ target });
    const spy = vi.spyOn(target, 'error').mockImplementation(() => {});

    target.error('expected');

    expect(consoleGuard.takeMessages()).toEqual([]);

    spy.mockRestore();
    target.error('unexpected');

    expect(consoleGuard.takeMessages()).toEqual(['console.error: unexpected']);
  });

  describe('assertNothingPrinted', () => {
    it('passes when nothing was printed', () => {
      const consoleGuard = guardConsole({ target: createFakeConsole() });

      expect(() => consoleGuard.assertNothingPrinted()).not.toThrow();
    });

    it('throws an error that quotes the messages printed, then forgets them', () => {
      const target = createFakeConsole();
      const consoleGuard = guardConsole({ target });

      target.error(ACT_WARNING);

      expect(() => consoleGuard.assertNothingPrinted()).toThrow(
        describeConsoleFailure([`console.error: ${ACT_WARNING}`])
      );
      expect(() => consoleGuard.assertNothingPrinted()).not.toThrow();
    });

    it('works detached from the guard, as a hook of Vitest calls it', () => {
      const target = createFakeConsole();
      const { assertNothingPrinted } = guardConsole({ target });

      target.warn('late timer');

      expect(assertNothingPrinted).toThrow('console.warn: late timer');
    });
  });
});
