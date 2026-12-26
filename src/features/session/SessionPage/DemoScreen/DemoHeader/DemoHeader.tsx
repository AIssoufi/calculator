import { APP_TEXTS } from '../../../../../app/App/texts';
import { Avatar } from '../../../../../components/Avatar';
import { LogoMark } from '../../../../../components/LogoMark';
import { getTexts } from '../../../../language/language';
import { useFocusOnMount } from '../../hooks/useFocusOnMount';
import { DEMO_PEOPLE } from '../constants';
import { DEMO_TITLE, SHORT_DEMO_TITLE } from './constants';
import './DemoHeader.css';

/** Props of {@link DemoHeader}. */
interface DemoHeaderProps {
  /**
   * Identifier of the sentence of the first moment, which a screen reader reads with the title as
   * the demonstration opens. None by default.
   */
  describedBy?: string;
}

/**
 * Renders the header of the demonstration: the logo, the permanent pill that says that its people
 * are not real, which is the heading of the page and takes the focus as it opens, and the avatars
 * of the two people. A phone shows a shorter pill in place of the logo, whose full text screen
 * readers read. It holds no button: the way out is in the card of the guide.
 */
export function DemoHeader({ describedBy }: DemoHeaderProps) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>();

  return (
    <header className="demo-header">
      <div className="e-brand demo-header__brand">
        <LogoMark />
        <p className="e-logo">{getTexts(APP_TEXTS).title}</p>
      </div>
      <h1
        ref={titleRef}
        className="e-pill demo-header__title"
        tabIndex={-1}
        aria-describedby={describedBy}
      >
        <span className="demo-header__full">{DEMO_TITLE}</span>
        <span className="demo-header__short" aria-hidden="true">
          {SHORT_DEMO_TITLE}
        </span>
      </h1>
      <div className="e-presence demo-header__people" aria-hidden="true">
        {DEMO_PEOPLE.map(({ id, name, color }) => (
          <Avatar key={id} name={name} color={color} />
        ))}
      </div>
    </header>
  );
}
