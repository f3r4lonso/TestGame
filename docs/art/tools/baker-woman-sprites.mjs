// Genera el pixel art de Baker Woman (games/baker-woman/img/*.png).
//
//   node docs/art/tools/baker-woman-sprites.mjs [carpetaDeSalida] [vistaPrevia.png]
//
// Dibuja cada sprite píxel a píxel en un <canvas> de Chromium (Playwright, ya es dependencia de
// desarrollo) y lo exporta con toDataURL. Mismos nombres, tamaños y rejillas que los originales de
// html5-bombergirl, porque el código del juego los recorta con esas medidas:
//
//   betty.png y victory.png son hojas externas de la protagonista; no se regeneran aquí.
//   Tampoco pastelito, explosión, premios ni casillas: en el juego van las hojas a 4x hechas
//   con Nano Banana (ver games/baker-woman/CREDITS.md). Lo de abajo es el arte anterior, que
//   este script solo escribe si se le pasa otra carpeta de salida.
//   betty2.png, george.png  192 x 240, fotogramas de 48 x 48 (regX 10, regY 12).
//     Fila 0 abajo, 1 izquierda, 2 arriba, 3 derecha (4 pasos cada una); fila 4, columna 0: derrota.
//   bomb.png      140 x 28, 5 fotogramas de 28 x 28 (regX 5, regY 5, colocada a +7 px de la casilla).
//   fire.png      766 x 38, fotogramas de 38 x 38; el juego usa los 6 primeros (colocado a -3, -3).
//   bonuses.png   96 x 32: velocidad, más bombas y más alcance (orden de Bonus.types).
//   tile_*.png    32 x 32.
//
// Todo es original y se publica con la licencia del portal (ver docs/art/credits.md).
/* global process, Buffer, console, document -- script de Node; drawAll corre en el navegador */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const gameImg = resolve(here, '../../../games/baker-woman/img');
const outDir = resolve(process.argv[2] ?? gameImg);
// Arte de Nano Banana ya integrado en el juego (hojas a 4x): no se sobrescribe allí.
const EXTERNAL = new Set([
  'bomb.png',
  'fire.png',
  'bonuses.png',
  'tile_grass.png',
  'tile_wall.png',
  'tile_wood.png',
]);
const preview = process.argv[3] ? resolve(process.argv[3]) : null;

