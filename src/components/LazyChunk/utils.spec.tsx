import { render, screen } from '@testing-library/react';

import { createRetryingLazy } from './utils';

function Loaded() {
  return <p>Historique</p>;
}

describe('createRetryingLazy', () => {
  it('loads the component the first time it renders, and only then', async () => {
    const load = vi.fn(() => Promise.resolve({ default: Loaded }));
    const { Component } = createRetryingLazy(load);

    expect(load).not.toHaveBeenCalled();

    render(<Component />);

    expect(await screen.findByText('Historique')).toBeInTheDocument();
    expect(load).toHaveBeenCalledOnce();
  });

  it('keeps the same component, which loads again after retry', async () => {
    const load = vi.fn(() => Promise.resolve({ default: Loaded }));
    const chunk = createRetryingLazy(load);
    const { Component } = chunk;

    const { unmount } = render(<Component />);
    await screen.findByText('Historique');
    unmount();
    chunk.retry();
    render(<chunk.Component />);

    expect(await screen.findByText('Historique')).toBeInTheDocument();
    expect(chunk.Component).toBe(Component);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
