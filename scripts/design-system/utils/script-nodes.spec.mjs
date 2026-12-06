import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ts from 'typescript';
import {
  collectNonZeroNumbers,
  collectStaticTexts,
  isStyleObject,
  readName
} from './script-nodes.mjs';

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

// The text of each number that collectNonZeroNumbers finds in an expression.
const numbersOf = expression => {
  const { node, sourceFile } = parseExpression(expression);

  return collectNonZeroNumbers(node).map(number => number.getText(sourceFile));
};

describe('collectStaticTexts', () => {
  it('gives the text of a string, after its quote', () => {
    assert.deepEqual(collectStaticTexts(parseExpression("'#fff'")), [{ text: '#fff', start: 15 }]);
  });

  it('gives the static parts of a template', () => {
    assert.deepEqual(
      collectStaticTexts(parseExpression('`${size}px solid`')).map(({ text }) => text),
      ['', 'px solid']
    );
  });

  it('gives the texts of both branches of a condition and of a fallback', () => {
    const texts = collectStaticTexts(parseExpression("(isOn ? '#fff' : 'red') ?? 'blue'"));

    assert.deepEqual(
      texts.map(({ text }) => text),
      ['#fff', 'red', 'blue']
    );
  });

  it('reads through an `as` expression', () => {
    assert.deepEqual(
      collectStaticTexts(parseExpression("'12px' as const")).map(({ text }) => text),
      ['12px']
    );
  });

  for (const expression of ['color', 'getColor()', '12']) {
    it(`gives no text for ${expression}`, () => {
      assert.deepEqual(collectStaticTexts(parseExpression(expression)), []);
    });
  }

  it('gives no text without a node', () => {
    assert.deepEqual(collectStaticTexts({ node: undefined, sourceFile: undefined }), []);
  });
});

describe('collectNonZeroNumbers', () => {
  for (const [expression, numbers] of [
    ['12', ['12']],
    ['-4', ['-4']],
    ['(8)', ['8']],
    ['isOn ? 2 : 0', ['2']],
    ['isOn ? -0 : 0.5', ['0.5']]
  ]) {
    it(`gives ${numbers.join(', ')} for ${expression}`, () => {
      assert.deepEqual(numbersOf(expression), numbers);
    });
  }

  for (const expression of ['0', '-0', 'size', "'12'", 'size * 2']) {
    it(`gives no number for ${expression}`, () => {
      assert.deepEqual(numbersOf(expression), []);
    });
  }

  it('gives no number without a node', () => {
    assert.deepEqual(collectNonZeroNumbers(undefined), []);
  });
});

describe('readName', () => {
  it('reads an identifier and a quoted name', () => {
    const { node } = parseExpression("{ width: 1, 'max-height': 2 }");

    assert.deepEqual(
      node.properties.map(property => readName(property.name)),
      ['width', 'max-height']
    );
  });

  it('gives an empty name for a computed one or none', () => {
    const { node } = parseExpression('{ [key]: 1 }');

    assert.equal(readName(node.properties[0].name), '');
    assert.equal(readName(undefined), '');
  });
});

describe('isStyleObject', () => {
  it('recognizes the style of an element', () => {
    assert.equal(isStyleObject(parseExpression('element.style').node), true);
  });

  for (const expression of ['element.styles', 'style', 'element.style.color', "element['style']"]) {
    it(`does not take ${expression} for it`, () => {
      assert.equal(isStyleObject(parseExpression(expression).node), false);
    });
  }

  it('does not take a missing node for it', () => {
    assert.equal(isStyleObject(undefined), false);
  });
});
