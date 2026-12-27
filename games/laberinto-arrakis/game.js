import { createGame, insertTile, movePlayer, previewInsertion, rotateSpare } from './engine.js';
import { chooseBotTurn } from './bot.js';
import { cardArt, goalIcon, goalNumber, portraits } from './art.js';
import { createBoard } from './board.js?v=2';
import { setupZoom } from './zoom.js';
import { animateWorm } from './worm.js';

const byId = id => document.getElementById(id);
const setup = byId('setup');
const mode = byId('game-mode');
const playerCount = byId('player-count');
const reveal = byId('reveal');
const confirm = byId('confirm');
const forecast = byId('forecast');
const stay = byId('stay');
const restart = byId('restart');
const zoom = setupZoom(byId('viewport'), byId('zoom'));
let animation;
const BOT_PAUSE_MS = 450;

let game;
let privateTurn = true;
let selected = null;
let resolving = null;
let solo = true;
let match = 0;
let lastBotMove = '';

const isBot = () => solo && game.active !== 0;
const canPlay = () => !resolving && !privateTurn && !isBot();
const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
const { renderBoard, paintTile } = createBoard({
  board: byId('board'),
  select(choice) {
    selected = choice;
    render();
  },
  finishMove,
});

function image(src, className) {
  const img = document.createElement('img');
  img.className = className;
  img.alt = '';
  img.src = src;
  return img;
}

function span(className, text) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

function renderPlayers() {
  const roster = byId('players');
  const players = resolving?.players ?? game.players;
  roster.replaceChildren(...players.map((player, index) => {
    const row = document.createElement('li');
    const lives = player.lives ? `${player.lives} ${player.lives === 1 ? 'vida' : 'vidas'}` : 'sin vidas';
    const role = solo ? (index === 0 ? ' (tú)' : ' (Bot)') : '';
    const score = `${player.completed}/${player.cards.length}`;
    row.title = `${player.name}${role}: ${lives} · ${score}`;
    if (game.active === index) row.setAttribute('aria-current', 'true');
    row.classList.toggle('eliminated', !player.lives);
    const drops = span('lives', '');
    for (let i = 0; i < 3; i++) {
      drops.append(image(`./assets/ui/life-${i < player.lives ? 'full' : 'empty'}.png`, 'drop'));
    }
    const progress = span('progress', score);
    progress.setAttribute('aria-hidden', 'true');
    row.append(span('sr-only', row.title), image(`./assets/players/${portraits[index]}.webp`, 'portrait'),
      image(`./assets/players/p${index + 1}-pawn.png`, 'badge'), drops, progress);
    return row;
  }));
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
  if (!path.length) return 'El gusano no se acerca con este deslizamiento.';
  if (!preview) return 'El gusano pasó sin capturar a nadie.';
  const distance = path.length === 1 ? 'una casilla' : `${path.length} casillas`;
  return `El gusano avanzaría ${distance} sin capturar a nadie.`;
}

function renderCard(player, objective, note) {
  const deck = byId('objective');
  deck.replaceChildren();
  deck.hidden = !player;
  if (!player) return;
  const card = document.createElement('button');
  card.type = 'button';
  card.disabled = Boolean(note || resolving);
  card.addEventListener('click', () => {
    const selector = objective ? '.active-goal' : `.base[src$="p${base}-base.png"]`;
    zoom.locate(byId('board').querySelector(selector));
  });
  card.className = 'mission-card';
  const base = game.players.indexOf(player) + 1;
  const art = objective ? cardArt(objective) : './assets/board/camp.webp';
  const icon = objective ? goalIcon(objective) : `./assets/players/p${base}-base.png`;
  const target = span('card-target', objective ? goalNumber(objective) : base);
  target.prepend(image(icon, 'symbol'));
  card.append(image(art, 'card-art'), span('card-kicker', objective ? 'Carta activa' : 'Misión completa'),
    span('card-title', objective ?? 'Vuelve a tu base'), target);
  card.append(span('card-note', note || 'Toca para localizar'));
  deck.append(card);
  const pending = player.cards.length - player.completed - 1;
  if (pending > 0) {
    const back = span('card-back', '');
    back.append(span('remaining', pending), span('sr-only', pending === 1 ? ' carta pendiente' : ' cartas pendientes'));
    back.title = `${pending} por descubrir`;
    deck.append(back);
  }
}