// Se ejecuta dentro del navegador: no puede usar nada de fuera de la función.
function drawAll(withPreview) {
  const INK = '#201744';
  const CREAM = '#fff1d2';
  const WHITE = '#fff8ea';
  const MUSTARD = '#f7c23c';
  const TOMATO = '#e9472f';
  const MINT = '#4dc9b8';
  const LILAC = '#9d7bf0';
  const PINK = '#ff9fb4';
  const STEEL = '#dbe4ee';
  const STEEL_MID = '#a9b8cc';

  // Un fotograma es una rejilla de colores; null es transparente.
  function frame(w, h) {
    const g = Array.from({ length: h }, () => Array(w).fill(null));
    const f = {
      w,
      h,
      g,
      p(x, y, c) {
        if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c;
        return f;
      },
      r(x, y, ww, hh, c) {
        for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) f.p(i, j, c);
        return f;
      },
      e(cx, cy, rx, ry, c) {
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const dx = (i + 0.5 - cx) / rx;
            const dy = (j + 0.5 - cy) / ry;
            if (dx * dx + dy * dy <= 1) g[j][i] = c;
          }
        return f;
      },
      ring(cx, cy, rx, ry, t, c) {
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const dx = i + 0.5 - cx;
            const dy = j + 0.5 - cy;
            const out = (dx / rx) ** 2 + (dy / ry) ** 2 <= 1;
            const inn = (dx / (rx - t)) ** 2 + (dy / (ry - t)) ** 2 <= 1;
            if (out && !inn) g[j][i] = c;
          }
        return f;
      },
      // Contorno de 1 px por fuera de lo pintado.
      outline(c) {
        const add = [];
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            if (g[j][i]) continue;
            const near = [
              [i - 1, j],
              [i + 1, j],
              [i, j - 1],
              [i, j + 1],
            ].some(([x, y]) => x >= 0 && y >= 0 && x < w && y < h && g[y][x]);
            if (near) add.push([i, j]);
          }
        for (const [i, j] of add) g[j][i] = c;
        return f;
      },
      flip() {
        g.forEach((row) => row.reverse());
        return f;
      },
      map(fn) {
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (g[j][i]) g[j][i] = fn(g[j][i]);
        return f;
      },
      put(src, ox = 0, oy = 0) {
        for (let j = 0; j < src.h; j++)
          for (let i = 0; i < src.w; i++) if (src.g[j][i]) f.p(i + ox, j + oy, src.g[j][i]);
        return f;
      },
    };
    return f;
  }

  function sheet(w, h, frames, fw, fh) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    const cols = Math.floor(w / fw);
    frames.forEach((f, n) => {
      if (!f) return;
      const ox = (n % cols) * fw;
      const oy = Math.floor(n / cols) * fh;
      for (let j = 0; j < f.h; j++)
        for (let i = 0; i < f.w; i++)
          if (f.g[j][i]) {
            x.fillStyle = f.g[j][i];
            x.fillRect(ox + i, oy + j, 1, 1);
          }
    });
    return c;
  }

  // Gris violáceo para la derrota, como el fotograma gris del original.
  function ghost(hex) {
    const n = parseInt(hex.slice(1), 16);
    const l = 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
    const ch = (v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0');
    return `#${ch(l * 0.8 + 30)}${ch(l * 0.78 + 26)}${ch(l * 0.85 + 46)}`;
  }

  // ---------- Niña pastelera ----------
  function girl(P, dir, s) {
    const f = frame(48, 48);
    const step = s === 1 ? 1 : s === 3 ? -1 : 0;
    const oy = s % 2 ? -1 : 0;
    const side = dir === 'left';

    // Piernas (no botan)
    if (!side) {
      const lUp = step === 1 ? 1 : 0;
      const rUp = step === -1 ? 1 : 0;
      f.r(20, 38, 3, 3 - lUp, P.leg).r(19, 41 - lUp, 4, 2, P.shoe);
      f.r(25, 38, 3, 3 - rUp, P.leg).r(25, 41 - rUp, 4, 2, P.shoe);
    } else if (step === 0) {
      f.r(23, 38, 3, 3, P.legShade).r(22, 41, 4, 2, P.shoe);
      f.r(22, 38, 3, 3, P.leg).r(21, 41, 4, 2, P.shoe);
    } else {
      const fwd = step === 1;
      f.r(fwd ? 26 : 19, 38, 3, 3, P.legShade).r(fwd ? 26 : 18, 41, 4, 2, P.shoe);
      f.r(fwd ? 19 : 26, 38, 3, 3, P.leg).r(fwd ? 18 : 26, 41, 4, 2, P.shoe);
    }

    // Cuerpo: vestido y delantal
    if (!side) {
      f.r(17, 31 + oy, 14, 6, P.dress).r(16, 36 + oy, 16, 3, P.dress);
      f.r(30, 31 + oy, 1, 5, P.dressShade).r(31, 36 + oy, 1, 3, P.dressShade);
      f.r(16, 38 + oy, 16, 1, P.dressShade);
      f.r(15, 31 + oy, 2, 3, P.dress).r(31, 31 + oy, 2, 3, P.dress);
      f.r(15, 34 + oy - (step === 1 ? 1 : 0), 2, 2, P.skin);
      f.r(31, 34 + oy - (step === -1 ? 1 : 0), 2, 2, P.skin);
      if (dir === 'down') {
        f.r(19, 32 + oy, 10, 6, P.apron).r(21, 31 + oy, 6, 1, P.apron);
        f.r(19, 37 + oy, 10, 1, P.apronShade).r(22, 35 + oy, 4, 1, P.apronShade);
        f.p(24, 33 + oy, P.ribbon); // corazoncito bordado
      } else {
        f.r(17, 33 + oy, 14, 1, P.apron);
        f.r(21, 32 + oy, 6, 3, P.apron).r(23, 33 + oy, 2, 1, P.apronShade);
        f.r(22, 35 + oy, 1, 2, P.apron).r(25, 35 + oy, 1, 2, P.apron);
      }
    } else {
      f.r(19, 31 + oy, 10, 6, P.dress).r(18, 36 + oy, 12, 3, P.dress);
      f.r(28, 31 + oy, 1, 5, P.dressShade).r(29, 36 + oy, 1, 3, P.dressShade);
      f.r(18, 38 + oy, 12, 1, P.dressShade);
      f.r(18, 32 + oy, 3, 6, P.apron).r(18, 37 + oy, 3, 1, P.apronShade);
      f.r(29, 33 + oy, 2, 1, P.apron).p(30, 34 + oy, P.apron);
      const hx = 23 + (step === 1 ? -2 : step === -1 ? 2 : 0);
      f.r(23, 31 + oy, 3, 3, P.dressShade).r(hx, 34 + oy, 3, 2, P.skin);
    }

    // Cabeza
    if (!side) {
      f.e(24, 24 + oy, 8, 6.5, P.hair);
      f.e(14.5, 27 + oy, 2.2, 2.8, P.hair).e(33.5, 27 + oy, 2.2, 2.8, P.hair);
      f.r(15, 23 + oy, 2, 2, P.ribbon).r(31, 23 + oy, 2, 2, P.ribbon);
      if (dir === 'down') {
        f.e(24, 26.5 + oy, 6.5, 4.6, P.skin);
        f.r(18, 22 + oy, 12, 1, P.hair);
        for (const x of [19, 22, 25, 28]) f.p(x, 23 + oy, P.hair);
        f.r(20, 25 + oy, 2, 3, INK).r(26, 25 + oy, 2, 3, INK);
        f.p(20, 25 + oy, '#ffffff').p(26, 25 + oy, '#ffffff');
        f.p(19, 28 + oy, P.blush).p(28, 28 + oy, P.blush);
        f.r(23, 29 + oy, 2, 1, P.mouth);
      } else {
        f.r(23, 21 + oy, 2, 8, P.hairShade);
      }
      f.e(24, 14 + oy, 7.5, 4, P.hat);
      f.e(19.5, 13.5 + oy, 3.5, 3.2, P.hat).e(28.5, 13.5 + oy, 3.5, 3.2, P.hat);
      f.e(24, 12.5 + oy, 4, 2.6, P.hat);
      f.p(21, 14 + oy, P.hatShade)
        .p(26, 14 + oy, P.hatShade)
        .p(24, 12 + oy, P.hatShade);
      f.r(17, 17 + oy, 14, 3, P.hat).r(17, 19 + oy, 14, 1, P.hatShade);
    } else {
      f.e(25, 24 + oy, 7.5, 6.5, P.hair);
      f.e(32.5, 27 + oy, 2.2, 2.8, P.hair).r(31, 23 + oy, 2, 2, P.ribbon);
      f.e(21.5, 26.5 + oy, 5, 4.6, P.skin).p(16, 27 + oy, P.skin);
      f.r(17, 22 + oy, 9, 1, P.hair);
      for (const x of [18, 21, 24]) f.p(x, 23 + oy, P.hair);
      f.r(19, 25 + oy, 2, 3, INK).p(19, 25 + oy, '#ffffff');
      f.p(21, 28 + oy, P.blush).p(18, 29 + oy, P.mouth);
      f.e(24.5, 14 + oy, 7, 3.8, P.hat);
      f.e(20.5, 13.5 + oy, 3.2, 3, P.hat).e(28.5, 13.5 + oy, 3.2, 3, P.hat);
      f.e(24.5, 12.5 + oy, 4, 2.6, P.hat);
      f.p(22, 14 + oy, P.hatShade).p(27, 14 + oy, P.hatShade);
      f.r(18, 17 + oy, 13, 3, P.hat).r(18, 19 + oy, 13, 1, P.hatShade);
    }
    return f.outline(INK);
  }

  function girlDead(P) {
    const f = girl(P, 'down', 0);
    f.map(ghost);
    // Ojos en espiral: mareada, cubierta de harina.
    for (const x of [20, 26]) {
      f.r(x, 25, 2, 3, ghost(P.skin));
      f.p(x, 25, INK)
        .p(x + 1, 26, INK)
        .p(x, 27, INK)
        .p(x + 1, 25, INK)
        .p(x, 26, ghost(P.skin));
    }
    return f;
  }

  // ---------- Galletas de jengibre traviesas ----------
  function cookie(dir, s) {
    const C = '#c27433';
    const CS = '#8f4f1e';
    const f = frame(48, 48);
    const step = s === 1 ? 1 : s === 3 ? -1 : 0;
    const oy = s % 2 ? -1 : 0;
    const side = dir === 'left';
    if (!side) {
      const lUp = step === 1 ? 1 : 0;
      const rUp = step === -1 ? 1 : 0;
      f.e(20.5, 38.5 - lUp, 3, 4, C).e(27.5, 38.5 - rUp, 3, 4, C);
      f.r(18, 40 - lUp, 5, 1, WHITE).r(25, 40 - rUp, 5, 1, WHITE);
      f.e(24, 31 + oy, 6.5, 6.5, C);
      const lA = step === 1 ? -1 : 0;
      const rA = step === -1 ? -1 : 0;
      f.e(15.5, 29.5 + oy + lA, 3.5, 2.6, C).e(32.5, 29.5 + oy + rA, 3.5, 2.6, C);
      f.r(17, 28 + oy, 14, 4, C);
      f.r(13, 28 + oy + lA, 1, 3, WHITE).r(34, 28 + oy + rA, 1, 3, WHITE);
      f.e(24, 18.5 + oy, 7, 6.5, C);
      if (dir === 'down') {
        f.r(23, 27 + oy, 2, 2, TOMATO)
          .r(23, 31 + oy, 2, 2, MINT)
          .r(23, 35 + oy, 2, 1, MUSTARD);
        f.r(20, 16 + oy, 2, 3, WHITE).r(26, 16 + oy, 2, 3, WHITE);
        f.r(21, 17 + oy, 1, 2, INK).r(26, 17 + oy, 1, 2, INK);
        // Cejas de travieso y sonrisa de glasa torcida
        f.p(19, 14 + oy, INK)
          .p(20, 15 + oy, INK)
          .p(21, 15 + oy, INK);
        f.p(28, 14 + oy, INK)
          .p(27, 15 + oy, INK)
          .p(26, 15 + oy, INK);
        f.p(20, 21 + oy, WHITE)
          .r(21, 22 + oy, 5, 1, WHITE)
          .p(26, 21 + oy, WHITE)
          .p(27, 20 + oy, WHITE);
        f.p(18, 20 + oy, '#e0607e').p(29, 20 + oy, '#e0607e');
      } else {
        f.r(20, 13 + oy, 8, 1, WHITE).r(24, 26 + oy, 1, 10, CS);
        f.p(19, 14 + oy, WHITE).p(28, 14 + oy, WHITE);
      }
      f.r(30, 26 + oy, 1, 9, CS).r(30, 14 + oy, 1, 8, CS);
    } else {
      const back = step === 0 ? 24 : step === 1 ? 27 : 21;
      const front = step === 0 ? 22 : step === 1 ? 19 : 26;
      f.e(back + 0.5, 38.5, 3, 4, CS).e(front + 0.5, 38.5, 3, 4, C);
      f.r(front - 2, 40, 5, 1, WHITE);
      f.e(24, 31 + oy, 5.5, 6.5, C);
      const ax = 23 + (step === 1 ? -3 : step === -1 ? 3 : 0);
      f.e(ax + 0.5, 30 + oy, 2.6, 3, CS).r(ax - 1, 32 + oy, 3, 1, WHITE);
      f.e(23, 18.5 + oy, 6.5, 6.5, C).p(16, 19 + oy, C);
      f.r(18, 16 + oy, 2, 3, WHITE).r(18, 17 + oy, 1, 2, INK);
      f.p(17, 14 + oy, INK)
        .p(18, 15 + oy, INK)
        .p(19, 15 + oy, INK);
      f.p(17, 21 + oy, WHITE)
        .r(18, 22 + oy, 3, 1, WHITE)
        .p(21, 21 + oy, WHITE);
      f.r(19, 27 + oy, 2, 2, TOMATO).r(19, 31 + oy, 2, 2, MINT);
      f.r(28, 26 + oy, 1, 9, CS);
    }
    return f.outline(INK);
  }

  function cookieDead() {
    // Una galleta mordida: le falta un trozo y tiene los ojos en cruz.
    const f = cookie('down', 0).map(ghost);
    f.e(32, 15, 4, 4, null);
    for (const x of [20, 26]) {
      f.r(x, 16, 2, 3, ghost(WHITE));
      f.p(x, 16, INK)
        .p(x + 1, 17, INK)
        .p(x, 18, INK)
        .p(x + 1, 16, INK)
        .p(x + 1, 18, INK);
    }
    return f;
  }

  function characterSheet(draw, dead) {
    const frames = [];
    for (const dir of ['down', 'left', 'up', 'right'])
      for (let s = 0; s < 4; s++)
        frames.push(dir === 'right' ? draw('left', s).flip() : draw(dir, s));
    frames.push(dead);
    return sheet(192, 240, frames, 48, 48);
  }

  const P1 = {
    hat: WHITE,
    hatShade: '#dcc59c',
    skin: '#f6c29a',
    mouth: '#b8321f',
    blush: '#ff8f7a',
    hair: '#9a4a22',
    hairShade: '#6e3216',
    ribbon: MUSTARD,
    dress: TOMATO,
    dressShade: '#a92a17',
    apron: CREAM,
    apronShade: '#d9c193',
    leg: '#f6c29a',
    legShade: '#d99a70',
    shoe: '#5a2a1a',
  };
  const P2 = {
    ...P1,
    skin: '#c98a5e',
    leg: '#c98a5e',
    legShade: '#a86c45',
    blush: '#e0607e',
    mouth: '#7a2a2a',
    hair: '#3b2a4a',
    hairShade: '#241a33',
    ribbon: PINK,
    dress: '#2fa596',
    dressShade: '#1d7166',
    shoe: '#2a1f3a',
  };

  // ---------- Cupcake-bomba ----------
  function cupcake(i) {
    const f = frame(28, 28);
    const pulse = [0, 0.5, 1, 0.5, 0][i];
    for (let j = 16; j <= 24; j++) {
      const hw = 6.5 - (j - 16) * 0.35;
      for (let x = Math.round(14 - hw); x < Math.round(14 + hw); x++)
        f.p(x, j, x % 2 ? TOMATO : '#b8321f');
    }
    f.r(9, 24, 10, 1, '#8f2114');
    f.r(13, 4, 2, 6, CREAM).p(13, 5, TOMATO).p(14, 7, TOMATO);
    f.e(14, 14.5, 8 + pulse, 4.5 + pulse * 0.5, PINK);
    f.e(14, 11.5, 5 + pulse * 0.5, 3.2, PINK);
    f.e(11.5, 12, 2.2, 1.3, '#ffd6e0');
    f.r(8, 17, 12, 1, '#e0607e');
    f.p(9, 15, MINT).p(17, 13, MUSTARD).p(14, 16, LILAC).p(19, 15, MINT).p(11, 14, MUSTARD);
    const flame = [3, 4, 3, 2, 4][i];
    f.r(13, 4 - flame, 2, flame, MUSTARD).p(i % 2 ? 14 : 13, 3, WHITE);
    if (i === 2 || i === 4) f.p(13, 4 - flame, TOMATO);
    return f.outline(INK);
  }

  // ---------- Explosión de nata ----------
  // El juego (js/Fire.js) usa UNA sola celda para centro, brazos y puntas, y la coloca a
  // (FIRE_OX, FIRE_OY) de la esquina de su casilla de 32 px. Para que varias casillas seguidas
  // formen una franja continua en horizontal y en vertical, todo se dibuja en coordenadas de
  // casilla (tx, ty) y con texturas de periodo 32: donde dos celdas vecinas se solapan pintan
  // exactamente los mismos colores, así que no hay costuras. La silueta llena la casilla y
  // asoma por los cuatro lados como mucho 2 px (festón), lo justo para solaparse con la vecina.
  // La celda está centrada en la casilla (cubre tx, ty de -3 a 35), así que es simétrica:
  //   izquierda/arriba  borde entre -2 y 0  (la vecina anterior llega hasta 32..34 suyo = 0..2)
  //   derecha/abajo     borde entre 32 y 34 (la vecina siguiente empieza en 30..32)
  // Ninguna punta de brazo se queda corta y ninguna sobresale más de 2 px de su casilla.
  // Si Fire.js cambia el desplazamiento, hay que cambiar estas constantes y revisar los bordes.
  const FIRE_OX = -3;
  const FIRE_OY = -3;
  const EDGE_LO = 0; // borde izquierdo/superior sin festón; el festón lo adelanta 2 px
  const EDGE_HI = 32; // borde derecho/inferior sin festón; el festón lo alarga 2 px
  function cream(i) {
    const f = frame(38, 38);
    if (i > 5) return f;
    const mod = (n) => ((n % 32) + 32) % 32;
    // Festón de nata: 0 en los múltiplos de 8, 1 entre medias (se repite igual en cada casilla).
    const bump = (t) => Math.abs(Math.sin((Math.PI * t) / 8));
    // Fotogramas 3-5: la nata se recoge en una cruz (sigue continua en ambos sentidos) y se deshace.
    const h = i < 3 ? 99 : 11;
    const keep = (u, v) =>
      i < 4 || (i === 4 ? (u + v) % 2 === 0 : (u + v) % 4 === 0 && v % 2 === 0);
    const bits = [
      [6, 7, MINT],
      [21, 5, MUSTARD],
      [26, 18, LILAC],
      [9, 24, MUSTARD],
      [4, 15, LILAC],
      [17, 27, MINT],
    ];
    for (let sy = 0; sy < 38; sy++)
      for (let sx = 0; sx < 38; sx++) {
        const tx = sx + FIRE_OX;
        const ty = sy + FIRE_OY;
        const inside =
          tx >= EDGE_LO - 2 * bump(ty) &&
          tx < EDGE_HI + 2 * bump(ty) &&
          ty >= EDGE_LO - 2 * bump(tx) &&
          ty < EDGE_HI + 2 * bump(tx);
        if (!inside) continue;
        if (Math.abs(ty - 16) >= h + bump(tx) && Math.abs(tx - 16) >= h + bump(ty)) continue;
        const u = mod(tx);
        const v = mod(ty);
        if (!keep(u, v)) continue;
        // Distancia al centro de la casilla y a los picos de nata de cada cuarto de casilla.
        const d = Math.hypot(u + 0.5 - 16, v + 0.5 - 16);
        const peak = Math.hypot(mod(u - 4) % 16 - 8 + 0.5, mod(v - 4) % 16 - 8 + 0.5);
        let c;
        // Sin aros ni bordes por casilla: el brazo se lee como una sola franja de nata.
        if (i === 0) c = peak < 2.5 ? CREAM : WHITE;
        else if (i === 1) c = peak < 2.5 ? WHITE : CREAM;
        else if (i === 2) c = peak < 2 ? WHITE : d < 3 ? '#ffd6e0' : CREAM;
        else if (i === 3) c = peak < 2.5 ? WHITE : CREAM;
        else c = (u >> 1) % 2 ? CREAM : WHITE;
        f.p(sx, sy, c);
      }
    // Virutas de colores (en coordenadas de casilla, también periódicas)
    if (i < 3)
      for (const [u, v, c] of bits)
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
        ])
          for (const k of [-32, 0, 32])
            for (const l of [-32, 0, 32]) {
              const sx = u + dx + k - FIRE_OX;
              const sy = v + dy + l - FIRE_OY;
              if (sx >= 0 && sy >= 0 && sx < 38 && sy < 38 && f.g[sy][sx]) f.p(sx, sy, c);
            }
    return f;
  }

  // ---------- Casillas ----------
  function floorTile(f = frame(32, 32)) {
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < 32; i++) f.p(i, j, i < 16 === j < 16 ? '#23777b' : '#2b8a8e');
    f.r(0, 0, 32, 1, '#1b5f63').r(0, 0, 1, 32, '#1b5f63');
    f.r(0, 16, 32, 1, '#1f6a6e').r(16, 0, 1, 32, '#1f6a6e');
    f.p(3, 3, '#3a9ca0').p(19, 19, '#3fa3a6').p(4, 3, '#3a9ca0').p(20, 19, '#3fa3a6');
    return f;
  }

  function ovenTile() {
    const f = frame(32, 32).r(0, 0, 32, 32, '#66788f');
    f.r(0, 0, 32, 6, STEEL_MID).r(0, 1, 32, 1, STEEL).r(0, 5, 32, 1, '#4a566b');
    for (const x of [6, 13, 20, 27]) f.r(x - 1, 2, 3, 2, INK).p(x, 2, MUSTARD);
    f.r(5, 8, 22, 2, STEEL).r(5, 10, 22, 1, '#4a566b');
    f.r(5, 12, 22, 14, INK).r(7, 14, 18, 10, '#a8501f').r(7, 14, 18, 4, '#e0793a');
    f.r(9, 15, 4, 1, MUSTARD).r(14, 19, 6, 2, '#6b2f12');
    f.r(0, 29, 32, 3, '#3b4558').r(0, 0, 1, 32, '#3b4558').r(31, 0, 1, 32, '#3b4558');
    return f;
  }

  function boxTile() {
    const f = floorTile();
    f.r(2, 3, 28, 28, '#8f3550');
    f.r(3, 4, 26, 26, '#f4a7b9').r(3, 4, 26, 7, '#ffc4d1').r(3, 11, 26, 1, '#d97b94');
    f.r(27, 12, 2, 18, '#d97b94').r(3, 28, 26, 2, '#d97b94');
    f.r(14, 4, 4, 26, TOMATO).r(3, 18, 26, 3, TOMATO).r(17, 4, 1, 26, '#b8321f');
    f.e(12.5, 4, 3.5, 2.6, TOMATO).e(19.5, 4, 3.5, 2.6, TOMATO).r(14, 2, 4, 3, '#b8321f');
    f.p(11, 3, '#ff7d66').p(18, 3, '#ff7d66');
    return f;
  }

  // ---------- Premios: velocidad, más bombas, más alcance ----------
  function badge(bg, bgShade, icon, extra) {
    const f = frame(32, 32).r(1, 1, 30, 30, INK).r(2, 2, 28, 28, bg);
    f.r(2, 2, 28, 2, '#ffffff33').r(2, 28, 28, 2, bgShade);
    for (const [x, y] of [
      [1, 1],
      [30, 1],
      [1, 30],
      [30, 30],
    ])
      f.p(x, y, null);
    if (extra) extra(f);
    return f.put(icon);
  }

  function whisk() {
    const f = frame(32, 32);
    f.ring(17, 12, 6.5, 8.5, 1.3, STEEL)
      .ring(17, 12, 3, 8.5, 1.3, STEEL)
      .r(16, 4, 2, 14, STEEL_MID);
    f.r(14, 19, 6, 2, STEEL_MID).r(15, 21, 4, 7, MUSTARD).r(18, 21, 1, 7, '#c4901c');
    return f.outline(INK);
  }

  function pipingBag() {
    const f = frame(32, 32);
    for (let j = 6; j <= 20; j++) {
      const hw = 8 - (j - 6) * 0.48;
      for (let x = Math.round(16 - hw); x < Math.round(16 + hw); x++)
        f.p(x, j, (j + x) % 6 < 2 ? PINK : CREAM);
    }
    f.r(12, 3, 8, 3, MUSTARD).r(14, 2, 4, 1, MUSTARD);
    f.r(15, 21, 2, 2, STEEL_MID);
    f.e(16, 26, 4, 2.2, PINK).e(16, 25, 2, 1.4, '#ffd6e0');
    f.e(7.5, 26.5, 2, 1.5, PINK).e(24.5, 26.5, 2, 1.5, PINK);
    return f.outline(INK);
  }

  function plus(f) {
    f.r(23, 5, 5, 1, INK).r(25, 3, 1, 5, INK);
  }

  const bonus = [
    badge(LILAC, '#7556c9', whisk(), (f) => {
      f.r(4, 8, 5, 1, CREAM).r(3, 12, 6, 1, CREAM).r(4, 16, 5, 1, CREAM);
    }),
    badge(MUSTARD, '#c4901c', frame(32, 32).put(cupcake(0), 1, 4), plus),
    badge(MINT, '#2f9c8d', pipingBag()),
  ];

  const out = {
    'betty2.png': characterSheet((d, s) => girl(P2, d, s), girlDead(P2)),
    'george.png': characterSheet(cookie, cookieDead()),
    'bomb.png': sheet(140, 28, [0, 1, 2, 3, 4].map(cupcake), 28, 28),
    'fire.png': sheet(
      766,
      38,
      Array.from({ length: 20 }, (_, i) => cream(i)),
      38,
      38,
    ),
    'bonuses.png': sheet(96, 32, bonus, 32, 32),
    'tile_grass.png': sheet(32, 32, [floorTile()], 32, 32),
    'tile_wall.png': sheet(32, 32, [ovenTile()], 32, 32),
    'tile_wood.png': sheet(32, 32, [boxTile()], 32, 32),
  };

  const result = Object.fromEntries(
    Object.entries(out).map(([name, c]) => [name, c.toDataURL('image/png')]),
  );

  if (withPreview) {
    // Hoja de revisión a 3x sobre el suelo del juego: no se publica.
    const scale = 3;
    const v = document.createElement('canvas');
    v.width = 800 * scale;
    v.height = 340 * scale;
    const x = v.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#23777b';
    x.fillRect(0, 0, v.width, v.height);
    const place = (name, px, py) =>
      x.drawImage(
        out[name],
        px * scale,
        py * scale,
        out[name].width * scale,
        out[name].height * scale,
      );
    place('betty2.png', 0, 0);
    place('george.png', 200, 0);
    place('bomb.png', 600, 0);
    place('bonuses.png', 600, 40);
    place('tile_grass.png', 600, 80);
    place('tile_wall.png', 640, 80);
    place('tile_wood.png', 680, 80);
    place('fire.png', 0, 250);
    result.preview = v.toDataURL('image/png');
  }
  return result;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const images = await page.evaluate(drawAll, Boolean(preview));
  mkdirSync(outDir, { recursive: true });
  for (const [name, url] of Object.entries(images)) {
    const data = Buffer.from(url.split(',')[1], 'base64');
    if (name === 'preview') writeFileSync(preview, data);
    else if (outDir === gameImg && EXTERNAL.has(name)) continue;
    else writeFileSync(resolve(outDir, name), data);
    console.log(name === 'preview' ? preview : name, data.length, 'bytes');
  }
} finally {
  await browser.close();
}
