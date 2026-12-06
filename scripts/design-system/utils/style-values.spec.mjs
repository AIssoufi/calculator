import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ts from 'typescript';
import { REASONS } from '../rules.mjs';
import {
  findInDeclarationList,
  findInStaticTexts,
  findInStyleValue,
  toCssPropertyName
} from './style-values.mjs';

// Parses `const value = <expression>;` and returns the expression with its file.
const parseExpression = expression => {
  const sourceFile = ts.createSourceFile(
    'sample.ts',
    `const value = ${expression};`,
    ts.ScriptTarget.Latest,
    true
  );
  const [statement] = sourceFile.statements;
  const [declaration] = statement.declarationList.declarations;

  return { node: declaration.initializer, sourceFile };
};

// Position of the expression in the parsed file, `const value = ` before it.
const EXPRESSION_START = 'const value = '.length;

describe('toCssPropertyName', () => {
  for (const [name, cssName] of [
    ['backgroundColor', 'background-color'],
    ['maxHeight', 'max-height'],
    ['color', 'color'],
    ['--peer', '--peer'],
    ['--peerColor', '--peerColor']
  ]) {
    it(`writes ${name} as ${cssName}`, () => {
      assert.equal(toCssPropertyName(name), cssName);
    });
  }
});

describe('findInStaticTexts', () => {
  it('runs the finder on each text, at its position in the file', () => {
    const found = findInStaticTexts({
      ...parseExpression("isOn ? 'a' : 'b'"),
      find: text => [{ index: 0, text, reason: REASONS.color }]
    });

    assert.deepEqual(found, [
      { index: EXPRESSION_START + 8, text: 'a', reason: REASONS.color },
      { index: EXPRESSION_START + 14, text: 'b', reason: REASONS.color }
    ]);
  });

  it('finds nothing in an expression without static text', () => {
    assert.deepEqual(findInStaticTexts({ ...parseExpression('size'), find: () => [{}] }), []);
  });
});

describe('findInStyleValue', () => {
  it('refuses a text value and a number that React writes in px', () => {
    const found = findInStyleValue({
      ...parseExpression("isOn ? '12px' : 8"),
      property: 'marginTop'
    });

    assert.deepEqual(
      found.map(({ text, reason }) => [text, reason]),
      [
        ['12px', REASONS.length],
        ['8', REASONS.pixelNumber]
      ]
    );
  });

  for (const property of ['opacity', '--size', '']) {
    it(`leaves the numbers of ${property || 'an unknown property'}, which React keeps unitless`, () => {
      assert.deepEqual(findInStyleValue({ ...parseExpression('8'), property }), []);
    });
  }

  it('reads the property as CSS writes it, for its allowed values', () => {
    assert.deepEqual(findInStyleValue({ ...parseExpression("'85vh'"), property: 'maxHeight' }), []);
  });
});

describe('findInDeclarationList', () => {
  it('refuses the values of each declaration of the list', () => {
    const found = findInDeclarationList(parseExpression("'color: #fff; top: 0; left: 4px'"));

    assert.deepEqual(
      found.map(({ text }) => text),
      ['#fff', '4px']
    );
  });

  it('finds nothing without a node', () => {
    assert.deepEqual(findInDeclarationList({ node: undefined, sourceFile: undefined }), []);
  });
});
