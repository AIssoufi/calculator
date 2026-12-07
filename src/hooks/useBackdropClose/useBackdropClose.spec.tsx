import { fireEvent, render, screen } from '@testing-library/react';

import { useBackdropClose } from './useBackdropClose';

/** Props of {@link DialogProbe}. */
interface DialogProbeProps {
  /** Called once the dialog closes. */
  onClose: () => void;
}

/** A dialog that closes with a press on its backdrop. */
function DialogProbe({ onClose }: DialogProbeProps) {
  const handlers = useBackdropClose({ onClose });

  return (
    <dialog open aria-label="Probe" {...handlers}>
      <p>Content</p>
    </dialog>
  );
}

/** A place of the pointer in the window. */
interface Point {
  /** Horizontal place, in CSS pixels. */
  clientX: number;
  /** Vertical place, in CSS pixels. */
  clientY: number;
}

/** A place inside the box of the dialog. */
const INSIDE: Point = { clientX: 300, clientY: 300 };

/** A place on the backdrop, left of the box of the dialog. */
const BACKDROP: Point = { clientX: 20, clientY: 300 };

/** Renders the probe, its box laid out as on the Share capture, which jsdom does not do. */
const renderProbe = () => {
  const onClose = vi.fn();

  render(<DialogProbe onClose={onClose} />);
  const dialog = screen.getByRole('dialog', { name: 'Probe' });

  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 80, y: 54, width: 560, height: 532 })
  );

  return { dialog, content: screen.getByText('Content'), onClose };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBackdropClose', () => {
  it('closes the dialog after a press that starts and ends on the backdrop', () => {
    const { dialog, onClose } = renderProbe();

    fireEvent.pointerDown(dialog, BACKDROP);
    fireEvent.click(dialog, BACKDROP);

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps it open after a press that starts inside and ends on the backdrop', () => {
    const { dialog, onClose } = renderProbe();

    fireEvent.pointerDown(dialog, INSIDE);
    fireEvent.click(dialog, BACKDROP);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps it open after a press that starts on the backdrop and ends inside', () => {
    const { dialog, onClose } = renderProbe();

    fireEvent.pointerDown(dialog, BACKDROP);
    fireEvent.click(dialog, INSIDE);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps it open after a press on its content', () => {
    const { content, onClose } = renderProbe();

    fireEvent.pointerDown(content, BACKDROP);
    fireEvent.click(content, BACKDROP);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('forgets a press on the backdrop once its click is handled', () => {
    const { dialog, onClose } = renderProbe();

    fireEvent.pointerDown(dialog, BACKDROP);
    fireEvent.click(dialog, INSIDE);
    fireEvent.click(dialog, BACKDROP);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes nothing for a click without a press, as the keyboard gives', () => {
    const { dialog, onClose } = renderProbe();

    fireEvent.click(dialog, BACKDROP);

    expect(onClose).not.toHaveBeenCalled();
  });
});
