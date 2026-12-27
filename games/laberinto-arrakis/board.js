import { previewInsertion, reachableCells } from './engine.js';
import { cardArt, goalIcon } from './art.js';

const edges = [
  { side: 'top', direction: 'arriba', label: 'Desde arriba, columna', slot: (line) => [1, line + 2] },
  { side: 'right', direction: 'derecha', label: 'Desde la derecha, fila', slot: (line) => [line + 2, 9] },
  { side: 'bottom', direction: 'abajo', label: 'Desde abajo, columna', slot: (line) => [9, line + 2] },
  { side: 'left', direction: 'izquierda', label: 'Desde la izquierda, fila', slot: (line) => [line + 2, 1] },
];
const neighborOffsets = [-7, 1, 7, -1];

// Máscaras de salidas (arriba=1, derecha=2, abajo=4, izquierda=8) en giros horarios.
const orientations = {
  I: [5, 10],
  L: [3, 6, 12, 9],
  T: [7, 14, 13, 11],
};
const tileArt = new Map();
for (const [shape, masks] of Object.entries(orientations)) {
  masks.forEach((mask, turns) => tileArt.set(mask, { shape, turns }));
}

function image(className, src) {
  const img = document.createElement('img');
  img.className = className;
  img.src = src;
  img.alt = '';
  img.draggable = false;
  return img;
}

function playerPiece(index) {
  const piece = image('piece', `./assets/players/p${index + 1}-pawn.png`);
  piece.dataset.player = index;
  return piece;
}

function paintTile(element, tile, objective) {
  const { shape, turns } = tileArt.get(tile.exits);
  const art = image('tile-art', `./assets/board/tiles/${shape}.png`);
  art.addEventListener('error', () => {
    const passages = [];
    edges.forEach(({ side }, direction) => {
      if (!(tile.exits & (1 << direction))) return;
      const passage = document.createElement('span');
      passage.className = `passage ${side}`;
      passages.push(passage);
    });
    art.replaceWith(...passages);
  }, { once: true });
  art.style.transform = `rotate(${turns * 90}deg)`;
  element.replaceChildren(art);
  element.classList.toggle('fixed', Boolean(tile.fixed));
  if (tile.goal) {
    const goal = document.createElement('span');
    goal.className = 'goal';
    goal.classList.toggle('active-goal', tile.goal === objective);
    const art = image('goal-icon', cardArt(tile.goal));
    art.addEventListener('error', () => { art.src = goalIcon(tile.goal); }, { once: true });
    goal.append(art);
    element.append(goal);
  }
}

function cellName(tile, cell, tiles) {
  const row = Math.floor(cell / 7) + 1;
  const column = cell % 7 + 1;
  const passages = edges.filter((_, direction) => tile.exits & (1 << direction));
  const exits = passages.map(({ direction }) => direction);
  const names = [`Fila ${row}, columna ${column}`, `pasillos: ${exits.join(', ')}`];
  if (tile.goal) names.push(tile.goal);
  const base = tiles.players.find((player) => player.base === cell);
  if (base) names.push(`base de ${base.name}`);
  const occupants = tiles.players.filter((player) => player.cell === cell);
  names.push(...occupants.map((player) => player.name));
  if (tiles.worm === cell) names.push('gusano');
  return names.join('. ');
}

function wormRoute(origin, path) {
  const route = new Map();
  if (!path.length) return route;
  route.set(origin, []);
  let previous = origin;
  for (const cell of path) {
    const direction = neighborOffsets.indexOf(cell - previous);
    route.get(previous).push(edges[direction].side);
    route.set(cell, [edges[(direction + 2) % 4].side]);
    previous = cell;
  }
  return route;
}

function drawOccupants(element, cell, tiles, striking) {
  const base = tiles.players.findIndex((player) => player.base === cell);
  if (base !== -1) element.append(image('base', `./assets/players/p${base + 1}-base.png`));
  if (tiles.worm === cell) {
    element.classList.add('worm-here');
    element.classList.toggle('striking', striking);
    element.append(image('worm-marker', `./assets/worm/worm-${striking ? 'strike' : 'head'}.png`));
  }
  const pieces = document.createElement('span');
  pieces.className = 'pieces';
  tiles.players.forEach((player, index) => {
    if (player.cell === cell) pieces.append(playerPiece(index));
  });
  if (pieces.childElementCount) element.append(pieces);
}

export function createBoard({ board, select, finishMove }) {
  const arrows = edges.flatMap(({ side, label, slot }, direction) =>
    [1, 3, 5].map((line) => {
      const button = document.createElement('button');
      const [row, column] = slot(line);
      button.type = 'button';
      button.className = 'arrow';
      const icon = image('arrow-icon', './assets/ui/insert.png');
      icon.style.transform = `rotate(${(direction + 2) * 90}deg)`;
      button.append(icon);
      button.style.gridArea = `${row} / ${column}`;
      button.setAttribute('aria-label', `${label} ${line + 1}`);
      button.addEventListener('click', () => select({ side, line }));
      board.append(button);
      return { side, line, button };
    }),
  );

  function renderBoard({ game, preview, resolving, objective, selected, canPlay, wormMessage }) {
    const tiles = preview ?? resolving ?? game;
    const journey = preview ?? (resolving || game.phase === 'move' ? game.lastWorm : null);
    const route = journey ? wormRoute(preview ? preview.worm : journey.origin, journey.path) : new Map();
    const striking = Boolean(resolving && game.lastWorm.captured !== null
      && resolving.worm === game.lastWorm.path.at(-1));
    const destinations = new Set(canPlay && game.phase === 'move' ? reachableCells(game) : []);
    const canInsert = canPlay && game.phase === 'insert';
    for (const { side, line, button } of arrows) {
      const option = canInsert ? previewInsertion(game, side, line) : null;
      button.hidden = !canInsert;
      button.disabled = !option;
      let warning = '';
      let hint = '';
      if (option?.path.length) {
        warning = option.captured === null ? 'route' : 'capture';
        hint = wormMessage(option.path, option.captured, true);
      }
      button.dataset.worm = warning;
      button.setAttribute('aria-description', hint);
      button.setAttribute('aria-pressed', String(selected?.side === side && selected.line === line));
    }

    board.querySelectorAll('.board-tile').forEach((tile) => tile.remove());
    tiles.board.forEach((tile, cell) => {
      const movable = destinations.has(cell);
      const element = document.createElement(movable ? 'button' : 'div');
      element.className = 'board-tile tile';
      element.style.gridArea = `${Math.floor(cell / 7) + 2} / ${cell % 7 + 2}`;
      element.classList.toggle('destination', preview?.path.at(-1) === cell);
      const name = cellName(tile, cell, tiles);
      element.title = name;
      element.setAttribute('aria-label', name);
      if (movable) {
        element.type = 'button';
        element.classList.add('movable');
        element.addEventListener('click', () => finishMove(cell));
      }
      paintTile(element, tile, objective);
      if (route.has(cell)) {
        for (const side of ['route-center', ...route.get(cell)]) {
          const segment = document.createElement('span');
          segment.className = `worm-route ${side}`;
          element.append(segment);
        }
      }
      drawOccupants(element, cell, tiles, striking);
      board.append(element);
    });
  }

  return { renderBoard, paintTile };
}
