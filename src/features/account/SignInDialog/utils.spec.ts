import { describeSignInFailure, getContinueLabel } from './utils';

describe('describeSignInFailure', () => {
  it('names the service that refused, as the SignIn mockup writes it', () => {
    expect(describeSignInFailure('github')).toBe(
      "La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
    expect(describeSignInFailure('google')).toBe(
      "La connexion avec Google n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
  });
});

describe('getContinueLabel', () => {
  it('names the button of each service', () => {
    expect(getContinueLabel('google')).toBe('Continuer avec Google');
    expect(getContinueLabel('github')).toBe('Continuer avec GitHub');
  });
});
