// Una máquina recreativa: un botón que abre su juego.
import { cabinetArt, cabinetColors } from './assets/cabinet-art.js';
import { bossTv } from './assets/boss-tv.js';
import { CATEGORY_LABELS, playersLabel } from './catalog.js';
import { bestScore } from './storage.js';

const points = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });

// Mueble de 200 x 360. Los colores del esmalte los pone style.css.
// `.screen` y `.slot` marcan la pantalla y la ranura: player.js y hallway.js las miden en vez de
// copiar medidas. La pantalla es un rectángulo aparte porque el <svg> del dibujo mide también lo
// que asoma y recorta (las olas de Acorazado, por ejemplo).
function furniture(game, doorX) {
  const star = game.featured
    ? '<path class="star" d="M100-19l6 12 13 2-10 9 3 13-12-6-12 6 3-13-10-9 13-2z"/>'
    : '';
  return `
    <ellipse cx="100" cy="353" rx="112" ry="9" fill="#150e30"/>
    <path d="M14 346h172v12H14z" fill="#150e30"/>
    <path class="enamel" d="M18 8Q100-6 182 8L190 130 178 200 192 236V350H8V236L22 200 10 130Z"/>
    <path class="stripe" d="M11 296l52-52h26l-78 78zM11 347l103-103h12L23 347z"/>
    <path d="M24 14l-7 116 9 54h4l-8-54 7-116z" fill="#fff" opacity=".3"/>
    <rect x="20" y="17" width="160" height="39" rx="7" fill="#201744"/>
    <rect x="20" y="14" width="160" height="38" rx="7" fill="#fff1d2"/>
    <rect x="21" y="62" width="158" height="130" rx="13" fill="#201744"/>
    <svg x="30" y="71" width="140" height="110" viewBox="0 0 140 110">${cabinetArt(game.id)}</svg>
    <rect class="screen" x="30" y="71" width="140" height="110" fill="none"/>
    <path d="M34 71h38L34 128z" fill="#fff" opacity=".12"/>
    <rect x="27" y="68" width="146" height="116" rx="12" fill="none" stroke="#201744" stroke-width="8"/>
    <path d="M22 200h156l14 36H8z" fill="#201744"/>
    <path d="M8 236h184v8H8z" fill="#f7c23c"/>
    <ellipse cx="56" cy="222" rx="15" ry="6" fill="#0d0821"/>
    <g class="stick">
      <path d="M53 198h6v24h-6z" fill="#cfd5dd"/>
      <circle cx="56" cy="195" r="11" fill="#e9472f"/><circle cx="52" cy="191" r="3" fill="#fff"/>
    </g>
    <path d="M95.5 220h17v4a8.5 8.5 0 0 1-17 0z" fill="#a8740c"/>
    <path d="M120.5 214h17v4a8.5 8.5 0 0 1-17 0z" fill="#2a8c81"/>
    <path d="M145.5 218h17v4a8.5 8.5 0 0 1-17 0z" fill="#8f2114"/>
    <g class="pads">
      <circle cx="104" cy="220" r="8.5" fill="#f7c23c"/>
      <circle cx="129" cy="214" r="8.5" fill="#4dc9b8"/>
      <circle cx="154" cy="218" r="8.5" fill="#e9472f"/>
    </g>
    <g class="door" transform="translate(${doorX} 260)">
      <rect width="64" height="74" rx="6" fill="#201744"/>
      <rect x="5" y="5" width="54" height="64" rx="3" fill="#3b2f6b"/>
      <path d="M11 11h18v26H11zM35 11h18v26H35z" fill="#f7c23c"/>
      <path class="slot" d="M18 15h4v18h-4z" fill="#201744"/>
      <path d="M42 15h4v18h-4z" fill="#201744"/>
      <rect x="17" y="46" width="30" height="17" rx="3" fill="#150e30"/>
    </g>
    ${star}`;
}

function label(className, text) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

export function createCabinet(game, { onOpen }) {
  const cabinet = document.createElement('button');
  const isBossTv = game.id === 'mundial-2026';
  cabinet.type = 'button';
  cabinet.className = 'cabinet';
  cabinet.dataset.game = game.id;
  cabinet.style.setProperty('--enamel', cabinetColors[game.id]);
  cabinet.setAttribute(
    'aria-label',
    [
      `Jugar a ${game.title}`,
      ...(isBossTv ? ['Tele del jefe'] : []),
      CATEGORY_LABELS[game.category],
      playersLabel(game.players),
      ...(game.featured ? ['Juego estrella'] : []),
      ...(game.external ? ['Web externa'] : []),
      game.desc,
    ].join('. '),
  );

  const keepsRecord = bestScore(game.id) !== undefined;
  // La puerta de las monedas deja sitio al papel o a la placa.
  const doorX = keepsRecord || game.external ? 22 : 68;
  // Dibujo propio, sin textos ni datos externos: se puede insertar como HTML.
  const drawing = isBossTv ? bossTv(cabinetArt(game.id)) : furniture(game, doorX);
  cabinet.innerHTML = `<svg class="furniture" viewBox="0 0 200 360" preserveAspectRatio="none" aria-hidden="true">${drawing}</svg>`;

  const title = label('cabinet-title', game.title);
  title.style.setProperty('--letters', game.title.length);
  cabinet.append(title);

  if (game.external) cabinet.append(label('external', 'Web externa'));
  if (keepsRecord) {
    const record = label('record', '');
    record.id = `record-${game.id}`;
    cabinet.append(record);
    cabinet.setAttribute('aria-describedby', record.id);
    refreshRecord(cabinet, game.id);
  }

  cabinet.addEventListener('click', () => onOpen(game, cabinet));
  return cabinet;
}

export function refreshRecord(cabinet, gameId) {
  const record = cabinet.querySelector('.record');
  if (!record) return;
  const best = bestScore(gameId);
  record.textContent = best === null ? 'Sin récord' : `Tu récord: ${points.format(best)}`;
}
