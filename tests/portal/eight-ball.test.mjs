// Respuestas de la bola 8 mágica de la caja de objetos perdidos.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANSWERS, layoutAnswer, pickAnswer } from '../../games/portal/lost/eight-ball.js';

test('hay 20 respuestas distintas, no vacías y de 60 caracteres como mucho', () => {
  assert.equal(ANSWERS.length, 20);
  assert.equal(new Set(ANSWERS).size, 20, 'hay respuestas repetidas');
  for (const answer of ANSWERS) {
    assert.equal(typeof answer, 'string');
    assert.ok(answer.trim().length > 0, 'respuesta vacía');
    assert.equal(answer, answer.trim(), `espacios sobrantes en «${answer}»`);
    assert.ok(answer.length <= 60, `«${answer}» mide ${answer.length}`);
  }
});

test('nunca repite la respuesta anterior (100 sorteos con azar real)', () => {
  let last = null;
  for (let i = 0; i < 100; i++) {
    const answer = pickAnswer(last);
    assert.ok(ANSWERS.includes(answer), `«${answer}» no está en ANSWERS`);
    assert.notEqual(answer, last, `repitió «${answer}»`);
    last = answer;
  }
});

test('no repite la anterior ni con el azar en los extremos', () => {
  for (const value of [0, 0.5, 0.999999]) {
    for (const last of ANSWERS) {
      const answer = pickAnswer(last, () => value);
      assert.ok(ANSWERS.includes(answer));
      assert.notEqual(answer, last, `azar ${value} repitió «${last}»`);
    }
  }
});

test('sin respuesta anterior y azar 0 sale la primera', () => {
  assert.equal(pickAnswer(null, () => 0), ANSWERS[0]);
});

test('las 20 respuestas caben en el triángulo sin recortar ni cortar palabras', () => {
  for (const answer of ANSWERS) {
    const layout = layoutAnswer(answer);
    assert.equal(layout.fitted, true, `«${answer}» no cabe`);
    assert.ok(layout.lines.length > 0, `«${answer}» sin líneas`);
    // Todas las palabras, en orden y enteras: nada de puntos suspensivos.
    assert.equal(layout.lines.map((line) => line.text).join(' '), answer.split(/\s+/).join(' '));
    for (let i = 1; i < layout.lines.length; i++) {
      assert.ok(layout.lines[i].y > layout.lines[i - 1].y, `«${answer}»: líneas desordenadas`);
    }
  }
});

test('un texto imposible no cabe y lo dice, sin salirse (fitted false)', () => {
  const layout = layoutAnswer('Supercalifragilisticoespialidoso '.repeat(8).trim());
  assert.equal(layout.fitted, false);
  assert.ok(layout.lines.length > 0);
});
