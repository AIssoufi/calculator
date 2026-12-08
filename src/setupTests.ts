// Adds the jest-dom matchers, such as toBeInTheDocument and toHaveClass, to the expect of Vitest:
// https://github.com/testing-library/jest-dom#with-vitest
import '@testing-library/jest-dom/vitest';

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
