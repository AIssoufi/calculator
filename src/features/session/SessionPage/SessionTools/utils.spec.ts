import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import { getPresenceLabel, listYouLast } from './utils';

const SARAH = buildParticipant();

describe('listYouLast', () => {
  it('puts this browser last, the others in order of arrival', () => {
    expect(listYouLast({ participants: [HOST, OWN, SARAH], you: OWN.id })).toEqual([
      HOST,
      SARAH,
      OWN
    ]);
  });

  it('keeps the order when this browser is not known', () => {
    expect(listYouLast({ participants: [HOST, SARAH], you: null })).toEqual([HOST, SARAH]);
  });

  it('gives an empty list for no participant', () => {
    expect(listYouLast({ participants: [], you: OWN.id })).toEqual([]);
  });
});

describe('getPresenceLabel', () => {
  it('names the others, then « vous », as the Collab mockup does', () => {
    expect(getPresenceLabel({ participants: [HOST, SARAH], you: HOST.id })).toBe(
      'Participants : Sarah, vous'
    );
    expect(getPresenceLabel({ participants: [HOST, OWN, SARAH], you: OWN.id })).toBe(
      'Participants : Adam, Sarah, vous'
    );
  });

  it('names everyone when this browser is not known, and no one without a participant', () => {
    expect(getPresenceLabel({ participants: [HOST], you: null })).toBe('Participants : Adam');
    expect(getPresenceLabel({ participants: [], you: null })).toBe('Participants :');
  });
});
