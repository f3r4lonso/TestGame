import {
  createGame, insertTile, movePlayer, previewInsertion, reachableCells, rotateSpare,
} from './engine.js';
import { chooseBotTurn } from './bot.js';

const byId = (id) => document.getElementById(id);
const setup = byId('setup');
const mode = byId('game-mode');
const playerCount = byId('player-count');
const board = byId('board');
const reveal = byId('reveal');
const confirm = byId('confirm');
const forecast = byId('forecast');
const stay = byId('stay');
const restart = byId('restart');
const WORM_STEP_MS = 100;
const BOT_PAUSE_MS = 450;
const WORM_ICON = './worm.svg';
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
let solo = true;
let match = 0;
let lastBotMove = '';

const isBot = () => solo && game.active !== 0;
const canPlay = () => !resolving && !privateTurn && !isBot();
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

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
  const canMove = canPlay() && game.phase === 'move';
  const destinations = new Set(canMove ? reachableCells(game) : []);
  const canInsert = canPlay() && game.phase === 'insert';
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
    element.classList.toggle('movable', movable);
    element.classList.toggle('worm-here', worm === cell);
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
      const marker = document.createElement('img');
      marker.className = 'worm-marker';
      marker.src = WORM_ICON;
      marker.alt = '';
      element.append(marker);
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
    const role = solo ? (index === 0 ? ' (tú)' : ' (Bot)') : '';
    row.append(playerPiece(index), `${player.name}${role}: ${lives} · ${player.completed}/${player.cards.length}`);
    roster.append(row);
  });
}

function wormMessage(path, captured, preview) {
  if (captured !== null) {
    const { name, lives } = game.players[captured];
    if (preview) {
      const own = captured === game.active && !isBot();
      return `El gusano alcanzaría a ${name}${own ? ' (tu ficha)' : ''}.`;
    }
    return lives ? `El gusano atrapó a ${name}: vuelve a su base.` : `El gusano atrapó a ${name}: pierde su última vida.`;
  }
  if (!path.length) return 'El gusano no tiene cómo acercarse con este deslizamiento.';
  if (!preview) return 'El gusano pasó sin capturar a nadie.';
  const distance = path.length === 1 ? 'una casilla' : `${path.length} casillas`;
  return `El gusano avanzaría ${distance} sin capturar a nadie.`;
}

function renderCard(player, objective, note) {
  const deck = byId('objective');
  deck.replaceChildren();
  deck.hidden = !player;
  if (!player) return;

  const card = document.createElement('div');
  card.className = 'mission-card';
  const label = document.createElement('span');
  label.className = 'card-kicker';
  label.textContent = objective ? 'Carta activa' : 'Misión completa';
  const title = document.createElement('strong');
  title.className = 'card-title';
  title.textContent = objective ?? 'Vuelve a tu base';
  const target = document.createElement('span');
  target.className = 'card-target';
  target.textContent = objective ? `◆ ${goalNumbers.get(objective)}` : `⌂ ${game.players.indexOf(player) + 1}`;
  card.append(label, title, target);
  if (note) {
    const location = document.createElement('span');
    location.className = 'card-kicker';
    location.textContent = note;
    card.append(location);
  }
  deck.append(card);

  const pending = player.cards.length - player.completed - 1;
  if (pending > 0) {
    const back = document.createElement('div');
    back.className = 'card-back';
    const count = document.createElement('strong');
    count.textContent = pending;
    back.append(count, pending === 1 ? 'carta pendiente' : 'cartas pendientes');
    deck.append(back);
  }
}

