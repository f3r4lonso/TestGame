// Plano del salón (buscador, filtros y lista de juegos) y "Nosotros", como diálogos de papel.
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  games,
  hallGames,
  playersLabel,
  searchGames,
} from './catalog.js';

const FILTERS = [['all', 'Todos'], ...CATEGORY_ORDER.map((id) => [id, CATEGORY_LABELS[id]])];
const RANK = new Map(hallGames().map(({ id }, index) => [id, index]));

// Todo texto entra con textContent.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, label) {
  const node = element('button', className, text);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  return node;
}

// Papel con cabecera fija y cuerpo que se desplaza por dentro.
function createPaper({ id, title, className = '' }) {
  const dialog = element('dialog', `paper ${className}`.trim());
  dialog.id = id;
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  const heading = element('h2', 'paper-title', title);
  heading.id = `${id}-title`;
  const close = button('push paper-close', 'Cerrar');
  const head = element('div', 'paper-head');
  head.append(heading, close);
  const body = element('div', 'paper-scroll');
  dialog.append(head, body);
  document.body.append(dialog);

  let opener = null;
  close.addEventListener('click', () => dialog.close());
  // Escape ya devuelve el foco; esto cubre a quien no lo hace.
  dialog.addEventListener('close', () => {
    const lost = !document.activeElement || document.activeElement === document.body;
    if (lost && opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });

  return {
    dialog,
    head,
    body,
    close,
    show(trigger) {
      if (dialog.open) return;
      opener = trigger instanceof HTMLElement ? trigger : document.activeElement;
      dialog.showModal();
    },
  };
}

function createAbout() {
  const paper = createPaper({ id: 'about', title: 'Nosotros', className: 'about' });
  const steps = [
    'Toca una máquina para jugar. «Volver al salón» o Escape te devuelven a ella.',
    'Mago Infinito (en beta), Element TD y Monstruomemo llevan estrella y son webs externas: se cargan desde su propia página. Element TD se juega en solitario o en una sala de hasta cuatro personas.',
    'Ajedrez: contra la IA, uno contra uno en el mismo equipo o por enlace en el servidor online.',
    'Go, Damas, Conecta 4 y Batalla naval: dos jugadores en el mismo equipo. Tres en raya: contra la CPU o con otra persona.',
    'Buscaminas, 2048, La Serpiente, Solitario, Bloques, Corta Frutas y Rompeladrillos: un jugador.',
    'Las máquinas que guardan récord lo muestran en un papel pegado. Es el de este dispositivo, no el mundial.',
  ];
  const list = element('ol', 'about-steps');
  for (const step of steps) list.append(element('li', '', step));
  paper.body.append(
    element(
      'p',
      '',
      `Sorry, My AI Did It Game Studio es un salón recreativo con ${games.length} juegos que se abren en el navegador, sin instalar nada. Cada máquina es un juego.`,
    ),
    element(
      'p',
      '',
      'Recorre el pasillo arrastrando, con la rueda o con las flechas, o abre el Plano para buscar uno.',
    ),
    element('h3', 'paper-subtitle', 'Cómo jugar'),
    list,
  );
  return paper;
}

function playRow(game, { onPick, onPlay }) {
  const row = element('li', 'plan-game');
  row.dataset.game = game.id;
  const info = element('div', 'plan-info');
  const meta = element(
    'p',
    'plan-meta',
    `${CATEGORY_LABELS[game.category]} · ${playersLabel(game.players)}`,
  );
  if (game.external) meta.append(' · ', element('span', 'plan-ext', 'Web externa'));
  info.append(element('h3', 'plan-name', game.title), meta, element('p', 'plan-desc', game.desc));

  const pick = button('push push-plain plan-pick', 'Elegir', `Elegir ${game.title}`);
  const play = button('push plan-play', 'Jugar', `Jugar ${game.title}`);
  pick.addEventListener('click', () => onPick(game));
  play.addEventListener('click', () => onPlay(game));
  const buttons = element('div', 'plan-buttons');
  buttons.append(pick, play);
  row.append(info, buttons);
  return row;
}

// Cartel de la pared, al final del pasillo.
export function createAboutSign({ onOpen }) {
  const sign = button('about-sign', 'Nosotros');
  sign.addEventListener('click', () => onOpen(sign));
  return sign;
}

// `openGame(game, trigger)` abre el juego. `random` se inyecta para poder probar "Elige por mí".
export function createFloorPlan({ hallway, openGame, random = Math.random }) {
  const about = createAbout();
  const paper = createPaper({ id: 'floor-plan', title: 'Plano del salón', className: 'plan' });
  const { dialog } = paper;

  const search = element('input', 'search-input');
  search.id = 'plan-search';
  search.type = 'text';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.enterKeyHint = 'search';
  const label = element('label', 'plan-search-label', 'Buscar');
  label.htmlFor = search.id;
  const field = element('div', 'plan-search');
  field.append(label, search);
  paper.head.after(field);

  let query = '';
  let filter = 'all';
  let results = [];
  let picked = null;
  let marker = null; // quita los oyentes que apagan la señal

  const filters = element('div', 'plan-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Zona');
  const filterButtons = new Map(
    FILTERS.map(([id, text]) => {
      const node = button('push push-plain plan-filter', text);
      node.addEventListener('click', () => {
        filter = id;
        render();
      });
      return [id, node];
    }),
  );
  filters.append(...filterButtons.values());

  const surprise = button('push', 'Elige por mí');
  const aboutButton = button('push push-plain', 'Nosotros');
  const actions = element('div', 'plan-actions');
  actions.append(surprise, aboutButton);

  const count = element('p', 'plan-count');
  count.setAttribute('role', 'status');
  const list = element('ul', 'plan-list');
  const empty = element('div', 'plan-empty');
  const clear = button('push', 'Quitar filtros');
  empty.append(
    element('p', '', 'No hay ningún juego con eso. Prueba con otra palabra o quita los filtros.'),
    clear,
  );
  paper.body.append(filters, actions, count, list, empty);

  function render() {
    results = searchGames({ query, filter }).sort((a, b) => RANK.get(a.id) - RANK.get(b.id));
    for (const [id, node] of filterButtons)
      node.setAttribute('aria-pressed', String(id === filter));
    list.replaceChildren(...results.map((game) => playRow(game, { onPick: choose, onPlay: play })));
    empty.hidden = results.length > 0;
    list.hidden = results.length === 0;
    surprise.disabled = results.length === 0;
    count.textContent = results.length
      ? `${results.length} ${results.length === 1 ? 'juego' : 'juegos'}`
      : 'Ningún juego';
  }

  // Quien eligió una máquina la ve señalada hasta que toca algo.
  function unmark() {
    picked?.classList.remove('picked');
    picked = null;
    marker?.abort();
  }
  function mark(id) {
    unmark();
    picked = hallway.element(id);
    picked.classList.add('picked');
    marker = new AbortController();
    for (const type of ['pointerdown', 'keydown']) {
      document.addEventListener(type, unmark, { capture: true, signal: marker.signal });
    }
  }

  // Cerrar antes de ir: con el plano abierto el pasillo está tapado y no admite foco.
  function choose(game) {
    dialog.close();
    hallway.goTo(game.id, { focus: true });
  }

  function play(game) {
    dialog.close();
    hallway.goTo(game.id, { focus: true, instant: true });
    openGame(game, hallway.element(game.id));
  }

  surprise.addEventListener('click', () => {
    if (!results.length) return;
    const game = results[Math.min(results.length - 1, Math.floor(random() * results.length))];
    choose(game);
    mark(game.id);
  });
  aboutButton.addEventListener('click', () => about.show(aboutButton));
  search.addEventListener('input', () => {
    query = search.value;
    render();
  });
  clear.addEventListener('click', () => {
    query = '';
    filter = 'all';
    search.value = '';
    render();
    search.focus();
  });

  return {
    // Con el dedo, el campo no se enfoca solo: abriría el teclado sobre la lista.
    open(trigger) {
      unmark();
      query = '';
      filter = 'all';
      search.value = '';
      render();
      paper.show(trigger);
      paper.body.scrollTop = 0;
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) search.focus();
    },
    openAbout: (trigger) => about.show(trigger),
  };
}
