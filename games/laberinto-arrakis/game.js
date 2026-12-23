import {
  createGame, insertTile, movePlayer, previewInsertion, reachableCells, rotateSpare,
} from './engine.js';

const byId = (id) => document.getElementById(id);
const setup = byId('setup');
const board = byId('board');
const reveal = byId('reveal');
const confirm = byId('confirm');
const stay = byId('stay');
const restart = byId('restart');
const WORM_STEP_MS = 100;
const neighborOffsets = [-7, 1, 7, -1];
const edges = [
  { side: 'top', icon: '↓', direction: 'arriba', label: 'Desde arriba, columna', slot: (line) => [1, line + 2] },
  { side: 'right', icon: '←', direction: 'derecha', label: 'Desde la derecha, fila', slot: (line) => [line + 2, 9] },
  { side: 'bottom', icon: '↑', direction: 'abajo', label: 'Desde abajo, columna', slot: (line) => [9, line + 2] },
  { side: 'left', icon: '→', direction: 'izquierda', label: 'Desde la izquierda, fila', slot: (line) => [line + 2, 1] },
];

let game;
let privateTurn = true;
let selected = null;
let goalNumbers;
let resolving = null;

const arrows = edges.flatMap(({ side, icon, label, slot }) =>
  [1, 3, 5].map((line) => {
    const button = document.createElement('button');
    const [row, column] = slot(line);
    button.type = 'button';
    button.className = 'arrow';
    button.textContent = icon;
    button.style.gridArea = `${row} / ${column}`;
    button.setAttribute('aria-label', `${label} ${line + 1}`);
    button.addEventListener('click', () => {
      selected = { side, line };
      render();
    });
    board.append(button);
    return { side, line, button };
  }),
);

function playerPiece(playerIndex) {
  const piece = document.createElement('span');
  piece.className = 'piece';
  piece.dataset.player = playerIndex;
  piece.textContent = playerIndex + 1;
  return piece;
}

