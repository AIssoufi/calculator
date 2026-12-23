import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { DemoLink } from './DemoLink';

describe('DemoLink', () => {
  it('opens the demonstration from the mouse and the keyboard', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<DemoLink onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'Voir une démonstration' }));
    await user.keyboard('{Enter}');

    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a handler', async () => {
    const user = userEvent.setup();
    render(<DemoLink />);

    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