function render() {
  const player = game.players[game.active];
  const finished = game.phase === 'finished' && !resolving;
  const cardOwner = solo ? game.players[0] : player;
  const showHand = !finished && cardOwner.lives > 0 && (solo || (!resolving && !privateTurn));
  const objective = showHand ? cardOwner.cards[cardOwner.completed] : null;
  const canInsert = canPlay() && game.phase === 'insert';
  byId('zoom').disabled = Boolean(resolving);
  byId('zoom').hidden = finished;
  const preview = selected && game.phase === 'insert'
    ? previewInsertion(game, selected.side, selected.line) : null;

  if (resolving) byId('turn').textContent = 'El gusano se mueve';
  else if (!finished) {
    byId('turn').textContent = solo && !isBot() ? `Tu turno: ${player.name}` : `Turno de ${player.name}`;
  } else {
    const { winner } = game.result;
    byId('turn').textContent = winner === null ? 'Nadie queda en pie' : `Gana ${game.players[winner].name}`;
    document.body.dataset.scene = winner === null || (solo && winner !== 0) ? 'defeat' : 'victory';
  }
  const outsideBoard = objective && (preview?.spare ?? game.spare).goal === objective;
  const cardNote = outsideBoard
    ? (preview ? 'Saldrá con esta inserción' : 'Está en la loseta sobrante') : '';
  renderCard(showHand ? cardOwner : null, objective, cardNote);
  reveal.hidden = solo || Boolean(resolving) || showHand || finished;
  stay.hidden = !canPlay() || game.phase !== 'move';
  restart.hidden = Boolean(resolving) || (!finished && !(solo && cardOwner.lives === 0));
  byId('insertion').hidden = !canInsert;
  let instruction = '';
  if (!finished && !resolving) {
    if (isBot()) instruction = `${player.name} está jugando su turno.`;
    else if (privateTurn) instruction = 'Pasa el dispositivo a quien le toca y revela su carta.';
    else if (canInsert) instruction = preview
      ? 'Confirma la entrada o prueba otra flecha.'
      : 'Gira si hace falta y toca una flecha para insertar.';
    else instruction = 'Toca una casilla turquesa para moverte o quédate.';
  }
  byId('instruction').textContent = instruction;
  const worm = preview?.worm ?? resolving?.worm ?? game.worm;
  byId('worm-position').textContent = `Gusano de arena · fila ${Math.floor(worm / 7) + 1}, columna ${worm % 7 + 1}`;
  byId('event').textContent = resolving
    ? 'El gusano sigue el ruido…'
    : preview ? ''
      : game.lastWorm ? wormMessage(game.lastWorm.path, game.lastWorm.captured, false)
        : 'Gusano: • avanza hasta 3 casillas · ! atrapa.';
  byId('bot-move').textContent = lastBotMove;
  forecast.hidden = !preview;
  forecast.textContent = preview ? wormMessage(preview.path, preview.captured, true) : '';
  confirm.disabled = !preview;
  if (canInsert) {
    const spare = byId('spare-tile');
    paintTile(spare, game.spare, preview ? null : objective);
    spare.setAttribute('aria-hidden', 'true');
    const goal = game.spare.goal;
    byId('spare-label').textContent = goal ? `Entrada: ${goalNumber(goal)} · ${goal}` : 'Loseta de entrada';
  } else byId('spare-tile').replaceChildren();
  renderPlayers();
  renderBoard({ game, preview, resolving, objective, selected, canPlay: canPlay(), wormMessage });
}

function finishMove(cell) {
  game = movePlayer(game, cell);
  beginTurn();
}

function beginTurn() {
  zoom.reset();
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
setup.querySelector('.primary').disabled = false;
byId('help').addEventListener('click', () => byId('guide').showModal());

setup.addEventListener('submit', event => {
  event.preventDefault();
  match++;
  solo = mode.value === 'solo';
  game = createGame(Number(playerCount.value));
  selected = null;
  resolving = null;
  lastBotMove = '';
  setup.hidden = true;
  document.body.dataset.scene = 'play';
  byId('game').hidden = false;
  beginTurn();
});

reveal.addEventListener('click', () => {
  privateTurn = false;
  render();
  byId('turn').focus({ preventScroll: true });
});

byId('rotate').addEventListener('click', () => {
  game = rotateSpare(game);
  render();
});

async function resolveInsertion(currentMatch) {
  const preview = previewInsertion(game, selected.side, selected.line);
  if (!preview) return false;
  zoom.reset();
  game = insertTile(game, selected.side, selected.line);
  selected = null;
  privateTurn = !solo && game.phase !== 'move';
  if (preview.path.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animation = new AbortController();
    resolving = preview;
    render();
    await animateWorm(byId('board'), preview, animation.signal);
    if (currentMatch !== match) return false;
    animation = null;
    resolving = null;
  }
  return true;
}

confirm.addEventListener('click', async () => {
  if (!selected || !canPlay() || !await resolveInsertion(match)) return;
  if (game.phase === 'move') {
    render();
    stay.focus({ preventScroll: true });
  } else beginTurn();
});

stay.addEventListener('click', () => finishMove(game.players[game.active].cell));
function returnToMenu() {
  match++;
  animation?.abort();
  animation = null;
  resolving = null;
  byId('game').hidden = true;
  byId('objective').replaceChildren();
  byId('spare-tile').replaceChildren();
  byId('board').querySelectorAll('.board-tile').forEach(tile => tile.remove());
  document.body.dataset.scene = 'menu';
  setup.hidden = false;
  mode.focus();
}
restart.addEventListener('click', returnToMenu);
byId('menu').addEventListener('click', returnToMenu);
