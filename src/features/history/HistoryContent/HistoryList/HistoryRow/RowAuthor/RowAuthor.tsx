import { Avatar } from '../../../../../../components/Avatar';
import type { HistoryAuthor } from '../../../../types';
import { getAuthorLabel, getAuthorName } from './utils';

/** Props of {@link RowAuthor}. */
interface RowAuthorProps {
  /** Who pressed `=` in a shared session; nothing renders without one. */
  author?: HistoryAuthor | null;
  /** Their first name, while the session lives; « Participant » and the initial without one. */
  name?: string | null;
}

/**
 * Renders who made a calculation of a shared session, before its expression in a row of the
 * history (mockup Collab): their initial on a small disc in their color, outlined for the person
 * of this browser, titled with their name, which screen readers hear before the expression:
 * « Vous », the first name while the session lives, or « Participant S » (écart #269).
 */
export function RowAuthor({ author, name = null }: RowAuthorProps) {
  if (!author) {
    return null;
  }

  return (
    <>
      <span aria-hidden="true" title={getAuthorName({ author, name })}>
        <Avatar name={author.initial} color={author.color} size="sm" isSelf={author.isSelf} />
      </span>
      <span className="visually-hidden">{getAuthorLabel({ author, name })}</span>
    </>
  );
}
