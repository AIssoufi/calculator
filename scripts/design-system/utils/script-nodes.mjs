// Reads the static parts of the nodes of a TypeScript syntax tree: the texts and the numbers that
// an expression always evaluates to, and the names of properties and attributes.
import ts from 'typescript';
import { QUOTE_LENGTH, STYLE_NAME } from './constants.mjs';

/**
 * A static part of a script, with its position in the file.
 *
 * @typedef {object} StaticText
 * @property {string} text - The text of a string literal, or of a static part of a template.
 * @property {number} start - Position of that text in the file.
 */

/**
 * Gives the static texts that an expression evaluates to: a string, the static parts of a
 * template, and those of both branches of a condition or a fallback. Other expressions, such as a
 * variable, give none.
 *
 * @param {{ node: ts.Node | undefined, sourceFile: ts.SourceFile }} params - The expression and
 * its file.
 * @returns {StaticText[]} Its static texts.
 * @example
 * // The initializer of `const a = isOn ? '#fff' : 'red';`:
 * collectStaticTexts({ node: initializer, sourceFile });
 * // [{ text: '#fff', start: 18 }, { text: 'red', start: 27 }]
 */
export const collectStaticTexts = ({ node, sourceFile }) => {
  if (!node) {
    return [];
  }

  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return [{ text: node.text, start: node.getStart(sourceFile) + QUOTE_LENGTH }];
  }

  if (ts.isTemplateExpression(node)) {
    return [node.head, ...node.templateSpans.map(span => span.literal)].map(part => ({
      text: part.text,
      start: part.getStart(sourceFile) + QUOTE_LENGTH
    }));
  }

  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) {
    return collectStaticTexts({ node: node.expression, sourceFile });
  }

  if (ts.isConditionalExpression(node)) {
    return [node.whenTrue, node.whenFalse].flatMap(branch =>
      collectStaticTexts({ node: branch, sourceFile })
    );
  }

  if (ts.isBinaryExpression(node)) {
    return [node.left, node.right].flatMap(side => collectStaticTexts({ node: side, sourceFile }));
  }

  return [];
};

/**
 * Tells whether an expression is a negative number written as such, `-12`.
 *
 * @param {ts.Node} node - The expression.
 */
const isNegativeNumber = node =>
  ts.isPrefixUnaryExpression(node) &&
  node.operator === ts.SyntaxKind.MinusToken &&
  ts.isNumericLiteral(node.operand);

/**
 * Gives the numbers, other than zero, that an expression evaluates to: a number, a negative one,
 * or those of both branches of a condition.
 *
 * @param {ts.Node | undefined} node - The expression.
 * @returns {ts.Node[]} The literals of these numbers.
 */
export const collectNonZeroNumbers = node => {
  if (!node) {
    return [];
  }

  if (ts.isNumericLiteral(node)) {
    return Number(node.text) === 0 ? [] : [node];
  }

  if (isNegativeNumber(node)) {
    return collectNonZeroNumbers(node.operand).length > 0 ? [node] : [];
  }

  if (ts.isParenthesizedExpression(node)) {
    return collectNonZeroNumbers(node.expression);
  }

  if (ts.isConditionalExpression(node)) {
    return [...collectNonZeroNumbers(node.whenTrue), ...collectNonZeroNumbers(node.whenFalse)];
  }

  return [];
};

/**
 * Gives the name of a property of an object literal or of an access, when it is written out.
 *
 * @param {ts.Node | undefined} name - The name node.
 * @returns {string} The name, or an empty text for a computed or missing one.
 */
export const readName = name => {
  const hasStaticName =
    name !== undefined &&
    (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isPrivateIdentifier(name));

  return hasStaticName ? name.text : '';
};

/**
 * Tells whether an expression is the inline style of a DOM element, `<element>.style`.
 *
 * @param {ts.Node | undefined} node - The expression.
 * @returns {boolean} `false` for any other expression, or none.
 */
export const isStyleObject = node =>
  node !== undefined && ts.isPropertyAccessExpression(node) && node.name.text === STYLE_NAME;
