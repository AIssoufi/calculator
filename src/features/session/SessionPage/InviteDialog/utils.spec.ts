import {
  canWriteText,
  getInviteTexts,
  isFocusReturnTarget,
  isShareFailure,
  toDraftParticipants
} from './utils';

describe('getInviteTexts', () => {
  it('gives the host the sentences of the Invite mockup', () => {
    expect(getInviteTexts({ isHost: true, hostName: 'Adam' })).toEqual({
      description:
        'Toute personne qui a ce lien rejoint votre calculatrice. Elle voit votre curseur et vos calculs, vous voyez les siens.',
      footnote:
        "Le lien cesse de fonctionner dès que vous terminez la session. Personne n'a besoin de compte pour rejoindre."
    });
  });

  it('names the host for a guest, eliding before a vowel', () => {
    expect(getInviteTexts({ isHost: false, hostName: 'Adam' })).toEqual({
      description:
        "Toute personne qui a ce lien rejoint la calculatrice d'Adam. Elle voit votre curseur et vos calculs, vous voyez les siens.",
      footnote:
        "Le lien cesse de fonctionner dès qu'Adam termine la session. Personne n'a besoin de compte pour rejoindre."
    });
  });

  it.each([
    ['a consonant', 'Sarah', 'la calculatrice de Sarah', 'dès que Sarah termine'],
    ['an « h »', 'Hugo', "la calculatrice d'Hugo", "dès qu'Hugo termine"],
    ['an accented vowel', 'Élodie', "la calculatrice d'Élodie", "dès qu'Élodie termine"]
  ])('elides as French does before %s', (_, hostName, calculator, ender) => {
    const { description, footnote } = getInviteTexts({ isHost: false, hostName });

    expect(description).toContain(calculator);
    expect(footnote).toContain(ender);
  });

  it('speaks of the host without a name the page does not know', () => {
    const { description, footnote } = getInviteTexts({ isHost: false, hostName: null });

    expect(description).toContain('rejoint cette calculatrice.');
    expect(footnote).toContain("dès que l'hôte termine la session.");
  });
});

describe('isShareFailure', () => {
  it('says nothing of a share menu closed without sharing', () => {
    expect(isShareFailure(new DOMException('Share canceled', 'AbortError'))).toBe(false);
  });

  it.each([
    ['a refusal of the browser', new DOMException('Not allowed', 'NotAllowedError')],
    ['refused data', new TypeError('Invalid URL')],
    ['a text', 'failure'],
    ['nothing', undefined]
  ])('reports %s', (_, error) => {
    expect(isShareFailure(error)).toBe(true);
  });
});

describe('canWriteText', () => {
  it('accepts a clipboard that writes texts', () => {
    expect(canWriteText({ writeText: () => Promise.resolve() })).toBe(true);
  });

  it('refuses a clipboard without writeText, or no clipboard', () => {
    expect(canWriteText({})).toBe(false);
    expect(canWriteText(undefined)).toBe(false);
  });
});

describe('toDraftParticipants', () => {
  it('lists the host alone, in ink, with the first name being typed', () => {
    expect(toDraftParticipants('Adam')).toEqual([
      { id: 'draft-host', name: 'Adam', color: 'ink', isHost: true, isConnected: true }
    ]);
  });

  it('keeps an empty first name, whose avatar shows no initial', () => {
    expect(toDraftParticipants('')).toMatchObject([{ name: '', isHost: true }]);
  });
});

describe('isFocusReturnTarget', () => {
  it('takes a button of the page', () => {
    const button = document.createElement('button');

    document.body.append(button);

    expect(isFocusReturnTarget(button)).toBe(true);

    button.remove();
  });

  it('refuses the body, an element gone from the page and no element', () => {
    expect(isFocusReturnTarget(document.body)).toBe(false);
    expect(isFocusReturnTarget(document.createElement('button'))).toBe(false);
    expect(isFocusReturnTarget(null)).toBe(false);
  });

  it('refuses an element that is not an element of HTML', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

    document.body.append(svg);

    expect(isFocusReturnTarget(svg)).toBe(false);

    svg.remove();
  });
});
