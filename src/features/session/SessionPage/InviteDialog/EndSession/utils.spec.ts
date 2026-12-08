import { getEndWarning } from './utils';

describe('getEndWarning', () => {
  it('names the only guest in the singular', () => {
    expect(getEndWarning(['Sarah'])).toBe(
      'Sarah verra « Cette session est terminée ». Les calculs restent dans votre historique.'
    );
  });

  it('names the guests in the plural, as French lists them', () => {
    expect(getEndWarning(['Sarah', 'Karim'])).toBe(
      'Sarah et Karim verront « Cette session est terminée ». Les calculs restent dans votre historique.'
    );
    expect(getEndWarning(['Sarah', 'Karim', 'Léo'])).toMatch(/^Sarah, Karim et Léo verront /);
  });

  it('says only what happens to the calculations without guests', () => {
    expect(getEndWarning([])).toBe('Les calculs restent dans votre historique.');
  });
});
