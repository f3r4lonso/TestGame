import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/vendor/three/three.module.js';
import { createClock } from '../../games/senda3d/clock.js';
import { fitCamera, chooseYaw } from '../../games/senda3d/framing.js';

test('reloj: acumula y devuelve ticks de 50 ms con alpha', () => {
  const c = createClock();
  const first = c.advance(0.02);
  assert.equal(first.ticks, 0);
  assert.ok(Math.abs(first.alpha - 0.4) < 1e-9);
  const r = c.advance(0.13); // 0.15 s en total = 3 ticks
  assert.equal(r.ticks, 3);
  assert.ok(r.alpha < 0.01);
});

test('reloj: tope de 10 ticks por fotograma y descarta el exceso', () => {
  const c = createClock();
  assert.equal(c.advance(5).ticks, 10);
  assert.equal(c.advance(0).ticks, 0);
});

test('reloj: dt negativo o cero no avanza', () => {
  const c = createClock();
  assert.equal(c.advance(-1).ticks, 0);
  assert.equal(c.advance(0).ticks, 0);
});

test('chooseYaw: vertical gira, apaisado no', () => {
  assert.equal(chooseYaw(0.46), 90);
  assert.equal(chooseYaw(1.6), 0);
});

// Comprueba con una PerspectiveCamera real que las esquinas del mapa caen dentro de la pantalla
for (const [w, h] of [
  [1280, 800],
  [390, 844],
  [1920, 1080],
  [800, 800],
]) {
  test(`encuadre ${w}x${h}: todo el mapa dentro de la zona libre`, () => {
    const padTop = 56;
    const padBottom = 110;
    const fit = fitCamera({
      aspect: w / h,
      viewHeight: h,
      width: 32,
      height: 20,
      margin: 0,
      topHeight: 0,
      padTop,
      padBottom,
    });
    const cam = new THREE.PerspectiveCamera(35, w / h, 1, 500);
    cam.position.set(...fit.position);
    cam.lookAt(...fit.target);
    cam.setViewOffset(w, h, 0, fit.offsetY, w, h);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    for (const [x, z] of [
      [0, 0],
      [32, 0],
      [0, 20],
      [32, 20],
    ]) {
      const p = new THREE.Vector3(x, 0, z).project(cam);
      const px = ((p.x + 1) / 2) * w;
      const py = ((1 - p.y) / 2) * h;
      assert.ok(px >= -1 && px <= w + 1, `x=${px} fuera (${x},${z})`);
      assert.ok(
        py >= padTop - 2 && py <= h - padBottom + 2,
        `y=${py} fuera de la zona libre (${x},${z})`,
      );
    }
  });
}
