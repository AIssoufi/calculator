/** A `<meta>` tag of the page. */
export const META_TAG_PATTERN = /<meta\b[^>]*>/gi;

/** The `content` attribute of a `<meta>` tag. */
export const CONTENT_ATTRIBUTE_PATTERN = /\scontent\s*=\s*"[^"]*"/i;

/** Where the page ends its head, before which the missing tags go. */
export const HEAD_END_TAG = '</head>';

/** What a line holds before `</head>` when the tag starts its line: its indentation alone. */
export const LINE_INDENT_PATTERN = /^[ \t]*$/;

/** Indentation of a child of the head past that of `</head>`, as `index.html` writes it. */
export const CHILD_INDENT = '  ';

/** Characters that an attribute of HTML escapes, and their entities. */
export const HTML_ATTRIBUTE_ESCAPES: Readonly<Record<string, string>> = Object.freeze({
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;'
});

/** The characters of {@link HTML_ATTRIBUTE_ESCAPES}. */
export const HTML_ATTRIBUTE_ESCAPE_PATTERN = /[&"<>]/g;

/** What a tag of the preview of a shared link takes from it. */
export type PreviewField = 'title' | 'pageUrl';

/** A `<meta>` tag that the preview of a shared link sets. */
export interface PreviewTag {
  /** The attribute that names the tag: `property` for Open Graph, `name` for X. */
  attribute: 'property' | 'name';
  /** The name of the tag, such as `og:title`. */
  name: string;
  /** What the tag takes from the preview. */
  field: PreviewField;
}

/**
 * The tags that the page of a shared link gets, without JavaScript, so that its preview shows its
 * calculation: its title, for Open Graph and for X, and its address in `og:url`, which Facebook
 * reads the tags of. The canonical link keeps the root, and every other tag keeps the card of the
 * site, its image included: drawing an image of the calculation costs more CPU than the Workers
 * Free plan gives a request (CALC-219).
 */
export const PREVIEW_TAGS: readonly PreviewTag[] = Object.freeze([
  { attribute: 'property', name: 'og:url', field: 'pageUrl' },
  { attribute: 'property', name: 'og:title', field: 'title' },
  { attribute: 'name', name: 'twitter:title', field: 'title' }
]);
