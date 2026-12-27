import { useId } from 'react';

import './SegmentedSetting.css';

/** A segment of the control: a value of the setting and its label. */
export interface SegmentedSettingOption<Value extends string> {
  /** The value that the segment chooses. */
  value: Value;
  /** Label of the segment. */
  label: string;
  /** Language of the label, when it is not that of the page. */
  lang?: string;
}

/** What a press of a segment tells. */
interface SegmentChoice<Value extends string> {
  /** The value of the segment. */
  value: Value;
  /** The segment pressed. */
  segment: Element;
}

/** Props of {@link SegmentedSetting}. */
interface SegmentedSettingProps<Value extends string> {
  /** Title of the setting, which names the group of its segments. */
  title?: string;
  /** Description under the title, which describes the group; none by default. */
  description?: string;
  /** The segments, in order. @default [] */
  options?: readonly SegmentedSettingOption<Value>[];
  /** Value of the segment that shows pressed; none without one. */
  value?: Value;
  /** Called at each press of a segment, the pressed one included. */
  onChoose?: (choice: SegmentChoice<Value>) => void;
}

/**
 * Renders a setting of the Settings panel, as « Effets » in the Settings mockup: its title, its
 * description, then the `SegmentedControl` of the design system, a group of buttons with
 * `aria-pressed` named by the title and described by the description.
 *
 * @example
 * <SegmentedSetting title="Langue" options={LANGUAGE_OPTIONS} value="fr" onChoose={choose} />
 */
export function SegmentedSetting<Value extends string>({
  title = '',
  description = '',
  options = [],
  value,
  onChoose
}: SegmentedSettingProps<Value>) {
  const titleId = useId();
  const descriptionId = useId();
  const hasDescription = description !== '';

  return (
    <div className="segmented-setting">
      <div>
        <div id={titleId} className="segmented-setting__title">
          {title}
        </div>
        {hasDescription && (
          <p id={descriptionId} className="segmented-setting__description">
            {description}
          </p>
        )}
      </div>
      <div
        className="e-seg"
        role="group"
        aria-labelledby={titleId}
        aria-describedby={hasDescription ? descriptionId : undefined}
      >
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-pressed={option.value === value}
            onClick={event => onChoose?.({ value: option.value, segment: event.currentTarget })}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
