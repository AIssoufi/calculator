import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useInviteFocusHandoff } from './useInviteFocusHandoff';

/** Props of {@link Header}. */
interface HeaderProps {
  /** Whether the session runs, which puts « Inviter » in place of « Calculer à plusieurs ». */
  isRunning?: boolean;
  /** Whether « Inviter » shows once the session runs. @default true */
  hasInvite?: boolean;
}

/** A header whose « Calculer à plusieurs » gives way to « Inviter » once the session runs. */
function Header({ isRunning = false, hasInvite = true }: HeaderProps) {
  const trackStartButton = useInviteFocusHandoff();
  const runningTools = hasInvite && (
    <button key="invite" type="button" className="invite-button">
      Inviter
    </button>
  );

  return (
    <>
      {isRunning ? (
        runningTools
      ) : (
        <button key="start" ref={trackStartButton} type="button" className="invite-button">
          Calculer à plusieurs
        </button>
      )}
      <button type="button">Historique</button>
    </>
  );
}

describe('useInviteFocusHandoff', () => {
  it('hands the focus of « Calculer à plusieurs » to « Inviter », which takes its place', () => {
    const { rerender } = render(<Header />);

    screen.getByRole('button', { name: 'Calculer à plusieurs' }).focus();
    rerender(<Header isRunning />);

    expect(screen.getByRole('button', { name: 'Inviter' })).toHaveFocus();
  });

  it('leaves the focus that « Calculer à plusieurs » did not hold where it is', () => {
    const { rerender } = render(<Header />);
    const history = screen.getByRole('button', { name: 'Historique' });

    history.focus();
    rerender(<Header isRunning />);

    expect(history).toHaveFocus();
  });

  it('takes the focus back only once, as the button leaves', () => {
    const { rerender } = render(<Header />);

    screen.getByRole('button', { name: 'Calculer à plusieurs' }).focus();
    rerender(<Header isRunning />);

    const history = screen.getByRole('button', { name: 'Historique' });

    history.focus();
    rerender(<Header isRunning />);

    expect(history).toHaveFocus();
  });

  it('keeps the focus while « Calculer à plusieurs » stays', () => {
    const { rerender } = render(<Header />);
    const start = screen.getByRole('button', { name: 'Calculer à plusieurs' });

    start.focus();
    rerender(<Header />);

    expect(start).toHaveFocus();
  });

  it('leaves the focus on the page when no button that opens Inviter takes the place', () => {
    const { rerender } = render(<Header />);

    screen.getByRole('button', { name: 'Calculer à plusieurs' }).focus();
    rerender(<Header isRunning hasInvite={false} />);

    expect(document.body).toHaveFocus();
  });

  it('goes with the page without a failure, the focus on « Calculer à plusieurs »', () => {
    const { unmount } = render(<Header />);

    screen.getByRole('button', { name: 'Calculer à plusieurs' }).focus();

    expect(unmount).not.toThrow();
  });
});
