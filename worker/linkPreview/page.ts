import { INDEX_PATH } from '../constants';
import { createSharedSearch, parseSharedLink } from '../../src/features/share/utils/link';
import { formatShareText } from '../../src/features/share/utils/shareText';
import {
  CHILD_INDENT,
  CONTENT_ATTRIBUTE_PATTERN,
  HEAD_END_TAG,
  HTML_ATTRIBUTE_ESCAPE_PATTERN,
  HTML_ATTRIBUTE_ESCAPES,
  LINE_INDENT_PATTERN,
  META_TAG_PATTERN,
  PREVIEW_TAGS,
  type PreviewField,
  type PreviewTag
} from './constants';

/** What the preview of a shared link shows. */
export interface LinkPreview extends Record<PreviewField, string> {
  /** The calculation as the screen writes it, such as « 1 250 × 12 % = 150 ». */
  title: string;
  /** The address of the link, its query written again as the app writes it. */
  pageUrl: string;
}

/**
 * Reads the calculation of a shared link from the address of a request, as the app reads it when
 * the link opens, and gives what its preview shows.
 *
 * @param url - Address of the request, such as `https://calculator.issoufi.fr/?c=1250x12%25&n=TVA`.
 * @returns The preview; `null` when the address holds no calculation that reads, too long or
 * outside the grammar of a link, or without a result: its page keeps the card of the site.
 */
export const getLinkPreview = (url: URL): LinkPreview | null => {
  const calculation = parseSharedLink(url.search);
  const terms = calculation?.recorded.expression;
  const search = calculation && createSharedSearch({ terms, note: calculation.recorded.note });

  if (!calculation || !search) {
    return null;
  }

  return {
    title: formatShareText({ terms, result: calculation.recorded.result }),
    pageUrl: new URL(`${INDEX_PATH}${search}`, url.origin).href
  };
};

/**
 * Escapes a text for an attribute of HTML between double quotes.
 *
 * @param text - Any text.
 * @returns The text, its `&`, `"`, `<` and `>` as entities.
 * @example escapeAttribute('a "b" & c') // 'a &quot;b&quot; &amp; c'
 */
export const escapeAttribute = (text: string): string =>
  text.replace(HTML_ATTRIBUTE_ESCAPE_PATTERN, character => HTML_ATTRIBUTE_ESCAPES[character]);

/** Parameters of {@link isPreviewTag}. */
interface IsPreviewTagParams {
  /** A `<meta>` tag of the page. */
  tag: string;
  /** The preview tag it may be. */
  previewTag: PreviewTag;
}

/** Tells whether a `<meta>` tag is a preview tag, by the value of its `property` or its `name`. */
const isPreviewTag = ({ tag, previewTag }: IsPreviewTagParams) =>
  new RegExp(`\\s${previewTag.attribute}\\s*=\\s*"${previewTag.name}"`, 'i').test(tag);

/** Parameters of {@link writeTag}. */
interface WriteTagParams {
  /** The preview tag. */
  previewTag: PreviewTag;
  /** Its value. */
  content: string;
}

/** Writes a `<meta>` tag of the preview, as `index.html` writes its tags. */
const writeTag = ({ previewTag: { attribute, name }, content }: WriteTagParams) =>
  `<meta ${attribute}="${name}" content="${escapeAttribute(content)}" />`;

/** Parameters of {@link writePreviewTags}. */
interface WritePreviewTagsParams {
  /** The page of the app, `index.html` as built. */
  html: string;
  /** What the preview of the shared link shows. */
  preview: LinkPreview;
}

/**
 * Gives the page of the app the tags of the preview of a shared link: each tag of
 * {@link PREVIEW_TAGS} that the page holds takes the value of the link, and each one it lacks goes
 * at the end of its head. Every other tag stays, the canonical link and the description included.
 *
 * @returns The page with the tags of the link; the page unchanged when it has no head.
 */
export const writePreviewTags = ({ html, preview }: WritePreviewTagsParams): string => {
  const foundTags = new Set<PreviewTag>();
  const page = html.replace(META_TAG_PATTERN, tag => {
    const previewTag = PREVIEW_TAGS.find(candidate => isPreviewTag({ tag, previewTag: candidate }));

    if (!previewTag) {
      return tag;
    }

    foundTags.add(previewTag);

    return tag.replace(
      CONTENT_ATTRIBUTE_PATTERN,
      ` content="${escapeAttribute(preview[previewTag.field])}"`
    );
  });
  const missingTags = PREVIEW_TAGS.filter(previewTag => !foundTags.has(previewTag));
  const headEnd = page.indexOf(HEAD_END_TAG);
  const hasAllTags = missingTags.length === 0;
  const hasHead = headEnd >= 0;

  if (hasAllTags || !hasHead) {
    return page;
  }

  // The tags go on their own lines, indented as the children of the head, when `</head>` starts
  // its line; otherwise right before it.
  const lineStart = page.lastIndexOf('\n', headEnd) + 1;
  const headIndent = page.slice(lineStart, headEnd);
  const isHeadEndOnItsLine = LINE_INDENT_PATTERN.test(headIndent);
  const insertAt = isHeadEndOnItsLine ? lineStart : headEnd;
  const tagIndent = isHeadEndOnItsLine ? `${headIndent}${CHILD_INDENT}` : '';
  const added = missingTags.map(
    previewTag => `${tagIndent}${writeTag({ previewTag, content: preview[previewTag.field] })}\n`
  );

  return `${page.slice(0, insertAt)}${added.join('')}${page.slice(insertAt)}`;
};
