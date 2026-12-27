import { gridDistance, insertTile, reachableCells, rotateSpare } from './engine.js';

const SIDES = ['top', 'right', 'bottom', 'left'];
const OPPOSITE = { top: 'bottom', right: 'left', bottom: 'top', left: 'right' };
const ROTATIONS = 4;
const SPARE_GOAL_PENALTY = 2;
const STAY_PENALTY = 1.25;
const VARIATION = 0.5;

function insertionSlots(size) {
  const slots = [];
  const last = size - 1;
  for (let line = 1; line < last; line += 2) {
    const entries = [line, line * size + last, last * size + line, line * size];
    SIDES.forEach((side, i) => slots.push({ side, line, entry: entries[i] }));
  }
  return slots;
}

function better(score, best) {
  for (let i = 0; i < score.length; i++) {
    if (score[i] !== best[i]) return score[i] > best[i];
  }
  return false;
}

export function chooseBotTurn(game, random = Math.random) {
  const { active, board, lastInsertion, phase, spare, worm } = game;
  const player = game.players[active];
  if (phase !== 'insert' || player.lives <= 0) return null;

  const objective = player.cards[player.completed];
  // El motor simula el turno con fichas públicas, sin acceder a manos rivales.
  let rotated = {
    active, board, lastInsertion, phase, spare, worm,
    players: game.players.map(({ base, cell, lives }) => ({ base, cell, lives })),
  };
  const slots = insertionSlots(Math.sqrt(board.length));
  const tried = new Set();
  let best = null;
  let bestScore = [];

  function consider(turn, score) {
    if (!best || better(score, bestScore)) {
      best = turn;
      bestScore = score;
    }
  }

  for (let rotations = 0; rotations < ROTATIONS; rotations++, rotated = rotateSpare(rotated)) {
    if (tried.has(rotated.spare.exits)) continue;
    tried.add(rotated.spare.exits);

    for (const { side, line } of slots) {
      const next = insertTile(rotated, side, line);
      if (next === rotated) continue;

      const captured = next.lastWorm.captured;
      if (captured === active) {
        consider({ side, line, rotations, cell: null }, [0, random()]);
        continue;
      }

      const target = objective === undefined
        ? player.base
        : next.board.findIndex((tile) => tile.goal === objective);
      // Si el objetivo salió, estimar dónde podría volver sin deshacer la jugada.
      const futureEntries = target === -1
        ? slots.filter((slot) => slot.side !== OPPOSITE[side] || slot.line !== line)
        : [];
      for (const cell of reachableCells(next)) {
        const distance = target === -1
          ? SPARE_GOAL_PENALTY + Math.min(...futureEntries.map(({ entry }) => gridDistance(cell, entry)))
          : gridDistance(cell, target);
        const stays = cell === player.cell || cell === next.players[active].cell;
        const progress = -distance - (stays ? STAY_PENALTY : 0) + random() * VARIATION;
        consider({ side, line, rotations, cell }, [1, Number(cell === target), Number(captured !== null), progress]);
      }
    }
  }
  return best;
}