function paintTile(element, tile, objective) {
  element.replaceChildren();
  element.classList.toggle('fixed', Boolean(tile.fixed));
  edges.forEach(({ side }, direction) => {
    if (tile.exits & (1 << direction)) {
      const passage = document.createElement('span');
      passage.className = `passage ${side}`;
      element.append(passage);
    }
  });
  if (tile.goal) {
    const goal = document.createElement('span');
    goal.className = 'goal';
    goal.classList.toggle('active-goal', tile.goal === objective);
    goal.textContent = `◆${goalNumbers.get(tile.goal)}`;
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
  const base = game.players.find((player) => player.base === cell);
  if (base) names.push(`base de ${base.name}`);
  const occupants = tiles.players.filter((player) => player.cell === cell);
  names.push(...occupants.map((player) => player.name));
  if (tiles.worm === cell) names.push('gusano');
  return names.join('. ');
}

function wormRoute(origin, path) {
  const route = new Map();
  if (!path.length) return route;
  route.set(origin, { sides: [], step: 0 });
  let previous = origin;
  path.forEach((cell, index) => {
    const direction = neighborOffsets.indexOf(cell - previous);
    route.get(previous).sides.push(edges[direction].side);
    route.set(cell, { sides: [edges[(direction + 2) % 4].side], step: index });
    previous = cell;
  });
  return route;
}

function renderBoard(preview, objective) {
  const tiles = preview ?? resolving ?? game;
  const journey = preview ?? (resolving || game.phase === 'move' ? game.lastWorm : null);
  const route = journey ? wormRoute(preview ? preview.worm : journey.origin, journey.path) : new Map();
  const { worm } = tiles;
  const canMove = !resolving && !privateTurn && game.phase === 'move';
  const destinations = new Set(canMove ? reachableCells(game) : []);
  const canInsert = !privateTurn && game.phase === 'insert';
  for (const { side, line, button } of arrows) {
    const allowed = canInsert && Boolean(previewInsertion(game, side, line));
    button.hidden = !canInsert;
    button.disabled = !allowed;
    button.setAttribute('aria-pressed', String(selected?.side === side && selected.line === line));
  }
  board.querySelectorAll('.board-tile').forEach((tile) => tile.remove());
  tiles.board.forEach((tile, cell) => {
    const movable = destinations.has(cell);
    const element = document.createElement(movable ? 'button' : 'div');
    element.className = 'board-tile tile';
    element.style.gridArea = `${Math.floor(cell / 7) + 2} / ${cell % 7 + 2}`;
    element.classList.toggle('movable', movable);
    element.classList.toggle('destination', preview?.path.at(-1) === cell);
    const name = cellName(tile, cell, tiles);
    element.title = name;
    element.setAttribute('aria-label', name);
    if (movable) {
      element.type = 'button';
      element.addEventListener('click', () => finishMove(cell));
    }
    paintTile(element, tile, objective);
    const routeStep = route.get(cell);
    if (routeStep) {
      element.classList.toggle('route-animating', Boolean(resolving));
      element.style.setProperty('--route-delay', `${routeStep.step * WORM_STEP_MS}ms`);
      for (const side of ['route-center', ...routeStep.sides]) {
        const segment = document.createElement('span');
        segment.className = `worm-route ${side}`;
        element.append(segment);
      }
    }
    if (game.players.some((player) => player.base === cell)) {
      const base = document.createElement('span');
      base.className = 'base';
      base.textContent = `⌂${game.players.findIndex((player) => player.base === cell) + 1}`;
      element.append(base);
    }
    const pieces = document.createElement('span');
    pieces.className = 'pieces';
    tiles.players.forEach((player, index) => {
      if (player.cell === cell) pieces.append(playerPiece(index));
    });
    if (worm === cell) {
      const piece = document.createElement('span');
      piece.className = 'worm';
      piece.textContent = '≈';
      pieces.append(piece);
    }
    element.append(pieces);
    board.append(element);
  });
}

function renderPlayers() {
  const roster = byId('players');
  roster.replaceChildren();
  const players = resolving?.players ?? game.players;
  players.forEach((player, index) => {
    const row = document.createElement('li');
    const lives = player.lives ? `${player.lives} ${player.lives === 1 ? 'vida' : 'vidas'}` : 'sin vidas';
    row.append(playerPiece(index), `${player.name}: ${lives} · ${player.completed}/${player.cards.length}`);
    roster.append(row);
  });
}

function wormMessage(path, captured, preview) {
  if (captured !== null) {
    const { name, lives } = game.players[captured];
    if (preview) return `El gusano alcanzaría a ${name}${captured === game.active ? ' (tu ficha)' : ''}.`;
    return lives ? `El gusano atrapó a ${name}: vuelve a su base.` : `El gusano atrapó a ${name}: pierde su última vida.`;
  }
  if (!path.length) return 'El gusano se queda quieto.';
  if (!preview) return 'El gusano pasó sin capturar a nadie.';
  const distance = path.length === 1 ? 'una casilla' : `${path.length} casillas`;
  return `El gusano avanzaría ${distance} sin capturar a nadie.`;
}

function render() {
  const player = game.players[game.active];
  const finished = game.phase === 'finished';
  const showHand = !resolving && !privateTurn && !finished;
  const objective = showHand ? player.cards[player.completed] : null;
  const canInsert = showHand && game.phase === 'insert';
  const preview = selected && canInsert ? previewInsertion(game, selected.side, selected.line) : null;

  if (resolving) byId('turn').textContent = 'El gusano se mueve';
  else if (!finished) byId('turn').textContent = `Turno de ${player.name}`;
  else {
    const { winner } = game.result;
    byId('turn').textContent = winner === null ? 'Nadie queda en pie' : `Gana ${game.players[winner].name}`;
  }
  byId('objective').hidden = !showHand;
  byId('objective').textContent = !showHand
    ? ''
    : objective ? `Tu carta: ◆${goalNumbers.get(objective)} ${objective}` : 'Misión completa. Vuelve a tu base ⌂.';
  reveal.hidden = Boolean(resolving) || showHand || finished;
  stay.hidden = !showHand || game.phase !== 'move';
  restart.hidden = Boolean(resolving) || !finished;
  byId('insertion').hidden = !canInsert;
  byId('instruction').textContent = finished || resolving
    ? ''
    : privateTurn
      ? 'Pasa el dispositivo a quien le toca y revela su carta.'
      : canInsert
        ? 'Elige una flecha para ver el deslizamiento y el recorrido del gusano.'
        : 'Elige una casilla conectada por pasillos o quédate aquí.';
  byId('event').textContent = resolving
    ? 'El gusano sigue el ruido…'
    : game.lastWorm ? wormMessage(game.lastWorm.path, game.lastWorm.captured, false) : '';
  byId('forecast').textContent = preview ? wormMessage(preview.path, preview.captured, true) : '';
  confirm.disabled = !preview;
  if (canInsert) {
    const spare = byId('spare-tile');
    paintTile(spare, game.spare, objective);
    spare.setAttribute('aria-hidden', 'true');
    const goal = game.spare.goal;
    byId('spare-label').textContent = goal ? `Loseta de entrada: ◆${goalNumbers.get(goal)} ${goal}` : 'Loseta de entrada';
  }
  renderPlayers();
  renderBoard(preview, objective);
}

function finishMove(cell) {
  game = movePlayer(game, cell);
  privateTurn = true;
  render();
  (game.phase === 'finished' ? restart : reveal).focus();
}

setup.addEventListener('submit', (event) => {
  event.preventDefault();
  game = createGame(Number(byId('player-count').value));
  const goals = [...game.board, game.spare].map((tile) => tile.goal).filter(Boolean);
  goalNumbers = new Map(goals.sort().map((goal, index) => [goal, index + 1]));
  privateTurn = true;
  selected = null;
  setup.hidden = true;
  byId('game').hidden = false;
  render();
  reveal.focus();
});

reveal.addEventListener('click', () => {
  privateTurn = false;
  render();
  byId('turn').focus();
});

byId('rotate').addEventListener('click', () => {
  game = rotateSpare(game);
  render();
});

confirm.addEventListener('click', async () => {
  if (!selected) return;
  const preview = previewInsertion(game, selected.side, selected.line);
  if (!preview) return;
  game = insertTile(game, selected.side, selected.line);
  selected = null;
  privateTurn = game.phase !== 'move';
  const steps = game.lastWorm.path.length;
  if (steps && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resolving = preview;
    render();
    await new Promise((resolve) => window.setTimeout(resolve, steps * WORM_STEP_MS));
    resolving = null;
  }
  render();
  if (game.phase === 'finished') restart.focus();
  else if (privateTurn) reveal.focus();
  else stay.focus();
});

stay.addEventListener('click', () => finishMove(game.players[game.active].cell));
restart.addEventListener('click', () => {
  byId('game').hidden = true;
  setup.hidden = false;
  byId('player-count').focus();
});
