import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import { SessionSummary } from './SessionSummary';

describe('SessionSummary', () => {
  it('gives the host the line of the Collab mockup', () => {
    render(<SessionSummary participants={[HOST, buildParticipant()]} you={HOST.id} />);

    expect(screen.getByText('Votre session · 2 participants')).toBeInTheDocument();
  });

  it('names the host for a guest', () => {
    render(<SessionSummary participants={[HOST, OWN]} you={OWN.id} />);

    expect(screen.getByText("Session d'Adam · 2 participants")).toBeInTheDocument();
  });

  it('speaks of a shared session with no participant, given no props', () => {
    render(<SessionSummary />);

    expect(screen.getByText('Session partagée · 0 participants')).toBeInTheDocument();
  });
});
