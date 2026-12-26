// Adds the jest-dom matchers, such as toBeInTheDocument and toHaveClass, to the expect of Vitest:
// https://github.com/testing-library/jest-dom#with-vitest
import '@testing-library/jest-dom/vitest';

import { setLanguage } from './features/language/language';
import { guardConsole } from './utils/consoleGuard';

// A test fails when it prints an error or a warning to the console, such as the warnings of React
// on `act`: the compact reporter of Vitest hides the output of a passing test, so the warning
// would go unseen. A test that expects a message spies on the method. The guard of the file also
// fails on what prints after its last test, such as a late timer.
const consoleGuard = guardConsole({ target: console });
afterEach(consoleGuard.assertNothingPrinted);
afterAll(consoleGuard.assertNothingPrinted);

// The language of the app is a state of its module: a test in English never leaves it to the next.
afterEach(() => setLanguage({ language: 'fr' }));

// jsdom draws nothing on a canvas: its getContext logs « Not implemented » and gives null. Give
// null without the log, so that the particle engines of the page stay inert in the tests; a test
// that draws spies on getContext with a fake context.
HTMLCanvasElement.prototype.getContext = (() =>
  null) as typeof HTMLCanvasElement.prototype.getContext;

// jsdom has no modal dialog: showModal and close only open and close the element, as a browser
// does, without the top layer nor the inert page behind it, which the end-to-end tests check.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

// jsdom lays nothing out: its getClientRects gives no box to any element, as if the whole page were
// hidden. Give one empty box to an element of the page, and none to a removed one, as a browser
// does; a test of a hidden element spies on the method.
Element.prototype.getClientRects = function getClientRects() {
  return (this.isConnected ? [this.getBoundingClientRect()] : []) as unknown as DOMRectList;
};
