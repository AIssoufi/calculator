import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REASONS } from '../rules.mjs';
import { findHardCodedValuesInScript } from './scripts.mjs';

const findTexts = ({ source, fileName = 'Component.tsx' }) =>
  findHardCodedValuesInScript({ source, fileName }).map(({ text }) => text);

describe('findHardCodedValuesInScript', () => {
  it('finds the values of a style object, with their position', () => {
    const source = "const a = <p style={{ color: '#fff' }} />;";

    assert.deepEqual(findHardCodedValuesInScript({ source, fileName: 'a.tsx' }), [
      { index: 30, text: '#fff', reason: REASONS.color }
    ]);
  });

  it('refuses the numbers that React writes in px, but not in unitless properties', () => {
    const source = [
      'const a = (',
      '  <p style={{ width: 12, marginTop: -4, height: 0, opacity: 0.5, zIndex: 3, flexGrow: 1 }} />',
      ');'
    ].join('\n');

    assert.deepEqual(findTexts({ source }), ['12', '-4']);
    assert.equal(
      findHardCodedValuesInScript({ source, fileName: 'a.tsx' })[0].reason,
      REASONS.pixelNumber
    );
  });

  it('accepts the numbers of custom properties and of computed values', () => {
    const source =
      "const a = <p style={{ '--count': 3, width: `${ratio * 100}%`, height: size }} />;";

    assert.deepEqual(findTexts({ source }), []);
  });

  it('reads the static parts of templates, conditions and fallbacks', () => {
    const source = [
      'const a = (',
      '  <p',
      '    style={{',
      '      padding: `${gap} 10px`,',
      "      margin: isWide ? '2rem' : 0,",
      "      color: (accent ?? 'red') as string,",
      '      gap: isWide ? 8 : 0',
      '    }}',
      '  />',
      ');'
    ].join('\n');

    assert.deepEqual(findTexts({ source }), ['10px', '2rem', 'red', '8']);
  });

  it('allows the tokens and the exceptions of the design system', () => {
    const source =
      "const a = <p style={{ color: 'var(--neon-cyan)', border: '1px solid var(--line)', maxHeight: '85vh' }} />;";

    assert.deepEqual(findTexts({ source }), []);
  });

  it('checks a style attribute written as a string', () => {
    assert.deepEqual(findTexts({ source: 'const a = <p style="margin: 3em" />;' }), ['3em']);
  });

  it('checks the colors of the SVG attributes, and nothing else in them', () => {
    const source =
      '<svg><g fill="#61DAFB" stroke="currentColor" strokeWidth="1.75"><stop stopColor="red" /></g></svg>';

    assert.deepEqual(findTexts({ source }), ['#61DAFB', 'red']);
  });

  it('skips the other attributes and the strings outside styles', () => {
    const source = [
      "const message = 'Le résultat fait 12px de haut, en #fff';",
      'const a = <a href="#fade" title="12px" className="h-2px" style={styles} />;'
    ].join('\n');

    assert.deepEqual(findTexts({ source }), []);
  });

  it('checks the writes to the style of a DOM element', () => {
    const source = [
      "element.style.width = '12px';",
      'element.style.marginTop = 4;',
      "element.style.cssText = 'color: red; padding: 0';",
      "element.style.setProperty('--glow', '#fff');",
      "element.setAttribute('style', 'margin: 1em');",
      "element.setAttribute('title', '2em');",
      "element.dataset.width = '12px';"
    ].join('\n');

    assert.deepEqual(findTexts({ source, fileName: 'effects.ts' }), [
      '12px',
      '4',
      'red',
      '#fff',
      '1em'
    ]);
  });

  it('reads a TypeScript file without JSX', () => {
    const source = 'const size: number = 4;\nnode.style.height = `${size}px`;';

    assert.deepEqual(findTexts({ source, fileName: 'a.ts' }), []);
  });

  for (const source of ['', 'export {};', 'const a = <p />;']) {
    it(`finds nothing in ${JSON.stringify(source)}`, () => {
      assert.deepEqual(findTexts({ source }), []);
    });
  }

  for (const source of [undefined, null, 42]) {
    it(`finds nothing in ${String(source)}`, () => {
      assert.deepEqual(findHardCodedValuesInScript({ source, fileName: 'a.tsx' }), []);
    });
  }
});
