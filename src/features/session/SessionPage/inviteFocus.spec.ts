import { afterEach, describe, expect, it } from 'vitest';

import { focusInviteOpener, isFocused, takesFocus } from './inviteFocus';

/** Parameters of {@link addButton}. */
interface AddButtonParams {
  /** Its classes. @default '' */
  className?: string;
  /** Whether it is disabled, which keeps the focus off it as a hidden button would be. */
  isDisabled?: boolean;
}

/** Adds a button to the page. */
const addButton = ({ className = '', isDisabled = false }: AddButtonParams = {}) => {
  const button = document.createElement('button');

  button.className = className;
  button.disabled = isDisabled;
  document.body.append(button);

  return button;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('isFocused', () => {
  it('tells whether an element holds the focus of its document', () => {
    const button = addButton();
    const other = addButton();

    button.focus();

    expect(isFocused(button)).toBe(true);
    expect(isFocused(other)).toBe(false);
  });

  it('says no for null and for an element out of the page', () => {
    expect(isFocused(null)).toBe(false);
    expect(isFocused(document.createElement('button'))).toBe(false);
  });
});

describe('takesFocus', () => {
  it('gives the focus to a button of the page', () => {
    const button = addButton();

    expect(takesFocus(button)).toBe(true);
    expect(button).toHaveFocus();
  });

  it('says no for an element that cannot take the focus, which keeps it where it was', () => {
    const focused = addButton();
    const text = document.createElement('p');

    document.body.append(text);
    focused.focus();

    expect(takesFocus(addButton({ isDisabled: true }))).toBe(false);
    expect(takesFocus(document.createElement('button'))).toBe(false);
    expect(takesFocus(text)).toBe(false);
    expect(focused).toHaveFocus();
  });
});

describe('focusInviteOpener', () => {
  it('gives the focus to « Inviter » of the header, the first button that opens Inviter', () => {
    addButton({ className: 'session-tools__leave' });

    const header = addButton({ className: 'e-chip invite-button' });

    addButton({ className: 'session-footer-tools__button session-footer-tools__button--invite' });

    expect(focusInviteOpener(document)).toBe(header);
    expect(header).toHaveFocus();
  });

  it("goes on to « Inviter quelqu'un d'autre » when « Inviter » cannot take the focus", () => {
    addButton({ className: 'e-chip invite-button', isDisabled: true });

    const footer = addButton({
      className: 'session-footer-tools__button session-footer-tools__button--invite'
    });

    expect(focusInviteOpener(document)).toBe(footer);
    expect(footer).toHaveFocus();
  });

  it('leaves the focus where it is when no button opens Inviter, or none can take it', () => {
    const focused = addButton({ className: 'session-tools__leave' });

    focused.focus();

    expect(focusInviteOpener(document)).toBeNull();

    addButton({ className: 'invite-button', isDisabled: true });

    expect(focusInviteOpener(document)).toBeNull();
    expect(focused).toHaveFocus();
  });
});
