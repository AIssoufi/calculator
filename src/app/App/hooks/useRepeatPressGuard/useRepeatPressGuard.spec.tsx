import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

import { useRepeatPressGuard } from './useRepeatPressGuard';

/** Props of {@link TestPage}. */
interface TestPageProps {
  /** Called at each press on the key. */
  onKey?: () => void;
}

/** A page with a key and a link, under a screen that its button closes. */
function TestPage({ onKey }: TestPageProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  useRepeatPressGuard();

  return (
    <>
      {isOpen && (
        <button type="button" onClick={() => setIsOpen(false)}>
          Fermer
        </button>
      )}
      <button type="button" onClick={onKey}>
        1
      </button>
      <button type="button" onClick={() => setIsCopied(true)}>
        {isCopied ? <span key="done">Copié</span> : <span key="copy">Copier</span>}
      </button>
      <a href="#depot">Dépôt</a>
    </>
  );
}

/** Time of the click under test, in milliseconds. */
let now = 0;

/** Presses the element with a pointer, and tells whether its default action goes on. */
const press = (element: HTMLElement, { x = 100, detail = 1 } = {}) => {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 100,
    detail
  });
  Object.defineProperty(event, 'timeStamp', { value: now });

  return fireEvent(element, event);
};

/** Renders the page and gives its elements. */
const setup = () => {
  now = 1000;
  const onKey = vi.fn();
  const { unmount } = render(<TestPage onKey={onKey} />);

  return {
    onKey,
    unmount,
    closeButton: screen.getByRole('button', { name: 'Fermer' }),
    key: screen.getByRole('button', { name: '1' }),
    link: screen.getByRole('link', { name: 'Dépôt' })
  };
};

describe('useRepeatPressGuard', () => {
  it('keeps the second press from the key and the link that the first one uncovered', () => {
    const { onKey, closeButton, key, link } = setup();
    press(closeButton);
    now += 170;

    expect(press(key)).toBe(false);
    expect(press(link)).toBe(false);
    expect(onKey).not.toHaveBeenCalled();
  });

  it('lets a press farther away through at once', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 150;

    expect(press(key, { x: 125 })).toBe(true);
    expect(onKey).toHaveBeenCalledTimes(1);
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

  it('never ignores a click of the keyboard', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton);
    now += 100;

    expect(press(key, { detail: 0 })).toBe(true);
    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('ignores nothing after a screen closed with the keyboard', () => {
    const { onKey, closeButton, key } = setup();
    press(closeButton, { detail: 0 });
    now += 100;
    press(key);

    expect(onKey).toHaveBeenCalledTimes(1);
  });

  it('takes the focus off the key of an ignored press, which a browser gives it', () => {
    const { closeButton, key } = setup();
    press(closeButton);
    now += 170;
    key.focus();
    press(key);

    expect(document.body).toHaveFocus();
  });

  it('stops listening to the page once unmounted', () => {
    const addListener = vi.spyOn(document, 'addEventListener');
    const removeListener = vi.spyOn(document, 'removeEventListener');
    const { unmount } = setup();
    const guard = addListener.mock.calls.find(([type]) => type === 'click')?.[1];

    unmount();

    expect(guard).toEqual(expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('click', guard, true);
    addListener.mockRestore();
    removeListener.mockRestore();
  });
});
