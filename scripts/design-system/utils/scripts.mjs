import ts from 'typescript';
import { SVG_COLOR_ATTRIBUTES } from '../rules.mjs';
import {
  CSS_TEXT_NAME,
  JSX_SCRIPT_EXTENSION,
  SET_ATTRIBUTE_NAME,
  SET_PROPERTY_NAME,
  STYLE_NAME
} from './constants.mjs';
import { sortByIndex } from './positions.mjs';
import { isStyleObject, readName } from './script-nodes.mjs';
import { findInDeclarationList, findInStaticTexts, findInStyleValue } from './style-values.mjs';
import { findHardCodedColors, findHardCodedValues } from './values.mjs';

/**
 * @typedef {import('./values.mjs').HardCodedValue} HardCodedValue
 */

/**
 * Finds the values written by hand in the `style` attribute of a JSX element: in each property of
 * an object literal, or in a string.
 *
 * @param {{ initializer: ts.Node | undefined, sourceFile: ts.SourceFile }} params - Value of the
 * attribute and its file.
 * @returns {HardCodedValue[]} The values found.
 */
const findInStyleAttribute = ({ initializer, sourceFile }) => {
  if (!initializer) {
    return [];
  }

  const expression = ts.isJsxExpression(initializer) ? initializer.expression : initializer;
  const isObjectLiteral = expression !== undefined && ts.isObjectLiteralExpression(expression);

  if (!isObjectLiteral) {
    return findInDeclarationList({ node: expression ?? initializer, sourceFile });
  }

  return expression.properties.filter(ts.isPropertyAssignment).flatMap(property =>
    findInStyleValue({
      node: property.initializer,
      property: readName(property.name),
      sourceFile
    })
  );
};

/**
 * Finds the values written by hand in an attribute of a JSX element: its `style`, or a color
 * attribute of an SVG element, such as `fill`.
 *
 * @param {{ node: ts.JsxAttribute, sourceFile: ts.SourceFile }} params - The attribute and its
 * file.
 * @returns {HardCodedValue[]} The values found.
 */
const findInJsxAttribute = ({ node, sourceFile }) => {
  const name = readName(node.name);

  if (name === STYLE_NAME) {
    return findInStyleAttribute({ initializer: node.initializer, sourceFile });
  }

  if (SVG_COLOR_ATTRIBUTES.includes(name)) {
    return findInStaticTexts({ node: node.initializer, sourceFile, find: findHardCodedColors });
  }

  return [];
};

/**
 * Tells whether a node assigns a property of the inline style of an element,
 * `<element>.style.<property> = <value>`.
 *
 * @param {ts.Node} node - A node of the script.
 * @returns {node is ts.BinaryExpression & { left: ts.PropertyAccessExpression }} Whether it does.
 */
const isStylePropertyAssignment = node =>
  ts.isBinaryExpression(node) &&
  node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
  ts.isPropertyAccessExpression(node.left) &&
  isStyleObject(node.left.expression);

/**
 * Finds the values written by hand in an assignment to the inline style of an element: to one
 * property, or to the whole `cssText`.
 *
 * @param {{ node: ts.BinaryExpression & { left: ts.PropertyAccessExpression }, sourceFile:
 * ts.SourceFile }} params - The assignment and its file.
 * @returns {HardCodedValue[]} The values found.
 */
const findInStyleAssignment = ({ node, sourceFile }) => {
  const property = node.left.name.text;

  return property === CSS_TEXT_NAME
    ? findInDeclarationList({ node: node.right, sourceFile })
    : findInStyleValue({ node: node.right, property, sourceFile });
};

/**
 * Tells whether a node calls a method of an object, `<object>.<method>(…)`.
 *
 * @param {ts.Node} node - A node of the script.
 * @returns {node is ts.CallExpression & { expression: ts.PropertyAccessExpression }} Whether it
 * does.
 */
const isMethodCall = node =>
  ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression);

/**
 * Finds the values written by hand in a call that writes a style: `<element>.style.setProperty()`
 * with a value, or `<element>.setAttribute('style', …)` with a list of declarations.
 *
 * @param {{ node: ts.CallExpression & { expression: ts.PropertyAccessExpression }, sourceFile:
 * ts.SourceFile }} params - The call and its file.
 * @returns {HardCodedValue[]} The values found; none for another method.
 */
const findInStyleMethodCall = ({ node, sourceFile }) => {
  const method = node.expression.name.text;
  const [firstArgument, secondArgument] = node.arguments;
  const firstText =
    firstArgument !== undefined && ts.isStringLiteral(firstArgument) ? firstArgument.text : '';
  const isSetProperty = method === SET_PROPERTY_NAME && isStyleObject(node.expression.expression);
  const isSetStyleAttribute = method === SET_ATTRIBUTE_NAME && firstText === STYLE_NAME;

  if (isSetProperty) {
    return findInStaticTexts({
      node: secondArgument,
      sourceFile,
      find: text => findHardCodedValues({ value: text, property: firstText })
    });
  }

  if (isSetStyleAttribute) {
    return findInDeclarationList({ node: secondArgument, sourceFile });
  }

  return [];
};

/**
 * Finds the values written by hand in one node of a script, without its children.
 *
 * @param {{ node: ts.Node, sourceFile: ts.SourceFile }} params - The node and its file.
 * @returns {HardCodedValue[]} The values found.
 */
const findInNode = ({ node, sourceFile }) => {
  if (ts.isJsxAttribute(node)) {
    return findInJsxAttribute({ node, sourceFile });
  }

  if (isStylePropertyAssignment(node)) {
    return findInStyleAssignment({ node, sourceFile });
  }

  if (isMethodCall(node)) {
    return findInStyleMethodCall({ node, sourceFile });
  }

  return [];
};

/**
 * Finds the values written by hand in the inline styles of a TypeScript or TSX file: the `style`
 * attributes of JSX elements, the color attributes of SVG elements (`fill`, `stroke`…), and the
 * writes to `element.style` (a property, `cssText`, `setProperty()`) or to its `style` attribute.
 * Only static texts are read: a value computed at run time is not.
 *
 * @param {{ source: string, fileName: string }} params - Content of the file, and its name, whose
 * extension tells whether it holds JSX.
 * @returns {HardCodedValue[]} The values found, with their position in the file.
 * @example
 * const source = 'const a = <p style={{ width: 12 }} />;';
 *
 * findHardCodedValuesInScript({ source, fileName: 'a.tsx' });
 * // [{ index: 29, text: '12', reason: REASONS.pixelNumber }]
 */
export const findHardCodedValuesInScript = ({ source, fileName }) => {
  if (typeof source !== 'string') {
    return [];
  }

  const name = String(fileName);
  const scriptKind = name.endsWith(JSX_SCRIPT_EXTENSION) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const setParentNodes = true;
  const sourceFile = ts.createSourceFile(
    name,
    source,
    ts.ScriptTarget.Latest,
    setParentNodes,
    scriptKind
  );
  /** @type {HardCodedValue[]} */
  const found = [];

  /** @param {ts.Node} node - A node of the file, visited before its children. */
  const visit = node => {
    found.push(...findInNode({ node, sourceFile }));
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  return sortByIndex(found);
};
