import { fireEvent, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';

import { IGNORED_PRESS_ATTRIBUTE } from './constants';
import { guardRepeatPresses } from './guardRepeatPresses';

/** Props of {@link TestPage}. */
interface TestPageProps {
  /** Called at each press on the key. */
  onKey?: () => void;
  /** Called at each event of a pointer that reaches the key. */
  onEvent?: () => void;
}

/** A page with a key and a link, under a screen that its button closes, and a sheet to open. */
function TestPage({ onKey, onEvent }: TestPageProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [hasSheet, setHasSheet] = useState(false);
  useEffect(guardRepeatPresses, []);

  return (
    <>
      {isOpen && (
        <button type="button" onClick={() => setIsOpen(false)}>
          Fermer
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          onKey?.();
          onEvent?.();
        }}
        onPointerDown={onEvent}
        onMouseDown={onEvent}
        onMouseUp={onEvent}
        onDoubleClick={onEvent}
      >
        1
      </button>
      <button type="button" onClick={() => setIsCopied(true)}>
        {isCopied ? <span key="done">Copié</span> : <span key="copy">Copier</span>}
      </button>
      <a href="#depot">Dépôt</a>
      <button type="button" onClick={() => setHasSheet(true)}>
        Réglages
      </button>
      {hasSheet && (
        <dialog open onClick={() => setHasSheet(false)}>
          Son
        </dialog>
      )}
    </>
  );
}

/** Time of the event under test, in milliseconds. */
let now = 0;

/** Fields of an event of a pointer, by default the main button of a mouse. */
interface PointerFields {
  x?: number;
  detail?: number;
  button?: number;
  isPrimary?: boolean;
}

/** Dispatches an event of a pointer, and tells whether its default action goes on. */
const dispatch = (
  element: HTMLElement,
  type: string,
  { x = 100, detail = 1, button = 0, isPrimary = true }: PointerFields = {}
) => {
  const init = { bubbles: true, cancelable: true, clientX: x, clientY: 100, button };
  const event =
    type === 'pointerdown'
      ? new PointerEvent(type, { ...init, isPrimary })
      : new MouseEvent(type, { ...init, detail });
  Object.defineProperty(event, 'timeStamp', { value: now });

  return fireEvent(element, event);
};

/** Presses the element with a pointer, and tells whether the default action of its click goes on. */
const press = (element: HTMLElement, fields: PointerFields = {}) => {
  dispatch(element, 'pointerdown', fields);
  dispatch(element, 'mousedown', fields);
  dispatch(element, 'mouseup', fields);

  return dispatch(element, 'click', fields);
};

/** Whether the look of the pressed keys is held back. */
const isLookHeldBack = () => document.documentElement.hasAttribute(IGNORED_PRESS_ATTRIBUTE);

/** Renders the page and gives its elements. */
const setup = () => {
  now = 1000;
  const onKey = vi.fn();
  const onEvent = vi.fn();
  const { unmount } = render(<TestPage onKey={onKey} onEvent={onEvent} />);

  return {
    onKey,
    onEvent,
    unmount,
    closeButton: screen.getByRole('button', { name: 'Fermer' }),
    key: screen.getByRole('button', { name: '1' }),
    link: screen.getByRole('link', { name: 'Dépôt' })
  };
};

describe('guardRepeatPresses', () => {
  it('keeps the second press from the key and the link that the first one uncovered', () => {
    const { onKey, closeButton, key, link } = setup();
    press(closeButton);
    now += 170;

    expect(press(key)).toBe(false);
    expect(press(link)).toBe(false);
    expect(onKey).not.toHaveBeenCalled();
  });

  it.each(['mousedown', 'mouseup', 'click', 'dblclick'])(
    'stops the %s of an ignored press with its default action',
    type => {
      const { onEvent, closeButton, key } = setup();
      press(closeButton);
      now += 170;
      dispatch(key, 'pointerdown');

      expect(dispatch(key, type)).toBe(false);
      expect(onEvent).not.toHaveBeenCalled();
    }
  );

  it('keeps the start of an ignored press from the page, but lets it scroll', () => {
    const { onEvent, closeButton, key } = setup();
    press(closeButton);
    now += 170;

    expect(dispatch(key, 'pointerdown')).toBe(true);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('cancels the end of an ignored touch, which would light the key up', () => {
    const { closeButton, key } = setup();
    press(closeButton);

    expect(fireEvent.touchEnd(closeButton)).toBe(true);

    now += 170;
    dispatch(key, 'pointerdown');

    expect(fireEvent.touchEnd(key)).toBe(false);
  });

  it('leaves alone the end of an ignored touch that scrolled the page', () => {
    const { closeButton, key } = setup();
    press(closeButton);
    now += 170;
    dispatch(key, 'pointerdown');
    const touchEnd = new TouchEvent('touchend', { bubbles: true, cancelable: false });
    const preventDefault = vi.spyOn(touchEnd, 'preventDefault');
    fireEvent(key, touchEnd);

    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('judges a press once, as it starts, even when it lasts and slides away', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 499;
    dispatch(key, 'pointerdown');
    now += 2000;

    expect(dispatch(key, 'mousedown', { x: 300 })).toBe(false);
    expect(dispatch(key, 'click', { x: 300 })).toBe(false);
    expect(onKey).not.toHaveBeenCalled();
  });

  it('counts the delay from the click that closed the screen, after a long press', () => {
    const { onKey, closeButton, key } = setup();
    dispatch(closeButton, 'pointerdown');
    now += 2000;
    dispatch(closeButton, 'click');
    now += 170;
    press(key);

    expect(onKey).not.toHaveBeenCalled();
  });

  it('lets a press farther away through at once', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 150;

    expect(press(key, { x: 125 })).toBe(true);
    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('keeps the second press from the sheet that the first one opened, until the delay ends', () => {
    setup();
    // jsdom does no layout: without this, the button would seem off the page.
    const button = screen.getByRole('button', { name: 'Réglages' });
    vi.spyOn(button, 'getClientRects').mockReturnValue([new DOMRect()] as unknown as DOMRectList);
    press(button);
    const sheet = screen.getByRole('dialog');
    now += 350;

    expect(press(sheet)).toBe(false);
    expect(sheet).toBeInTheDocument();

    now += 150;
    press(sheet);

    expect(sheet).not.toBeInTheDocument();
  });

  it('does not restart the delay at an ignored press', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 499;
    press(key);

    expect(onKey).not.toHaveBeenCalled();

    now += 1;
    press(key);

    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('counts every quick press on a key that stays', () => {
    const { onKey, key } = setup();

    [0, 1, 2].forEach(() => {
      press(key);
      now += 60;
    });

    expect(onKey).toHaveBeenCalledTimes(3);
  });

  it('lets a button whose content changed answer again', () => {
    setup();
    press(screen.getByText('Copier'));
    now += 100;

    expect(press(screen.getByText('Copié'))).toBe(true);
  });

  it('never ignores a click of the keyboard, even during an ignored press', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 100;
    dispatch(key, 'pointerdown');

    expect(dispatch(key, 'click', { detail: 0 })).toBe(true);
    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('ignores nothing after a screen closed with the keyboard', () => {
    const { onKey, closeButton, key } = setup();
    dispatch(closeButton, 'click', { detail: 0 });
    now += 100;
    press(key);

    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('lets another button of the mouse through', () => {
    const { closeButton, key } = setup();
    press(closeButton);
    now += 170;
    dispatch(key, 'pointerdown', { button: 2 });

    expect(dispatch(key, 'mousedown', { button: 2 })).toBe(true);
  });

  it('keeps its answer when a second finger touches the page', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 170;
    dispatch(key, 'pointerdown');
    dispatch(key, 'pointerdown', { x: 300, isPrimary: false });
    dispatch(key, 'click');

    expect(onKey).not.toHaveBeenCalled();
  });

  it('holds back the look of the pressed keys from an ignored press to the next press', () => {
    const { closeButton, key } = setup();
    press(closeButton);

    expect(isLookHeldBack()).toBe(false);

    now += 170;
    press(key);

    expect(isLookHeldBack()).toBe(true);

    now += 1000;
    dispatch(key, 'pointerdown');

    expect(isLookHeldBack()).toBe(false);
  });

  it('gives the look of the pressed keys back to the keyboard', () => {
    const { closeButton, key } = setup();
    press(closeButton);
    now += 170;
    press(key);
    fireEvent.keyDown(key, { key: ' ' });

    expect(isLookHeldBack()).toBe(false);
  });

  it('stops listening to the page when asked, and marks it no more', () => {
    const { unmount, closeButton, key } = setup();
    press(closeButton);
    now += 170;
    press(key);
    unmount();

    expect(isLookHeldBack()).toBe(false);

    document.body.append(key);

    expect(press(key)).toBe(true);
    expect(isLookHeldBack()).toBe(false);
    key.remove();
  });
});
