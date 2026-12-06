// Reads the values written by hand in the style values of a script: the static texts of one
// property, and the lists of declarations that a script writes as a whole.
import { REASONS, UNITLESS_PROPERTIES } from '../rules.mjs';
import { CUSTOM_PROPERTY_PREFIX, UPPER_CASE_PATTERN } from './constants.mjs';
import { findHardCodedValuesInCss } from './css.mjs';
import { offsetValues } from './positions.mjs';
import { collectNonZeroNumbers, collectStaticTexts } from './script-nodes.mjs';
import { findHardCodedValues } from './values.mjs';

/**
 * @typedef {import('./values.mjs').HardCodedValue} HardCodedValue
 */

/**
 * Writes a property of a React or DOM style object as CSS does, `backgroundColor` as
 * `background-color`; a custom property keeps its name.
 *
 * @param {string} name - Name of the property.
 * @returns {string} Its CSS name.
 */
export const toCssPropertyName = name =>
  name.startsWith(CUSTOM_PROPERTY_PREFIX)
    ? name
    : name.replace(UPPER_CASE_PATTERN, letter => `-${letter.toLowerCase()}`);

/**
 * Finds values in the static texts of an expression, with their position in the file.
 *
 * @param {{ node: ts.Node | undefined, sourceFile: ts.SourceFile, find: (text: string) =>
 * HardCodedValue[] }} params - The expression, its file, and the finder to run on each text.
 * @returns {HardCodedValue[]} The values found.
 */
export const findInStaticTexts = ({ node, sourceFile, find }) =>
  collectStaticTexts({ node, sourceFile }).flatMap(({ text, start }) =>
    offsetValues({ values: find(text), offset: start })
  );

/**
 * Finds the values written by hand in the static texts of the value of one style property.
 *
 * @param {{ node: ts.Node, property: string, sourceFile: ts.SourceFile }} params - The value, the
 * name of its property as the code writes it, and its file.
 * @returns {HardCodedValue[]} The values found, and the numbers that React writes in px.
 */
export const findInStyleValue = ({ node, property, sourceFile }) => {
  const cssProperty = toCssPropertyName(property);
  const isLengthProperty =
    property !== '' &&
    !property.startsWith(CUSTOM_PROPERTY_PREFIX) &&
    !UNITLESS_PROPERTIES.includes(property);
  const fromTexts = findInStaticTexts({
    node,
    sourceFile,
    find: text => findHardCodedValues({ value: text, property: cssProperty })
  });
  const fromNumbers = isLengthProperty
    ? collectNonZeroNumbers(node).map(number => ({
        index: number.getStart(sourceFile),
        text: number.getText(sourceFile),
        reason: REASONS.pixelNumber
      }))
    : [];

  return [...fromTexts, ...fromNumbers];
};

/**
 * Finds the values written by hand in a list of declarations held by a script, such as the value
 * of `cssText`.
 *
 * @param {{ node: ts.Node | undefined, sourceFile: ts.SourceFile }} params - The expression and
 * its file.
 * @returns {HardCodedValue[]} The values found.
 */
export const findInDeclarationList = ({ node, sourceFile }) =>
  findInStaticTexts({
    node,
    sourceFile,
    find: text => findHardCodedValuesInCss({ css: text, breakpoints: [] })
  });
