import { describe, expect, it } from 'vitest';

import { formatRetryTime, getErrorContent } from './utils';

/** One o'clock tonight, in the time of the device. */
const ONE_AM = new Date(2026, 11, 9, 1, 0).getTime();

describe('formatRetryTime', () => {
  it('writes hours and minutes on two digits', () => {
    expect(formatRetryTime(ONE_AM)).toBe('01:00');
  });

  it('writes the afternoon on 24 hours', () => {
    expect(formatRetryTime(new Date(2026, 11, 9, 17, 5).getTime())).toBe('17:05');
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, 9e15])('gives null for %s', time => {
    expect(formatRetryTime(time)).toBeNull();
  });
});

describe('getErrorContent', () => {
  it('says that the session does not exist', () => {
    expect(getErrorContent({ reason: 'unknown', hostName: null, retryAt: null })).toEqual({
      title: 'Cette session n’existe plus',
      text: 'Le lien est peut-être incomplet, ou la session est terminée depuis longtemps. Demandez un nouveau lien à la personne qui vous a invité.',
      primary: { label: 'Ouvrir la calculatrice', kind: 'solo' },
      secondary: { label: 'Voir mon historique', kind: 'history' }
    });
  });

  it('says that the session is full, and offers to try again', () => {
    expect(getErrorContent({ reason: 'full', hostName: 'Adam', retryAt: null })).toEqual({
      title: 'La session est complète',
      text: 'Quatre personnes calculent déjà ensemble. Réessayez quand une place se libère, ou calculez seul en attendant.',
      primary: { label: 'Réessayer', kind: 'retry' },
      secondary: { label: 'Calculer seul en attendant', kind: 'solo' }
    });
  });

  it('names the host who ended the session', () => {
    expect(getErrorContent({ reason: 'ended', hostName: 'Adam', retryAt: null })).toMatchObject({
      title: 'Cette session est terminée',
      text: "Adam a terminé la session. Les calculs faits ensemble restent dans l'historique de chaque personne.",
      primary: { kind: 'solo' },
      secondary: { kind: 'history' }
    });
  });

  it('says « L’hôte » for an ended session whose host is not known', () => {
    expect(getErrorContent({ reason: 'ended', hostName: null, retryAt: null }).text).toBe(
      "L'hôte a terminé la session. Les calculs faits ensemble restent dans l'historique de chaque personne."
    );
  });

  it('says that the session closed after 30 minutes', () => {
    expect(getErrorContent({ reason: 'inactive', hostName: 'Adam', retryAt: null })).toMatchObject({
      title: 'Cette session s’est fermée',
      text: "Personne n'a calculé pendant 30 minutes. Les calculs faits ensemble restent dans votre historique."
    });
  });

  it('names the host who removed the participant', () => {
    expect(getErrorContent({ reason: 'removed', hostName: 'Adam', retryAt: null })).toMatchObject({
      title: 'Adam vous a retiré de la session',
      text: 'Vous ne voyez plus la calculatrice partagée. Vos calculs faits ensemble restent dans votre historique.'
    });
  });

  it('says « Vous avez été retiré » without the host', () => {
    expect(getErrorContent({ reason: 'removed', hostName: null, retryAt: null }).title).toBe(
      'Vous avez été retiré de la session'
    );
  });

  it('offers to open the link again after a minute away', () => {
    expect(getErrorContent({ reason: 'disconnected', hostName: null, retryAt: null })).toEqual({
      title: 'Vous avez été déconnecté de la session',
      text: "La connexion n'est pas revenue dans la minute. Si la session continue, rouvrez le lien d'invitation.",
      primary: { label: 'Rouvrir le lien', kind: 'retry' },
      secondary: { label: 'Calculer seul', kind: 'solo' }
    });
  });

  it('says when the sessions come back', () => {
    expect(getErrorContent({ reason: 'unavailable', hostName: null, retryAt: ONE_AM })).toEqual({
      title: 'Les sessions sont indisponibles pour le moment',
      text: 'Le service des sessions a atteint sa limite du jour. Elles reviennent à 01:00. La calculatrice fonctionne seule en attendant.',
      primary: { label: 'Calculer seul', kind: 'solo' },
      secondary: { label: 'Réessayer', kind: 'retry' }
    });
  });

  it.each([
    ['no time', null],
    ['a time that is no date', Number.NaN]
  ])('says the service does not answer, with %s', (_, retryAt) => {
    expect(getErrorContent({ reason: 'unavailable', hostName: null, retryAt }).text).toBe(
      'Le service des sessions ne répond pas. Réessayez dans quelques minutes. La calculatrice fonctionne seule en attendant.'
    );
  });

  it('says that the session does not exist for an unknown reason', () => {
    expect(getErrorContent({ reason: 'bored' as never, hostName: null, retryAt: null }).title).toBe(
      'Cette session n’existe plus'
    );
  });
});
