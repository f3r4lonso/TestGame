// Plano del salón (buscador, filtros y lista de juegos) y "Nosotros", como diálogos de papel.
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  games,
  hallGames,
  playersLabel,
  searchGames,
} from './catalog.js';
import { createSupport } from './support.js';

const FILTERS = [['all', 'Todos'], ...CATEGORY_ORDER.map((id) => [id, CATEGORY_LABELS[id]])];
const DOUBLE_CLICK_MS = 500;
// Alto que debe asomar bajo el recuento (el nombre del primer juego) al buscar con el teclado abierto.
const RESULT_PEEK_PX = 90;
// Orden de la lista: el del pasillo y, detrás, los juegos de la caja de objetos perdidos.
const inBox = (game) => game.place === 'lost';
const RANK = new Map(
  [...hallGames(), ...games.filter(inBox)].map(({ id }, index) => [id, index]),
);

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
  // Los grupos salen del catálogo: un juego nuevo o cambiado no deja el texto desfasado.
  const names = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' });
  const titles = (test) => names.format(games.filter(test).map((game) => game.title));
  const byPlayers = [...new Set(games.map((game) => game.players))]
    .sort()
    .map((players) => `${playersLabel(players)}: ${titles((game) => game.players === players)}.`);
  const steps = [
    'Toca una máquina para jugar. «Volver al salón» o Escape te devuelven a ella.',
    ...byPlayers,
    `Son webs externas y se cargan desde su propia página: ${titles((game) => game.external)}.`,
    `Llevan estrella: ${titles((game) => game.featured)}.`,
    'Ajedrez: contra la IA, uno contra uno en el mismo equipo o por enlace en el servidor online.',
    'Tres en raya: contra la CPU o con otra persona.',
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
    createSupport(),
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
  // Sin máquina en el pasillo: no hay nada que elegir, solo jugar.
  if (inBox(game)) meta.append(' · ', element('span', 'plan-lost', 'En objetos perdidos'));
  info.append(element('h3', 'plan-name', game.title), meta, element('p', 'plan-desc', game.desc));

  const play = button('push plan-play', 'Jugar', `Jugar ${game.title}`);
  play.addEventListener('click', (event) => onPlay(game, event));
  const buttons = element('div', 'plan-buttons');
  if (!inBox(game)) {
    const pick = button('push push-plain plan-pick', 'Elegir', `Elegir ${game.title}`);
    pick.addEventListener('click', (event) => onPick(game, event));
    buttons.append(pick);
  }
  buttons.append(play);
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
  search.placeholder = 'Buscar juego'; // en apaisado la etiqueta se oculta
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
  filters.setAttribute('aria-label', 'Categoría');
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
  list.setAttribute('role', 'list'); // sin viñetas, Safari le quita la semántica
  const empty = element('div', 'plan-empty');
  const clear = button('push', 'Quitar filtros');
  empty.append(
    element('p', '', 'No hay ningún juego con eso. Prueba con otra palabra o quita los filtros.'),
    clear,
  );
  // Las acciones van al pie: con el teclado abierto, los resultados deben quedar lo más arriba posible.
  paper.body.append(filters, count, list, empty, actions);

  // Con poco alto (teclado abierto), desplaza el papel hasta el recuento para que asome un resultado.
  // En escritorio sobra sitio y no se mueve nada.
  function revealResults() {
    if (!dialog.open) return;
    const box = paper.body.getBoundingClientRect();
    const vv = globalThis.visualViewport;
    const viewBottom = Math.min(box.bottom, vv ? vv.offsetTop + vv.height : innerHeight);
    const top = count.getBoundingClientRect().top;
    if (top + RESULT_PEEK_PX > viewBottom) paper.body.scrollTop += top - box.top;
  }

  function render() {
    results = searchGames({ query, filter }).sort((a, b) => RANK.get(a.id) - RANK.get(b.id));
    for (const [id, node] of filterButtons)
      node.setAttribute('aria-pressed', String(id === filter));
    list.replaceChildren(...results.map((game) => playRow(game, { onPick: choose, onPlay: play })));
    empty.hidden = results.length > 0;
    list.hidden = results.length === 0;
    surprise.disabled = !results.some((game) => !inBox(game));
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
    // Mantener Enter en el botón repite keydown sobre la máquina: eso no cuenta.
    const touched = (event) => {
      if (!event.repeat) unmark();
    };
    for (const type of ['pointerdown', 'keydown']) {
      document.addEventListener(type, touched, { capture: true, signal: marker.signal });
    }
  }

  // El segundo clic de un doble clic cae sobre el pasillo que acaba de destaparse: ni abre, ni
  // enfoca otra máquina, ni frena el desplazamiento. Se reconoce por caer en el mismo punto.
  // El teclado (`detail` 0) no tiene segundo clic.
  function ignoreDoubleClick({ detail, clientX, clientY }) {
    if (detail === 0) return;
    const same = (event) =>
      Math.abs(event.clientX - clientX) < 6 && Math.abs(event.clientY - clientY) < 6;
    const stop = (event) => {
      if (!same(event)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const types = ['pointerdown', 'mousedown', 'click'];
    for (const type of types) document.addEventListener(type, stop, true);
    setTimeout(() => {
      for (const type of types) document.removeEventListener(type, stop, true);
    }, DOUBLE_CLICK_MS);
  }
  // Cerrar antes de ir: con el plano abierto el pasillo está tapado y no admite foco.
  function choose(game, click) {
    dialog.close();
    ignoreDoubleClick(click);
    hallway.goTo(game.id, { focus: true });
  }

  // Los juegos de la caja se abren directamente: al cerrarlos, el foco vuelve a su botón.
  function play(game, click) {
    dialog.close();
    ignoreDoubleClick(click);
    if (inBox(game)) {
      openGame(game, document.getElementById('btn-lost'));
      return;
    }
    hallway.goTo(game.id, { focus: true, instant: true });
    openGame(game, hallway.element(game.id));
  }

  // Solo sortea entre las máquinas del pasillo.
  surprise.addEventListener('click', (event) => {
    const hall = results.filter((game) => !inBox(game));
    if (!hall.length) return;
    const game = hall[Math.min(hall.length - 1, Math.floor(random() * hall.length))];
    choose(game, event);
    mark(game.id);
  });
  aboutButton.addEventListener('click', () => about.show(aboutButton));
  search.addEventListener('input', () => {
    query = search.value;
    render();
    revealResults();
  });
  search.addEventListener('focus', revealResults);
  // El teclado virtual encoge la ventana después del foco.
  const onResize = () => {
    if (document.activeElement === search) revealResults();
  };
  addEventListener('resize', onResize);
  visualViewport?.addEventListener('resize', onResize);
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
