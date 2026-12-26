import { chooseTexts } from '../../../../../language/language';
import type { HistoryAuthor } from '../../../../types';
import { AUTHOR_LABEL_SEPARATOR } from './constants';
import { ROW_AUTHOR_TEXTS } from './texts';

/** Parameters of {@link getAuthorName} and {@link getAuthorLabel}. */
export interface AuthorNameParams {
  /** Who pressed `=`, as the history keeps them. */
  author: HistoryAuthor;
  /** Their first name, while the session lives; `null` or missing once the page forgot it. */
  name?: string | null;
}

/**
 * Gives the name of who pressed `=` for a calculation of a shared session, which titles the avatar
 * of its row (mockup Collab, écart #269): « Vous » for the person of this browser, the first name
 * of another participant while the session lives, « Participant » and their initial otherwise.
 *
 * @returns The name.
 * @example
 * const sarah = { initial: 'S', color: 'peer-1', isSelf: false };
 * getAuthorName({ author: sarah, name: 'Sarah' }); // 'Sarah'
 * getAuthorName({ author: sarah }); // 'Participant S'
 * getAuthorName({ author: { ...sarah, isSelf: true } }); // 'Vous'
 */
export const getAuthorName = ({ author, name }: AuthorNameParams): string => {
  const { self, unnamedPrefix } = chooseTexts(ROW_AUTHOR_TEXTS);

  if (author.isSelf) {
    return self;
  }

  return name || `${unnamedPrefix}${author.initial}`;
};

/**
 * Gives what a screen reader says before a calculation of a shared session: the name of
 * {@link getAuthorName}, then a comma.
 *
 * @param params - The author and their first name, as {@link getAuthorName} takes them.
 * @returns The name, followed by a comma and a space.
 * @example
 * getAuthorLabel({ author: { initial: 'S', color: 'peer-1', isSelf: false } });
 * // 'Participant S, '
 */
export const getAuthorLabel = (params: AuthorNameParams): string =>
  `${getAuthorName(params)}${AUTHOR_LABEL_SEPARATOR}`;
