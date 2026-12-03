// El bloque de `.push` de la guía de estilo y el de style.css tienen que decir lo mismo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const guide = read('docs/art/style-guide.md');
const css = read('style.css');

const normalize = (value) =>
  value
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .trim()
    .toLowerCase();

// Texto de la regla `selector { ... }` (el selector va al principio de una línea).
function ruleOf(source, selector) {
  const start = `\n${source}`.indexOf(`\n${selector} {`);
  assert.notEqual(start, -1, `no se encuentra ${selector}`);
  return source.slice(start, source.indexOf('}', start));
}

const customProperties = (rule) =>
  Object.fromEntries(
    [...rule.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );

// Propiedades normales de una regla, con las `var(--x)` sustituidas por `variables`.
function properties(rule, variables = {}) {
  const resolve = (value) =>
    value.replace(/var\((--[\w-]+)\)/g, (_, name) => resolve(variables[name] ?? `var(${name})`));
  return Object.fromEntries(
    [...rule.matchAll(/(?<![-\w])([a-z][\w-]*)\s*:\s*([^;]+);/g)].map((m) => [
      m[1],
      normalize(resolve(m[2].trim())),
    ]),
  );
}

test('los valores de .push de la guía son los de style.css', () => {
  const section = guide.slice(guide.indexOf('## Botones'));
  const open = section.indexOf('```css');
  const code = section.slice(open + 6, section.indexOf('```', open + 6));

  // `.push` define --edge y --depth en su propia regla; `:active` los hereda; el resto viene de :root.
  const variables = {
    ...customProperties(ruleOf(css, ':root')),
    ...customProperties(ruleOf(css, '.push')),
  };
  for (const selector of ['.push', '.push:active']) {
    const expected = properties(ruleOf(code, selector));
    const actual = properties(ruleOf(css, selector), variables);
    assert.ok(Object.keys(expected).length >= 2, `${selector}: la guía no trae valores`);
    for (const [name, value] of Object.entries(expected)) {
      assert.equal(
        actual[name],
        value,
        `${selector} { ${name} } difiere entre style.css y la guía`,
      );
    }
  }
});
