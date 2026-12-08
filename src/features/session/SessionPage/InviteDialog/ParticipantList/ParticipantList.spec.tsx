import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { HOST, OWN, buildParticipant } from '../../../client/testUtils';
import type { Participant } from '../../../types';
import { ParticipantList } from './ParticipantList';

const SARAH = buildParticipant();
const LEA = buildParticipant({ id: 'lea-id', name: 'Léa', color: 'peer-3' });

/** The rows of the list, in order. */
const getRows = () => screen.getAllByRole('listitem');

/** The list of the host, whose removals take the guests away, as the session would. */
function HostList({ initial }: { initial: readonly Participant[] }) {
  const [participants, setParticipants] = useState(initial);

  return (
    <ParticipantList
      participants={participants}
      you={HOST.id}
      canRemove
      onRemove={removed =>
        setParticipants(current => current.filter(participant => participant.id !== removed.id))
      }
    />
  );
}

describe('ParticipantList', () => {
  it('shows the caption, this browser first as « Vous », the roles and the free seats', () => {
    render(<ParticipantList participants={[HOST, OWN, SARAH]} you={OWN.id} guestRole="watch" />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Participants · 3 sur 4');
    expect(screen.getByRole('region')).toHaveAccessibleName('Participants · 3 sur 4');
    expect(getRows().map(row => row.textContent)).toEqual([
      'KVousPeut regarder',
      'AAdamHôte',
      'SSarahPeut regarder'
    ]);
    expect(screen.getByText('1 place libre')).toBeInTheDocument();
  });

  it('shows the initial of the first name it is given for this browser', () => {
    render(<ParticipantList participants={[HOST]} you={HOST.id} ownName="Zoé" />);

    expect(within(getRows()[0]).getByText('Z')).toBeInTheDocument();
  });

  it('gives the host « Retirer » on each guest, named after them, and none on themselves', async () => {
    const onRemove = vi.fn();

    render(
      <ParticipantList participants={[HOST, SARAH]} you={HOST.id} canRemove onRemove={onRemove} />
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Sarah' }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(SARAH);
  });

  it('removes nobody while « Retirer » is disabled', async () => {
    const onRemove = vi.fn();

    render(
      <ParticipantList
        participants={[HOST, SARAH]}
        you={HOST.id}
        canRemove
        isRemoveDisabled
        onRemove={onRemove}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Sarah' }));

    expect(screen.getByRole('button', { name: 'Retirer Sarah' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('gives the focus to the next « Retirer » once a guest is removed, then to the caption', async () => {
    render(<HostList initial={[HOST, SARAH, LEA]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Sarah' }));

    expect(screen.getByRole('button', { name: 'Retirer Léa' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Léa' }));

    expect(screen.getByRole('heading', { level: 3 })).toHaveFocus();
    expect(screen.getByText('3 places libres')).toBeInTheDocument();
  });

  it('gives the focus to the last « Retirer » once the last guest is removed', async () => {
    render(<HostList initial={[HOST, SARAH, LEA]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Léa' }));

    expect(screen.getByRole('button', { name: 'Retirer Sarah' })).toHaveFocus();
  });

  it('moves no focus when the list changes without a removal', () => {
    const { rerender } = render(<ParticipantList participants={[HOST]} you={HOST.id} canRemove />);

    rerender(<ParticipantList participants={[HOST, SARAH]} you={HOST.id} canRemove />);

    expect(document.body).toHaveFocus();
  });

  it('hides the free seats once the session is full', () => {
    render(<ParticipantList participants={[HOST, OWN, SARAH, LEA]} you={OWN.id} />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Participants · 4 sur 4');
    expect(screen.queryByText(/place/)).toBeNull();
  });

  it('shows an empty list with four free seats, given no props', () => {
    render(<ParticipantList />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByText('4 places libres')).toBeInTheDocument();
  });
});
