import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCursorRelay } from './useCursorRelay';

/** The box of the body of the calculator in these tests: 400 × 600 at 100, 50. */
const BODY_BOX = { left: 100, top: 50, width: 400, height: 600, right: 500, bottom: 650 };

/** Fields of a pointer event that the hook reads. */
interface PointerFields {
  /** Kind of pointer. @default 'mouse' */
  pointerType?: string;
  /** Position in the window. */
  clientX?: number;
  /** Position in the window. */
  clientY?: number;
  /** Element the pointer goes to, for `pointerout`. */
  relatedTarget?: EventTarget | null;
}

/** Renders a body of the calculator with a key inside, and a footer outside it. */
const renderPage = () => {
  const body = document.createElement('section');
  const key = document.createElement('button');
  const footer = document.createElement('footer');

  body.className = 'e-calc';
  body.append(key);
  body.getBoundingClientRect = () => ({ ...BODY_BOX, x: 100, y: 50, toJSON: () => ({}) });
  document.body.append(body, footer);

  return { body, key, footer };
};

/** Dispatches a pointer event on an element, as jsdom has no `PointerEvent` to build one. */
const dispatchPointer = ({
  target,
  type,
  fields = {}
}: {
  target: EventTarget;
  type: string;
  fields?: PointerFields;
}) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: fields.clientX ?? 0,
    clientY: fields.clientY ?? 0
  });

  Object.defineProperty(event, 'pointerType', { value: fields.pointerType ?? 'mouse' });
  Object.defineProperty(event, 'relatedTarget', { value: fields.relatedTarget ?? null });
  target.dispatchEvent(event);
};

/** Sets whether the tab is hidden, and tells the page. */
const setTabHidden = (isHidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: isHidden ? 'hidden' : 'visible'
  });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('useCursorRelay', () => {
  afterEach(() => {
    document.body.replaceChildren();
    setTabHidden(false);
  });

  it('gives the point of a mouse over the calculator, in fractions of its body', () => {
    const { key } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    dispatchPointer({ target: key, type: 'pointermove', fields: { clientX: 300, clientY: 200 } });

    expect(onMove).toHaveBeenLastCalledWith({ x: 0.5, y: 0.25 });
  });

  it('gives the point of a pen too', () => {
    const { key } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    dispatchPointer({
      target: key,
      type: 'pointermove',
      fields: { pointerType: 'pen', clientX: 100, clientY: 50 }
    });

    expect(onMove).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('gives nothing for a finger, which does not hover', () => {
    const { key } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    dispatchPointer({
      target: key,
      type: 'pointermove',
      fields: { pointerType: 'touch', clientX: 300, clientY: 200 }
    });

    expect(onMove).not.toHaveBeenCalled();
  });

  it('gives null for a pointer that moves outside the calculator', () => {
    const { footer } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    dispatchPointer({
      target: footer,
      type: 'pointermove',
      fields: { clientX: 300, clientY: 700 }
    });

    expect(onMove).toHaveBeenLastCalledWith(null);
  });

  it('gives null when the pointer leaves the window, not when it goes to another element', () => {
    const { key, footer } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    dispatchPointer({ target: key, type: 'pointerout', fields: { relatedTarget: footer } });

    expect(onMove).not.toHaveBeenCalled();

    dispatchPointer({ target: key, type: 'pointerout', fields: { relatedTarget: null } });

    expect(onMove).toHaveBeenLastCalledWith(null);
  });

  it('gives null when the tab hides, nothing when it shows again', () => {
    renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: true, onMove }));
    setTabHidden(true);

    expect(onMove).toHaveBeenLastCalledWith(null);

    setTabHidden(false);

    expect(onMove).toHaveBeenCalledOnce();
  });

  it('follows nothing while disabled', () => {
    const { key } = renderPage();
    const onMove = vi.fn();

    renderHook(() => useCursorRelay({ isEnabled: false, onMove }));
    dispatchPointer({ target: key, type: 'pointermove', fields: { clientX: 300, clientY: 200 } });
    setTabHidden(true);

    expect(onMove).not.toHaveBeenCalled();
  });

  it('stops following once disabled, and once the component goes', () => {
    const { key } = renderPage();
    const onMove = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ isEnabled }) => useCursorRelay({ isEnabled, onMove }),
      { initialProps: { isEnabled: true } }
    );

    rerender({ isEnabled: false });
    dispatchPointer({ target: key, type: 'pointermove', fields: { clientX: 300, clientY: 200 } });

    expect(onMove).not.toHaveBeenCalled();

    rerender({ isEnabled: true });
    unmount();
    dispatchPointer({ target: key, type: 'pointermove', fields: { clientX: 300, clientY: 200 } });

    expect(onMove).not.toHaveBeenCalled();
  });

  it('calls the latest function it was given', () => {
    const { key } = renderPage();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onMove }) => useCursorRelay({ isEnabled: true, onMove }), {
      initialProps: { onMove: first }
    });

    rerender({ onMove: second });
    dispatchPointer({ target: key, type: 'pointermove', fields: { clientX: 300, clientY: 200 } });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
