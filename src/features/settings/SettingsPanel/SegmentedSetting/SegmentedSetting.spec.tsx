import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SegmentedSetting } from './SegmentedSetting';

/** Segments of the tests, the second one in another language than the page. */
const OPTIONS = [
  { value: 'first', label: 'Premier' },
  { value: 'second', label: 'Second', lang: 'en' }
] as const;

describe('SegmentedSetting', () => {
  it('names the group of its segments by its title, and describes it', () => {
    render(<SegmentedSetting title="Réglage" description="À quoi il sert." options={OPTIONS} />);
    const group = screen.getByRole('group', { name: 'Réglage' });

    expect(group).toHaveClass('e-seg');
    expect(group).toHaveAccessibleDescription('À quoi il sert.');
    expect(screen.getAllByRole('button').map(segment => segment.textContent)).toEqual([
      'Premier',
      'Second'
    ]);
  });

  it('renders no empty description', () => {
    const { container } = render(<SegmentedSetting title="Réglage" options={OPTIONS} />);

    expect(container.querySelector('p')).toBeNull();
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-describedby');
  });

  it('presses the segment of its value alone', () => {
    render(<SegmentedSetting options={OPTIONS} value="second" />);

    expect(screen.getByRole('button', { name: 'Premier', pressed: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Second', pressed: true })).toBeInTheDocument();
  });

  it('declares the language of a label written in another one than the page', () => {
    render(<SegmentedSetting options={OPTIONS} />);

    expect(screen.getByRole('button', { name: 'Premier' })).not.toHaveAttribute('lang');
    expect(screen.getByRole('button', { name: 'Second' })).toHaveAttribute('lang', 'en');
  });

  it('tells each press with its value and its segment, the pressed one included', async () => {
    const onChoose = vi.fn();
    const user = userEvent.setup();
    render(<SegmentedSetting options={OPTIONS} value="first" onChoose={onChoose} />);
    const [first, second] = screen.getAllByRole('button');

    await user.click(first);
    await user.click(second);

    expect(onChoose.mock.calls).toEqual([
      [{ value: 'first', segment: first }],
      [{ value: 'second', segment: second }]
    ]);
  });

  it('renders nothing to press, and does not fail, without props', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SegmentedSetting />);

    expect(screen.queryByRole('button')).toBeNull();

    rerender(<SegmentedSetting options={OPTIONS} />);
    await user.click(screen.getByRole('button', { name: 'Premier' }));

    expect(screen.getByRole('button', { name: 'Premier' })).toBeInTheDocument();
  });
});
