const SIZE = 7;
const LAST = SIZE - 1;
const CELL_COUNT = SIZE * SIZE;
const STARTING_LIVES = 3;
const WORM_RANGE = 3;

const UP = 1;
const RIGHT = 2;
const DOWN = 4;
const LEFT = 8;
const DIRECTIONS = [
  [-1, 0, UP, DOWN],
  [0, 1, RIGHT, LEFT],
  [1, 0, DOWN, UP],
  [0, -1, LEFT, RIGHT],
];

const CHARACTERS = [
  ['Paul Atreides', 0],
  ['Chani', CELL_COUNT - 1],
  ['Stilgar', LAST],
  ['Dama Jessica', LAST * SIZE],
];
const FIXED_EXITS = [
  RIGHT | DOWN, RIGHT | DOWN | LEFT, RIGHT | DOWN | LEFT, DOWN | LEFT,
  UP | RIGHT | DOWN, UP | RIGHT | DOWN, RIGHT | DOWN | LEFT, UP | DOWN | LEFT,
  UP | RIGHT | DOWN, UP | RIGHT | LEFT, UP | DOWN | LEFT, UP | DOWN | LEFT,
  UP | RIGHT, UP | RIGHT | LEFT, UP | RIGHT | LEFT, UP | LEFT,
];
const FIXED_GOALS = [
  'Escudo Holtzman', 'Ornitóptero', 'Cuchillo crys', 'Anillo de los Atreides',
  'Gom jabbar', 'Agua de Vida', 'Caja del dolor', 'Mapa de Arrakis',
  'Estación de especia', 'Baliza de la Cofradía', 'Cosechadora', 'Trono imperial',
];
const MOBILE_GOALS = [
  'Especia melange', 'Destiltraje', 'Martilleador', 'Gancho de jinete',
  'Catalejo', 'Aguja maula', 'Pistola láser', 'Sonda fremen',
  'Trampa de viento', 'Sello de un sietch', 'Depósito de agua', 'Manual de supervivencia',
];
const MOBILE_STOCK = [
  { exits: UP | DOWN, count: 13, withGoal: 0 },
  { exits: UP | RIGHT, count: 15, withGoal: 6 },
  { exits: UP | RIGHT | DOWN, count: 6, withGoal: 6 },
];

const INSERTIONS = {
  top: { start: (line) => line, step: SIZE, opposite: 'bottom' },
  right: { start: (line) => line * SIZE + LAST, step: -1, opposite: 'left' },
  bottom: { start: (line) => LAST * SIZE + line, step: -SIZE, opposite: 'top' },
  left: { start: (line) => line * SIZE, step: 1, opposite: 'right' },
};

function rotate(exits) {
  return ((exits << 1) & (UP | RIGHT | DOWN | LEFT)) | (exits >> 3);
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const swap = Math.floor(random() * (i + 1));
    [items[i], items[swap]] = [items[swap], items[i]];
  }
  return items;
}

export function createGame(count, random = Math.random) {
  if (!Number.isInteger(count) || count < 2 || count > CHARACTERS.length) {
    throw new RangeError('El laberinto admite entre 2 y 4 jugadores.');
  }

  const mobile = [];
  let mobileGoal = 0;
  for (const { exits, count, withGoal } of MOBILE_STOCK) {
    for (let i = 0; i < count; i++) {
      let orientation = exits;
      const turns = Math.floor(random() * DIRECTIONS.length);
      for (let turn = 0; turn < turns; turn++) orientation = rotate(orientation);
      mobile.push({
        exits: orientation,
        fixed: false,
        goal: i < withGoal ? MOBILE_GOALS[mobileGoal++] : null,
      });
    }
  }
  shuffle(mobile, random);

  let fixedIndex = 0;
  let fixedGoal = 0;
  const board = Array.from({ length: CELL_COUNT }, (_, cell) => {
    const row = Math.floor(cell / SIZE);
    const col = cell % SIZE;
    if (row % 2 !== 0 || col % 2 !== 0) return mobile.pop();

    const isBase = (row === 0 || row === LAST) && (col === 0 || col === LAST);
    return {
      exits: FIXED_EXITS[fixedIndex++],
      fixed: true,
      goal: isBase ? null : FIXED_GOALS[fixedGoal++],
    };
  });

  const deck = shuffle([...FIXED_GOALS, ...MOBILE_GOALS], random);
  const handSize = deck.length / count;
  const players = CHARACTERS.slice(0, count).map(([name, base], i) => ({
    name,
    base,
    cell: base,
    lives: STARTING_LIVES,
    cards: deck.slice(i * handSize, (i + 1) * handSize),
    completed: 0,
  }));
  return {
    board,
    spare: mobile.pop(),
    players,
    worm: Math.floor(CELL_COUNT / 2),
    active: 0,
    phase: 'insert',
    lastInsertion: null,
    lastWorm: null,
    result: null,
  };
}

