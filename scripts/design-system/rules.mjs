// The rules of the design system on the values of the styles (`docs/design/refonte-neon/
// design-system/README.md`): every color, size and duration comes from a token of tokens.css, with
// the exceptions that the README and the journal of ECARTS.md write down.

/** Why a value is refused, as the messages of the check say it. */
export const REASONS = Object.freeze({
  color: 'a color written by hand',
  length: 'a length written by hand',
  duration: 'a duration written by hand',
  breakpoint: 'a breakpoint other than those of the tokens',
  pixelNumber: 'a number, which React writes in px'
});

/** Units of lengths, longest first so that a unit is never read as the start of a longer one. */
export const LENGTH_UNITS = Object.freeze(
  // prettier-ignore
  [
    'cqmin', 'cqmax', 'vmin', 'vmax', 'svw', 'svh', 'lvw', 'lvh', 'dvw', 'dvh', 'cqw', 'cqh', 'cqi',
    'cqb', 'rem', 'cap', 'rlh', 'px', 'em', 'ex', 'ch', 'ic', 'lh', 'vw', 'vh', 'vi', 'vb', 'cm',
    'mm', 'in', 'pt', 'pc', 'q'
  ]
);

/** Units of durations. */
export const DURATION_UNITS = Object.freeze(['ms', 's']);

/** Units relative to the viewport, of which 100 is the whole of it. */
export const VIEWPORT_UNITS = Object.freeze(
  // prettier-ignore
  ['vw', 'vh', 'vi', 'vb', 'vmin', 'vmax', 'svw', 'svh', 'lvw', 'lvh', 'dvw', 'dvh']
);

/**
 * The whole viewport in a viewport unit, such as `100dvh`, which works as a percentage: allowed
 * like them (journal J29).
 */
export const WHOLE_VIEWPORT = 100;

/**
 * Hairlines of 1px, and rings and offsets of 2px, which the README allows by hand. They are
 * allowed in every property, negative too, since components.css also writes them in paddings,
 * borders and shadows (journal J28).
 */
export const ALLOWED_PIXEL_SIZES = Object.freeze([1, 2]);

/** The unit of {@link ALLOWED_PIXEL_SIZES}. */
export const PIXEL_UNIT = 'px';

/**
 * Values that the design system writes by hand without a token, allowed in one property each
 * (journal J2): the sheet takes 85 % of the height of the screen.
 */
export const ALLOWED_PROPERTY_VALUES = Object.freeze({ 'max-height': ['85vh'] });

/** Functions that write a color by hand; `color-mix()` is not one, since it mixes tokens. */
export const COLOR_FUNCTIONS = Object.freeze(
  // prettier-ignore
  ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color']
);

/**
 * The named colors of CSS Color 4, which write a color by hand as much as a hexadecimal one does.
 * `transparent`, `currentColor` and the system colors of forced colors mode are not among them.
 */
export const NAMED_COLORS = Object.freeze(
  // prettier-ignore
  [
    'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige', 'bisque', 'black',
    'blanchedalmond', 'blue', 'blueviolet', 'brown', 'burlywood', 'cadetblue', 'chartreuse',
    'chocolate', 'coral', 'cornflowerblue', 'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan',
    'darkgoldenrod', 'darkgray', 'darkgreen', 'darkgrey', 'darkkhaki', 'darkmagenta',
    'darkolivegreen', 'darkorange', 'darkorchid', 'darkred', 'darksalmon', 'darkseagreen',
    'darkslateblue', 'darkslategray', 'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink',
    'deepskyblue', 'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite', 'forestgreen',
    'fuchsia', 'gainsboro', 'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'greenyellow',
    'grey', 'honeydew', 'hotpink', 'indianred', 'indigo', 'ivory', 'khaki', 'lavender',
    'lavenderblush', 'lawngreen', 'lemonchiffon', 'lightblue', 'lightcoral', 'lightcyan',
    'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey', 'lightpink', 'lightsalmon',
    'lightseagreen', 'lightskyblue', 'lightslategray', 'lightslategrey', 'lightsteelblue',
    'lightyellow', 'lime', 'limegreen', 'linen', 'magenta', 'maroon', 'mediumaquamarine',
    'mediumblue', 'mediumorchid', 'mediumpurple', 'mediumseagreen', 'mediumslateblue',
    'mediumspringgreen', 'mediumturquoise', 'mediumvioletred', 'midnightblue', 'mintcream',
    'mistyrose', 'moccasin', 'navajowhite', 'navy', 'oldlace', 'olive', 'olivedrab', 'orange',
    'orangered', 'orchid', 'palegoldenrod', 'palegreen', 'paleturquoise', 'palevioletred',
    'papayawhip', 'peachpuff', 'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple',
    'red', 'rosybrown', 'royalblue', 'saddlebrown', 'salmon', 'sandybrown', 'seagreen', 'seashell',
    'sienna', 'silver', 'skyblue', 'slateblue', 'slategray', 'slategrey', 'snow', 'springgreen',
    'steelblue', 'tan', 'teal', 'thistle', 'tomato', 'turquoise', 'violet', 'wheat', 'white',
    'whitesmoke', 'yellow', 'yellowgreen'
  ]
);

/**
 * Properties of an inline style to which React adds no `px` when given a number: a number there
 * is not a length. The list is the one of React DOM (`isUnitlessNumber`), in camel case.
 */
export const UNITLESS_PROPERTIES = Object.freeze(
  // prettier-ignore
  [
    'animationIterationCount', 'aspectRatio', 'borderImageOutset', 'borderImageSlice',
    'borderImageWidth', 'boxFlex', 'boxFlexGroup', 'boxOrdinalGroup', 'columnCount', 'columns',
    'flex', 'flexGrow', 'flexPositive', 'flexShrink', 'flexNegative', 'flexOrder', 'gridArea',
    'gridRow', 'gridRowEnd', 'gridRowSpan', 'gridRowStart', 'gridColumn', 'gridColumnEnd',
    'gridColumnSpan', 'gridColumnStart', 'fontWeight', 'lineClamp', 'lineHeight', 'opacity',
    'order', 'orphans', 'scale', 'tabSize', 'widows', 'zIndex', 'zoom', 'fillOpacity',
    'floodOpacity', 'stopOpacity', 'strokeDasharray', 'strokeDashoffset', 'strokeMiterlimit',
    'strokeOpacity', 'strokeWidth'
  ]
);

/** Presentation attributes of SVG elements that take a color, in their JSX spelling. */
export const SVG_COLOR_ATTRIBUTES = Object.freeze(
  // prettier-ignore
  ['fill', 'stroke', 'color', 'stopColor', 'floodColor', 'lightingColor']
);

/** At-rules whose prelude holds media features, where only the breakpoints are allowed. */
export const MEDIA_AT_RULES = Object.freeze(['@media', '@container']);

/** At-rule whose prelude holds declarations to test, checked like values. */
export const SUPPORTS_AT_RULE = '@supports';
