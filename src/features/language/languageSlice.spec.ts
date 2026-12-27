import reducer, {
  chooseLanguage,
  languageShown,
  languageSlice,
  selectLanguage
} from './languageSlice';

describe('languageSlice', () => {
  it('opens in French, the language of the first script', () => {
    expect(selectLanguage({ language: languageSlice.getInitialState() })).toBe('fr');
  });

  it('holds the language that the page shows', () => {
    const english = reducer(undefined, languageShown('en'));

    expect(selectLanguage({ language: english })).toBe('en');
    expect(selectLanguage({ language: reducer(english, languageShown('fr')) })).toBe('fr');
  });

  it('keeps the language shown at a choice, whose texts may still load', () => {
    const state = languageSlice.getInitialState();

    expect(reducer(state, chooseLanguage('en'))).toBe(state);
  });
});