export function rotateSpare(game) {
  if (game.phase !== 'insert') return game;
  return { ...game, spare: { ...game.spare, exits: rotate(game.spare.exits) } };
}

// BFS conserva el orden arriba, derecha, abajo e izquierda al resolver empates.
function search(board, start, target) {
  const parents = new Map([[start, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    if (cell === target) break;
    const row = Math.floor(cell / SIZE);
    const col = cell % SIZE;
    for (const [dr, dc, exit, entry] of DIRECTIONS) {
      if (!(board[cell].exits & exit)) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextRow >= SIZE || nextCol < 0 || nextCol >= SIZE) continue;

      const next = nextRow * SIZE + nextCol;
      if (parents.has(next) || !(board[next].exits & entry)) continue;
      parents.set(next, cell);
      queue.push(next);
    }
  }
  return parents;
}

export function gridDistance(a, b) {
  return Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs(a % SIZE - b % SIZE);
}

function wormPath(board, origin, target) {
  const parents = search(board, origin, target);
  let destination = target;
  if (!parents.has(target)) {
    destination = origin;
    let bestDistance = gridDistance(origin, target);
    for (const cell of parents.keys()) {
      const distance = gridDistance(cell, target);
      if (distance < bestDistance) {
        destination = cell;
        bestDistance = distance;
      }
    }
  }

  const path = [];
  for (let cell = destination; cell !== origin; cell = parents.get(cell)) path.push(cell);
  return path.reverse().slice(0, WORM_RANGE);
}

export function previewInsertion(game, side, line) {
  if (game.phase !== 'insert' || !Object.hasOwn(INSERTIONS, side)
      || !Number.isInteger(line) || line < 1 || line >= LAST || line % 2 === 0) return null;

  const { start, step, opposite } = INSERTIONS[side];
  const last = game.lastInsertion;
  if (last?.side === opposite && last.line === line) return null;

  const entry = start(line);
  const lane = Array.from({ length: SIZE }, (_, i) => entry + i * step);
  const board = game.board.slice();
  const spare = board[lane[LAST]];
  for (let i = LAST; i > 0; i--) board[lane[i]] = board[lane[i - 1]];
  board[entry] = game.spare;

  function shifted(cell) {
    const i = lane.indexOf(cell);
    return i < 0 ? cell : lane[(i + 1) % SIZE];
  }

  const players = game.players.map((player) => ({ ...player, cell: shifted(player.cell) }));
  const worm = shifted(game.worm);
  const path = [];
  for (const cell of wormPath(board, worm, entry)) {
    path.push(cell);
    for (let offset = 0; offset < players.length; offset++) {
      const index = (game.active + offset) % players.length;
      const player = players[index];
      if (player.lives > 0 && player.cell === cell && player.base !== cell) {
        return { board, spare, players, worm, path, captured: index };
      }
    }
  }
  return { board, spare, players, worm, path, captured: null };
}

function endTurn(game) {
  const { active, players } = game;
  for (let offset = 1; offset <= players.length; offset++) {
    const next = (active + offset) % players.length;
    if (players[next].lives > 0) return { ...game, active: next, phase: 'insert' };
  }
  return { ...game, phase: 'finished', result: { winner: null } };
}

export function insertTile(game, side, line) {
  const preview = previewInsertion(game, side, line);
  if (!preview) return game;

  const { board, spare, players, worm: origin, path, captured } = preview;
  if (captured !== null) {
    const player = players[captured];
    player.lives--;
    player.cell = player.lives > 0 ? player.base : null;
  }

  const next = {
    ...game,
    board,
    spare,
    players,
    worm: path.at(-1) ?? origin,
    phase: 'move',
    lastInsertion: { side, line },
    lastWorm: { path, captured, origin },
  };
  return captured === game.active ? endTurn(next) : next;
}

export function reachableCells(game) {
  if (game.phase !== 'move') return [];
  const { cell } = game.players[game.active];
  return cell === null ? [] : [...search(game.board, cell).keys()];
}

export function movePlayer(game, cell) {
  if (!reachableCells(game).includes(cell)) return game;

  const players = game.players.slice();
  const player = { ...players[game.active], cell };
  if (player.completed < player.cards.length
      && game.board[cell].goal === player.cards[player.completed]) player.completed++;
  players[game.active] = player;

  const next = { ...game, players };
  if (player.completed === player.cards.length && cell === player.base) {
    return { ...next, phase: 'finished', result: { winner: game.active } };
  }
  return endTurn(next);
}
