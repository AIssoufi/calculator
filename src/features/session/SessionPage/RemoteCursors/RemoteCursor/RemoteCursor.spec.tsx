import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RemoteCursor } from './RemoteCursor';
import { placeCursor, setWindowWidth } from './testUtils';

/** The cursor that a test rendered. */
const getCursor = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.e-cursor') as HTMLElement;

describe('RemoteCursor', () => {
  beforeEach(() => {
    setWindowWidth(320);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders without props, in ink at the top left corner', () => {
    const { container } = render(<RemoteCursor />);
    const cursor = getCursor(container);

    expect(cursor.className).toBe('e-cursor is-ink');
    expect(cursor.style.left).toBe('0%');
    expect(cursor.style.top).toBe('0%');
    expect(cursor.querySelector('.e-cursor__flag')).toHaveTextContent(/^$/);
  });

  it('draws the participant in their color, where their pointer is', () => {
    const { container } = render(
      <RemoteCursor name="Sarah" color="peer-2" position={{ x: 0.25, y: 0.5 }} />
    );
    const cursor = getCursor(container);

    expect(cursor.className).toBe('e-cursor is-peer-2');
    expect(cursor.style.left).toBe('25%');
    expect(cursor.style.top).toBe('50%');
    expect(cursor).toHaveTextContent(/^Sarah$/);
  });

  it('puts its label on the left near the right edge of the window, and back', () => {
    const { container, rerender } = render(<RemoteCursor name="Sarah" />);
    const cursor = getCursor(container);
    const place = placeCursor(cursor);

    place.left = 274;
    rerender(<RemoteCursor name="Sarah" position={{ x: 0.9, y: 0 }} />);
    expect(cursor).toHaveClass('is-flag-left');

    place.left = 60;
    rerender(<RemoteCursor name="Sarah" position={{ x: 0.1, y: 0 }} />);
    expect(cursor).not.toHaveClass('is-flag-left');
  });

  it('keeps the side of its label when « · inactif » joins the first name', () => {
    const { container, rerender } = render(<RemoteCursor name="Sarah" />);
    const cursor = getCursor(container);

    placeCursor(cursor).left = 170;
    rerender(<RemoteCursor name="Sarah" position={{ x: 0.5, y: 0 }} />);
    rerender(<RemoteCursor name="Sarah" position={{ x: 0.5, y: 0 }} isAway />);

    expect(cursor.className).toBe('e-cursor is-ink is-away');
    expect(cursor).toHaveTextContent('Sarah · inactif');
  });
});