function render() {
  const player = game.players[game.active];
  const finished = game.phase === 'finished';
  const cardOwner = solo ? game.players[0] : player;
  const showHand = !finished && cardOwner.lives > 0 && (solo || (!resolving && !privateTurn));
  const objective = showHand ? cardOwner.cards[cardOwner.completed] : null;
  const canInsert = canPlay() && game.phase === 'insert';
  const preview = selected && game.phase === 'insert'
    ? previewInsertion(game, selected.side, selected.line) : null;

  if (resolving) byId('turn').textContent = 'El gusano se mueve';
  else if (!finished) {
    byId('turn').textContent = solo && !isBot() ? `Tu turno: ${player.name}` : `Turno de ${player.name}`;
  }
  else {
    const { winner } = game.result;
    byId('turn').textContent = winner === null ? 'Nadie queda en pie' : `Gana ${game.players[winner].name}`;
  }
  const outsideBoard = objective && (preview?.spare ?? game.spare).goal === objective;
  const cardNote = outsideBoard
    ? (preview ? 'Saldrá con esta inserción' : 'Está en la loseta sobrante')
    : '';
  renderCard(showHand ? cardOwner : null, objective, cardNote);
  reveal.hidden = solo || Boolean(resolving) || showHand || finished;
  stay.hidden = !canPlay() || game.phase !== 'move';
  restart.hidden = Boolean(resolving) || (!finished && !(solo && cardOwner.lives === 0));
  byId('insertion').hidden = !canInsert;
  let instruction = '';
  if (!finished && !resolving) {
    if (isBot()) instruction = `${player.name} está jugando su turno.`;
    else if (privateTurn) instruction = 'Pasa el dispositivo a quien le toca y revela su carta.';
    else if (canInsert) instruction = 'Elige una flecha. Un punto naranja indica movimiento del gusano; «!» indica captura.';
    else instruction = 'Elige una casilla resaltada o quédate aquí.';
  }
  byId('instruction').textContent = instruction;
  const worm = preview?.worm ?? resolving?.worm ?? game.worm;
  const wormPosition = `Gusano de arena · fila ${Math.floor(worm / 7) + 1}, columna ${worm % 7 + 1}`;
  byId('worm-position').textContent = wormPosition;
  byId('event').textContent = resolving
    ? 'El gusano sigue el ruido…'
    : preview ? ''
      : game.lastWorm ? wormMessage(game.lastWorm.path, game.lastWorm.captured, false)
        : 'Al insertar una loseta avanzará hasta tres casillas.';
  byId('bot-move').textContent = lastBotMove;
  forecast.hidden = !preview;
  forecast.textContent = preview ? wormMessage(preview.path, preview.captured, true) : '';
  confirm.disabled = !preview;
  if (canInsert) {
    const spare = byId('spare-tile');
    paintTile(spare, game.spare, preview ? null : objective);
    spare.setAttribute('aria-hidden', 'true');
    const goal = game.spare.goal;
    byId('spare-label').textContent = goal ? `Loseta de entrada: ◆${goalNumbers.get(goal)} ${goal}` : 'Loseta de entrada';
  }
  renderPlayers();
  renderBoard(preview, objective);
}

function finishMove(cell) {
  game = movePlayer(game, cell);
  beginTurn();
}

function beginTurn() {
  privateTurn = !solo;
  render();
  if (game.phase === 'finished') restart.focus();
  else if (isBot()) void playBotTurn(match);
  else (privateTurn ? reveal : byId('turn')).focus({ preventScroll: true });
}

async function playBotTurn(currentMatch) {
  await wait(BOT_PAUSE_MS);
  if (currentMatch !== match) return;
  const player = game.players[game.active];
  const { side, line, rotations, cell } = chooseBotTurn(game);
  for (let count = 0; count < rotations; count++) game = rotateSpare(game);
  selected = { side, line };
  render();
  await wait(BOT_PAUSE_MS);
  if (currentMatch !== match || !await resolveInsertion(currentMatch)) return;
  if (game.phase === 'move') {
    render();
    await wait(BOT_PAUSE_MS);
    if (currentMatch !== match) return;
    lastBotMove = cell === game.players[game.active].cell
      ? `${player.name} deslizó el tablero y se quedó en su casilla.`
      : `${player.name} deslizó el tablero y movió su ficha.`;
    finishMove(cell);
  } else {
    lastBotMove = `${player.name} perdió su turno por el gusano.`;
    beginTurn();
  }
}

function syncModeOptions() {
  const local = mode.value === 'local';
  byId('count-label').textContent = local ? 'Jugadores en este dispositivo' : 'Rivales';
  for (const option of playerCount.options) {
    const count = Number(option.value) - 1;
    option.textContent = local ? `${option.value} jugadores` : count === 1 ? '1 bot' : `${count} bots`;
  }
}

mode.addEventListener('change', syncModeOptions);
syncModeOptions();

setup.addEventListener('submit', (event) => {
  event.preventDefault();
  match++;
  solo = mode.value === 'solo';
  game = createGame(Number(playerCount.value));
  const goals = [...game.board, game.spare].map((tile) => tile.goal).filter(Boolean);
  goalNumbers = new Map(goals.sort().map((goal, index) => [goal, index + 1]));
  selected = null;
  resolving = null;
  lastBotMove = '';
  setup.hidden = true;
  byId('game').hidden = false;
  beginTurn();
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

async function resolveInsertion(currentMatch) {
  const preview = previewInsertion(game, selected.side, selected.line);
  if (!preview) return false;
  game = insertTile(game, selected.side, selected.line);
  selected = null;
  privateTurn = !solo && game.phase !== 'move';
  const steps = game.lastWorm.path.length;
  if (steps && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resolving = preview;
    render();
    await wait(steps * WORM_STEP_MS);
    if (currentMatch !== match) return false;
    resolving = null;
  }
  return true;
}

confirm.addEventListener('click', async () => {
  if (!selected || !canPlay() || !await resolveInsertion(match)) return;
  if (game.phase === 'move') {
    render();
    stay.focus();
  } else beginTurn();
});

stay.addEventListener('click', () => finishMove(game.players[game.active].cell));
restart.addEventListener('click', () => {
  match++;
  byId('game').hidden = true;
  setup.hidden = false;
  mode.focus();
});
