import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { chooseTexts } from '../../../language/language';
import { chooseLanguage, selectLanguage } from '../../../language/languageSlice';
import { SegmentedSetting } from '../SegmentedSetting';
import { LANGUAGE_OPTIONS } from './constants';
import { LANGUAGE_CONTROL_TEXTS } from './texts';

/**
 * Renders the setting « Langue »: Français and English, the language that the page shows pressed. A
 * press turns the page to a language, which the store keeps for the next visit; the segment shows
 * pressed once the page speaks it. Must be rendered inside a react-redux `<Provider>`.
 */
export function LanguageControl() {
  const dispatch = useAppDispatch();
  const language = useAppSelector(selectLanguage);

  return (
    <SegmentedSetting
      title={chooseTexts(LANGUAGE_CONTROL_TEXTS).title}
      options={LANGUAGE_OPTIONS}
      value={language}
      onChoose={({ value }) => {
        dispatch(chooseLanguage(value));
      }}
    />
  );
}
