import { bossArt } from '../portal/assets/boss-art.js';
import { mountChat } from './chat.js';
import { cardIndex, scoreLabel } from './cards.js';
import { mediumBot } from './truquito/bots/medium.js';
import { sameCard } from './truquito/engine/cards.js';
import {
  actorOf,
  applyAction,
  createGame,
  handOf,
  legalActions,
  viewFor,
} from './truquito/engine/game.js';

const PLAYER = 0;
const BOSS = 1;
const BOSS_DELAY = 1500;
const calls = {
  envido: 'Envido',
  realEnvido: 'Real envido',
  faltaEnvido: 'Falta envido',
  truco: 'Truco',
  retruco: 'Retruco',
  valeCuatro: 'Vale cuatro',
};
const raises = [null, calls.truco, calls.retruco, calls.valeCuatro];
const responses = { quiero: 'Quiero', noQuiero: 'No quiero', mazo: 'Ir al mazo' };
const find = (id) => document.getElementById(id);
const format = find('format');
const table = find('mesa');
const actions = find('actions');
const notice = find('notice');
const playerHand = find('player-hand');
const bossHand = find('boss-hand');
const tricks = find('tricks');
const chat = mountChat(find('chat'), find('chat-toggle'));
const formatButtons = [...format.querySelectorAll('button[data-target]')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

let deck;
let localCard;
let game;
let betweenHands = false;
let events = [];
let botTimer;

function button(label, onClick) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

function image(card, alt) {
  const element = document.createElement('img');
  element.className = 'card';
  element.src = card
    ? `assets/cards/cartas-espanolas/${localCard(card).id.replace('_', '-')}.png`
    : `assets/${deck.back}`;
  element.alt = card ? localCard(card).label : alt;
  [element.width, element.height] = card ? [638, 928] : deck.cardSize;
  return element;
}

function start(target) {
  clearTimeout(botTimer);
  game = createGame({ target, flor: false }, crypto.getRandomValues(new Uint32Array(1))[0]);
  betweenHands = false;
  events = [];
  format.hidden = true;
  table.hidden = false;
  chat.reset();
  chat.post('Mesa', `Mano 1 · A ${target} puntos`);
  render();
  notice.focus({ preventScroll: true });
}

function showFormat() {
  clearTimeout(botTimer);
  table.hidden = true;
  format.hidden = false;
  find('format-title').focus({ preventScroll: true });
}

function act(seat, action) {
  if (betweenHands) return;
  const focusWasInControls =
    actions.contains(document.activeElement) || playerHand.contains(document.activeElement);
  const result = applyAction(game, seat, action);
  if (!result.ok) return;
  const before = [...game.scores];
  game = result.state;
  events = result.events;
  for (const event of events) {
    const who = event.seat === BOSS ? 'Jefe' : 'Tú';
    if (event.type === 'call') chat.post(who, `¡${calls[event.call]}!`);
    if (Object.hasOwn(responses, event.type))
      chat.post(who, event.type === 'mazo' ? 'Me voy al mazo.' : responses[event.type]);
    if (event.type === 'points') chat.post(who, `${event.points} de envido.`);
    if (event.type === 'sonBuenas') chat.post(who, 'Son buenas.');
    if (event.type === 'score') {
      const points = Math.min(event.points, game.config.target - before[event.seat]);
      before[event.seat] += points;
      chat.post('Mesa', `${who} +${points} · ${event.reason === 'envido' ? 'Envido' : 'Mano'}`);
    }
    if (event.type === 'gameEnd')
      chat.post(
        'Jefe',
        event.winner === BOSS
          ? 'Gané. Hoy sí me he ganado la siesta.'
          : 'Bien jugado. La próxima me despierto antes.',
      );
  }
  betweenHands = game.winner === null && events.some((event) => event.type === 'roundEnd');
  render();
  if (focusWasInControls) {
    const advance = betweenHands || game.winner !== null;
    (advance ? actions.querySelector('button') : notice).focus({ preventScroll: true });
  }
}

function continueHand() {
  betweenHands = false;
  events = [];
  chat.post('Mesa', `Mano ${game.roundNumber}`);
  render();
  notice.focus({ preventScroll: true });
}

function bossMove() {
  const view = viewFor(game, BOSS);
  const legal = legalActions(view, BOSS);
  if (legal.length) act(BOSS, mediumBot(view, legal, Math.random));
}

function drawTricks(round) {
  tricks.replaceChildren();
  for (const [index, trick] of round.tricks.entries()) {
    for (const [seat, name] of [
      [BOSS, 'El jefe'],
      [PLAYER, 'Tú'],
    ]) {
      const card = trick.cards[seat];
      if (card) {
        const face = image(card);
        face.alt = `${name}: ${face.alt}`;
        face.dataset.seat = seat;
        face.style.gridColumn = index + 1;
        if (events.some((e) => e.type === 'play' && sameCard(e.card, card)))
          face.classList.add('played');
        tricks.append(face);
      }
    }
  }
}

function drawHands(round, legal) {
  const playedByBoss = round.tricks.filter((trick) => trick.cards[BOSS] !== null).length;
  bossHand.replaceChildren(
    ...Array.from({ length: 3 - playedByBoss }, () => image(null, 'Dorso del jefe')),
  );
  const playable = legal.filter((action) => action.type === 'play');
  playerHand.replaceChildren(
    ...handOf(round, PLAYER).map((card) => {
      const control = button('', () => act(PLAYER, { type: 'play', card }));
      control.className = 'card-button';
      control.setAttribute('aria-label', `Jugar ${localCard(card).label}`);
      control.disabled = !playable.some((action) => sameCard(action.card, card));
      control.append(image(card));
      return control;
    }),
  );
}

function drawActions(view, legal) {
  actions.replaceChildren();
  if (view.winner !== null) {
    actions.append(
      button('Revancha', () => start(view.config.target)),
      button('Cambiar formato', showFormat),
    );
    return;
  }
  if (betweenHands) {
    actions.append(button('Siguiente mano', continueHand));
    return;
  }
  const { truco } = view.round;
  for (const action of legal) {
    if (action.type === 'play') continue;
    const label =
      action.type === 'envido'
        ? calls[action.call]
        : action.type === 'truco'
          ? raises[truco.pending?.level ?? truco.level]
          : responses[action.type];
    const control = button(label, () => act(PLAYER, action));
    if (action.type === 'mazo' || action.type === 'noQuiero') control.className = 'secondary';
    actions.append(control);
  }
}

function actionSummary() {
  const messages = [];
  for (const event of events) {
    const name = event.seat === BOSS ? 'El jefe' : 'Tú';
    switch (event.type) {
      case 'play':
        messages.push(
          `${event.seat === BOSS ? 'El jefe jugó' : 'Jugaste'} ${localCard(event.card).label}.`,
        );
        break;
      case 'call':
        messages.push(`${name}: ¡${calls[event.call]}!`);
        break;
      case 'quiero':
        messages.push(`${name}: Quiero.`);
        break;
      case 'noQuiero':
        messages.push(`${name}: No quiero.`);
        break;
      case 'mazo':
        messages.push(event.seat === BOSS ? 'El jefe se va al mazo.' : 'Te vas al mazo.');
        break;
      case 'points':
        messages.push(`${name}: ${event.points}.`);
        break;
      case 'sonBuenas':
        messages.push(`${name}: Son buenas.`);
        break;
      case 'trick':
        if (event.winner === 'parda') messages.push('Parda.');
        break;
      case 'score':
        if (event.reason === 'envido')
          messages.push(event.seat === BOSS ? 'El jefe ganó el envido.' : 'Ganaste el envido.');
        break;
      default:
        break;
    }
  }
  return messages.join(' ');
}

function render() {
  clearTimeout(botTimer);
  const view = viewFor(game, PLAYER);
  // Al cerrar una mano, el motor ya repartió la siguiente. La mesa mantiene
  // las bazas anteriores hasta que el jugador confirme que quiere seguir.
  const round = betweenHands ? view.previous : view.round;
  const actor = betweenHands ? null : actorOf(view);
  const legal = actor === PLAYER ? legalActions(view, PLAYER) : [];
  find('boss-score').textContent = scoreLabel(view.scores[BOSS], view.config.target);
  find('player-score').textContent = scoreLabel(view.scores[PLAYER], view.config.target);
  find('round-label').textContent =
    `Mano ${view.roundNumber - Number(betweenHands)} · A ${view.config.target}`;
  drawTricks(round);
  drawHands(round, legal);
  drawActions(view, legal);

  let stateMessage;
  if (view.winner !== null)
    stateMessage = view.winner === PLAYER ? 'Ganaste la partida.' : 'El jefe ganó la partida.';
  else if (betweenHands)
    stateMessage = round.winner === PLAYER ? 'Ganaste la mano.' : 'El jefe ganó la mano.';
  else if (actor === BOSS) stateMessage = 'El jefe está pensando…';
  else if (round.envido.status === 'pending')
    stateMessage = `Responde: ${calls[round.envido.calls.at(-1)]}.`;
  else if (round.truco.pending)
    stateMessage = `Responde: ${raises[round.truco.pending.level - 1]}.`;
  else stateMessage = 'Tu turno.';
  const summary = document.createElement('span');
  summary.className = 'sr-only';
  summary.textContent = `${actionSummary()} `;
  notice.replaceChildren(summary, stateMessage);
  find('rival').classList.toggle('thinking', actor === BOSS);
  find('rival').dataset.speech = events
    .filter((e) => e.seat === BOSS)
    .map((e) => (e.type === 'call' ? `¡${calls[e.call]}!` : responses[e.type]))
    .filter(Boolean)
    .join(' ');
  if (actor === BOSS) botTimer = setTimeout(bossMove, reduceMotion.matches ? 0 : BOSS_DELAY);
}

async function loadTable() {
  const loadStatus = find('load-status');
  if (typeof globalThis.structuredClone !== 'function') {
    loadStatus.textContent = 'Tu navegador no admite esta mesa. Actualízalo para jugar.';
    return;
  }
  try {
    const response = await fetch(new URL('./data/deck.json', import.meta.url));
    if (!response.ok) throw new Error(`Baraja HTTP ${response.status}`);
    deck = await response.json();
    localCard = cardIndex(deck);
    loadStatus.hidden = true;
    for (const control of formatButtons) {
      control.disabled = false;
      control.addEventListener('click', () => start(Number(control.dataset.target)));
    }
  } catch {
    loadStatus.textContent =
      'No se pudo cargar la baraja. Recarga la página para volver a intentar.';
  }
}

find('boss-art').innerHTML = bossArt({ body: 'chair' });
find('rival').innerHTML = bossArt({ body: 'counter' });
await loadTable();
