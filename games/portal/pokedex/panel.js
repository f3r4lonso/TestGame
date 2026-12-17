// El diálogo de la Pokédex: lista virtualizada, búsqueda, filtros y ficha. Todo texto entra con
// textContent (los datos son de un tercero) y las imágenes no son nuestras: si fallan, silueta.
import { silhouette } from './art.js';
import { loadGen, loadIndex } from './data.js';
import { searchSpecies } from './search.js';

const ROW_H = 64; // alto fijo de cada fila: de él sale la posición de todas
const OVERSCAN = 6; // filas de más a cada lado de lo que se ve
const MAX_ROWS = 80; // tope duro de `.dex-row` en el DOM
const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const FOOTER =
  'Datos de PokéAPI. Pokémon es marca de Nintendo, Creatures y GAME FREAK. Web no oficial';

const decimal = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
const pad = (n) => `#${String(n).padStart(3, '0')}`;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text) {
  const node = el('button', className, text);
  node.type = 'button';
  return node;
}

// `<label>` y control juntos; `for`/`id` los une.
function field(id, labelText, control, className) {
  control.id = id;
  const label = el('label', 'dex-label', labelText);
  label.htmlFor = id;
  const box = el('div', `dex-field ${className}`);
  box.append(label, control);
  return box;
}

function image(url, className, alt) {
  const img = el('img', className);
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  if (url) img.src = url;
  return img;
}

// Imagen con silueta de reserva. Sin `url`, la imagen se pide después con `load()`.
function picture(n, { big = false, label = '', tag = 'span', className = '' } = {}) {
  const box = el(tag, className);
  const img = image(
    big ? `${SPRITES}other/official-artwork/${n}.png` : null,
    big ? 'dex-art' : 'dex-sprite',
    label,
  );
  img.addEventListener(
    'error',
    () => box.replaceChildren(silhouette(label && `${label} (sin imagen)`)),
    {
      once: true,
    },
  );
  box.append(img);
  box.load = () => {
    if (!img.getAttribute('src')) img.src = `${SPRITES}${n}.png`;
  };
  return box;
}

// `onKeep()` al cerrarla (se la queda el visitante) y `onGiveBack()` al devolverla al jefe.
export function createPanel({ onKeep, onGiveBack }) {
  let ui = null;
  let species = [];
  let byNumber = new Map();
  let types = {};
  let results = [];
  let filters = { query: '', type: 'all', gen: 'all' };
  let current = 0; // fila activa de la lista (la que lleva el tabindex)
  let view = 'list';
  let detailN = 0;
  let token = 0; // cada ficha pedida lo sube: una respuesta tardía de otra no cuenta
  let savedTop = 0;
  let frame = 0;
  let giving = false;
  const rows = new Map(); // posición -> <li class="dex-row">

  const typeName = (slug) => types[slug] ?? slug;

  function chips(list) {
    const box = el('span', 'dex-chips');
    for (const slug of list) {
      const chip = el('span', 'dex-chip', typeName(slug));
      chip.dataset.type = slug;
      box.append(chip);
    }
    return box;
  }

  // ---------- Lista ----------

  function makeRow(i) {
    const s = results[i];
    const item = el('li', 'dex-row');
    item.dataset.index = i;
    item.style.transform = `translateY(${i * ROW_H}px)`;
    item.setAttribute('aria-setsize', results.length);
    item.setAttribute('aria-posinset', i + 1);
    const open = button('dex-row-button');
    const thumb = picture(s.n, { className: 'dex-thumb' });
    item.thumb = thumb;
    const text = el('span', 'dex-row-text');
    const title = el('span', 'dex-row-title');
    title.append(el('span', 'dex-number', pad(s.n)), el('span', 'dex-name', s.name));
    text.append(title, chips(s.types));
    open.append(thumb, text);
    open.addEventListener('click', () => {
      current = i;
      showDetail(s.n, 'name');
    });
    item.append(open);
    return item;
  }

  // Solo hay filas cerca de lo que se ve, más la activa para que el foco no se pierda al reciclar.
  function renderRows() {
    frame = 0;
    const total = results.length;
    if (!total) {
      for (const item of rows.values()) item.remove();
      rows.clear();
      return;
    }
    const { viewport } = ui;
    const height = viewport.clientHeight;
    if (!height) return; // oculta
    const first = clamp(Math.floor(viewport.scrollTop / ROW_H), 0, total - 1);
    const last = clamp(Math.ceil((viewport.scrollTop + height) / ROW_H) - 1, first, total - 1);
    const from = Math.max(0, first - OVERSCAN);
    const to = Math.min(total - 1, last + OVERSCAN, from + MAX_ROWS - 2);
    const needed = [];
    for (let i = from; i <= to; i++) needed.push(i);
    if (current < from || current > to) {
      needed.push(clamp(current, 0, total - 1));
      needed.sort((a, b) => a - b);
    }
    const wanted = new Set(needed);
    for (const [i, item] of rows) {
      if (wanted.has(i)) continue;
      item.remove();
      rows.delete(i);
    }
    // Las filas que ya estaban no se mueven: así el foco no se pierde. Las nuevas entran en su sitio.
    let after = ui.list.firstElementChild;
    for (const i of needed) {
      let item = rows.get(i);
      if (item) {
        after = item.nextElementSibling;
      } else {
        item = makeRow(i);
        rows.set(i, item);
        ui.list.insertBefore(item, after);
      }
      item.firstElementChild.tabIndex = i === current ? 0 : -1;
      if (i >= first - 1 && i <= last + 1) item.thumb.load(); // solo las visibles piden imagen
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(renderRows);
  }

  function reveal(i) {
    const { viewport } = ui;
    const top = i * ROW_H;
    if (top < viewport.scrollTop) viewport.scrollTop = top;
    else if (top + ROW_H > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = top + ROW_H - viewport.clientHeight;
    }
  }

  function focusRow(i) {
    renderRows();
    rows.get(i)?.firstElementChild.focus({ preventScroll: true });
  }

  function moveTo(i) {
    if (!results.length) return;
    current = clamp(i, 0, results.length - 1);
    reveal(current);
    focusRow(current);
  }

  function onListKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const page = Math.max(1, Math.floor(ui.viewport.clientHeight / ROW_H) - 1);
    const target = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      PageDown: current + page,
      PageUp: current - page,
      Home: 0,
      End: results.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    moveTo(target);
  }

  // Un mensaje en lugar de la lista (nunca a medias) con, si hace falta, un botón que lo arregla.
  function setState(text, action) {
    ui.state.hidden = false;
    ui.stateText.textContent = text;
    ui.stateButton.hidden = !action;
    if (action) {
      ui.stateButton.textContent = action[0];
      ui.stateButton.onclick = action[1];
    }
  }

  function showTools(on) {
    ui.tools.hidden = !on;
    ui.viewport.hidden = !on;
    if (!on) ui.count.textContent = '';
  }

  function applyFilters() {
    results = searchSpecies(species, filters);
    current = 0;
    ui.count.textContent = `${results.length} Pokémon`;
    ui.list.style.height = `${results.length * ROW_H}px`;
    const empty = results.length === 0;
    ui.state.hidden = !empty;
    ui.viewport.hidden = empty;
    if (empty) {
      setState('No hay ningún Pokémon con eso. Prueba con otra palabra o quita los filtros.', [
        'Quitar filtros',
        resetFilters,
      ]);
    }
    ui.viewport.scrollTop = 0;
    for (const item of rows.values()) item.remove();
    rows.clear();
    renderRows();
  }

  function resetFilters() {
    filters = { query: '', type: 'all', gen: 'all' };
    ui.search.value = '';
    ui.type.value = 'all';
    ui.gen.value = 'all';
    applyFilters();
    ui.search.focus({ preventScroll: true });
  }

  async function load() {
    showTools(false);
    setState('Cargando la lista…');
    try {
      const data = await loadIndex();
      species = data.species;
      types = data.types;
      byNumber = new Map(species.map((s) => [s.n, s]));
      if (ui.type.options.length === 1) {
        for (const [slug, name] of Object.entries(types)) ui.type.add(new Option(name, slug));
      }
      const lost = !ui.dialog.contains(document.activeElement) || ui.stateButton.matches(':focus');
      showTools(true);
      applyFilters();
      if (lost && view === 'list') focusRow(0);
    } catch {
      showTools(false);
      setState('No se pudo cargar la lista. Comprueba la conexión y vuelve a intentarlo.', [
        'Reintentar',
        load,
      ]);
    }
  }

  // ---------- Ficha ----------

  function stat(label, value) {
    const box = el('div', 'dex-stat');
    box.append(el('dt', '', label), el('dd', '', value));
    return box;
  }

  function evolutions(stages) {
    if (stages.length === 1 && stages[0].length === 1) {
      return el('p', 'dex-note', 'No tiene evoluciones.');
    }
    const line = el('ol', 'dex-evo');
    for (const stage of stages) {
      const step = el('li', 'dex-stage');
      const options = el('ul', 'dex-stage-list');
      options.setAttribute('role', 'list');
      for (const n of stage) {
        const s = byNumber.get(n);
        if (!s) continue;
        const option = el('li');
        const label = el('span', 'dex-evo-label');
        label.append(el('span', 'dex-name', s.name), el('span', 'dex-number', pad(n)));
        const sprite = picture(n, { className: 'dex-thumb' });
        sprite.load();
        if (n === detailN) {
          label.append(el('span', 'dex-here', 'Actual'));
          const now = el('span', 'dex-evo-item is-current');
          now.setAttribute('aria-current', 'true');
          now.append(sprite, label);
          option.append(now);
        } else {
          const go = button('dex-evo-item');
          go.append(sprite, label);
          go.addEventListener('click', () => showDetail(n, 'name'));
          option.append(go);
        }
        options.append(option);
      }
      step.append(options);
      line.append(step);
    }
    return line;
  }

  // Lo que sale de gen-N.json. Lo que falte se omite, sin mezclar idiomas.
  function infoNodes(entry) {
    const nodes = [];
    if (entry.genus) nodes.push(el('p', 'dex-genus', entry.genus));
    const stats = el('dl', 'dex-stats');
    if (typeof entry.h === 'number') stats.append(stat('Altura', `${decimal.format(entry.h)} m`));
    if (typeof entry.w === 'number') stats.append(stat('Peso', `${decimal.format(entry.w)} kg`));
    if (stats.children.length) nodes.push(stats);
    if (entry.text) nodes.push(el('p', 'dex-text', entry.text));
    if (entry.abilities?.length) {
      const list = el('ul', 'dex-abilities');
      list.setAttribute('role', 'list');
      for (const name of entry.abilities) list.append(el('li', '', name));
      nodes.push(el('h4', 'dex-subtitle', 'Habilidades'), list);
    }
    if (entry.evo?.length)
      nodes.push(el('h4', 'dex-subtitle', 'Evoluciones'), evolutions(entry.evo));
    return nodes;
  }

  async function fillBody(n, body, mine) {
    const s = byNumber.get(n);
    body.replaceChildren(el('p', 'dex-note', 'Cargando la ficha…'));
    try {
      const data = await loadGen(s.gen);
      const entry = data[String(n)];
      if (!entry) throw new Error(`sin ficha del ${n}`);
      if (mine !== token) return; // mientras tanto se abrió otra
      body.replaceChildren(...infoNodes(entry));
    } catch {
      if (mine !== token) return;
      const retry = button('push dex-retry', 'Reintentar');
      retry.addEventListener('click', () => fillBody(n, body, mine));
      const box = el('div', 'dex-error');
      box.append(
        el(
          'p',
          '',
          `No se pudo cargar la ficha de ${s.name}. Comprueba la conexión y vuelve a intentarlo.`,
        ),
        retry,
      );
      body.replaceChildren(box);
    }
  }

  // `focus`: 'name' lleva el foco al nombre; 'keep' lo deja en el botón que se pulsó.
  function showDetail(n, focus) {
    const s = byNumber.get(n);
    if (!s) return;
    if (view === 'list') savedTop = ui.viewport.scrollTop;
    view = 'detail';
    detailN = n;
    const mine = ++token;
    ui.listPane.hidden = true;
    ui.detail.hidden = false;

    const head = el('div', 'dex-detail-id');
    const nameEl = el('h3', 'dex-detail-name', s.name);
    nameEl.tabIndex = -1;
    head.append(el('p', 'dex-detail-number', pad(n)), chips(s.types));
    const body = el('div', 'dex-detail-body');
    ui.card.replaceChildren(
      picture(n, { big: true, label: s.name, tag: 'div', className: 'dex-picture' }),
      head,
      nameEl,
      body,
    );
    ui.prev.disabled = n <= 1;
    ui.next.disabled = n >= species.at(-1).n;
    ui.detail.scrollTop = 0;
    if (focus === 'name') nameEl.focus({ preventScroll: true });
    else if (ui.detail.contains(document.activeElement) && document.activeElement.disabled) {
      nameEl.focus({ preventScroll: true });
    }
    fillBody(n, body, mine);
  }

  function toList() {
    token++; // lo que aún esté llegando ya no hace falta
    view = 'list';
    ui.detail.hidden = true;
    ui.listPane.hidden = false;
    ui.viewport.scrollTop = savedTop;
    const at = results.findIndex((s) => s.n === detailN);
    if (at >= 0) current = at;
    reveal(current);
    focusRow(current);
  }

  // ---------- Diálogo ----------

  function build() {
    const dialog = el('dialog', 'dex');
    dialog.id = 'pokedex';
    dialog.setAttribute('aria-labelledby', 'dex-title');

    const title = el('h2', 'dex-title', 'Pokédex');
    title.id = 'dex-title';
    const close = button('push dex-close', 'Cerrar');
    const top = el('div', 'dex-top');
    top.append(el('span', 'dex-lens'), title, close);

    const count = el('p', 'dex-count');
    count.setAttribute('role', 'status');
    const search = el('input', 'dex-input');
    search.type = 'text';
    search.autocomplete = 'off';
    search.spellcheck = false;
    search.enterKeyHint = 'search';
    search.placeholder = 'Buscar Pokémon'; // con muy poco alto la etiqueta se oculta
    const type = el('select', 'dex-input');
    type.add(new Option('Todos', 'all'));
    const gen = el('select', 'dex-input');
    gen.add(new Option('Todas', 'all'));
    for (let g = 1; g <= 9; g++) gen.add(new Option(`Gen. ${g}`, String(g)));
    const tools = el('div', 'dex-tools');
    tools.append(
      count,
      field('dex-search', 'Buscar', search, 'dex-field-search'),
      field('dex-type', 'Tipo', type, 'dex-field-type'),
      field('dex-gen', 'Generación', gen, 'dex-field-gen'),
    );

    const list = el('ul', 'dex-list');
    list.setAttribute('role', 'list');
    const viewport = el('div', 'dex-viewport');
    viewport.append(list);
    const state = el('div', 'dex-state');
    state.setAttribute('role', 'status');
    const stateText = el('p');
    const stateButton = button('push dex-state-button');
    state.append(stateText, stateButton);
    const listPane = el('div', 'dex-listpane');
    listPane.append(tools, state, viewport);

    const back = button('push push-plain dex-to-list', 'Volver a la lista');
    const prev = button('push push-plain', 'Anterior');
    const next = button('push push-plain', 'Siguiente');
    const bar = el('div', 'dex-detail-bar');
    bar.append(back, prev, next);
    const card = el('article', 'dex-card');
    const detail = el('section', 'dex-detail');
    detail.hidden = true;
    detail.append(bar, card);

    const screen = el('div', 'dex-screen');
    screen.append(listPane, detail);

    const give = button('push dex-give', 'Devolver al jefe');
    const foot = el('p', 'dex-foot', FOOTER);
    const bottom = el('div', 'dex-bottom');
    bottom.append(give, foot);
    const shell = el('div', 'dex-shell');
    shell.append(top, screen, bottom);
    dialog.append(shell);
    document.body.append(dialog);

    ui = {
      dialog,
      count,
      search,
      type,
      gen,
      tools,
      list,
      viewport,
      state,
      stateText,
      stateButton,
      listPane,
      detail,
      card,
      prev,
      next,
    };

    close.addEventListener('click', () => dialog.close());
    give.addEventListener('click', () => {
      giving = true;
      dialog.close();
    });
    dialog.addEventListener('close', () => {
      const back = giving;
      giving = false;
      token++;
      (back ? onGiveBack : onKeep)();
    });
    // Escape en la ficha vuelve a la lista; en la lista cierra. Se corta aquí el cierre nativo.
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && view === 'detail') {
        event.preventDefault();
        toList();
      }
    });

    search.addEventListener('input', () => {
      filters.query = search.value;
      applyFilters();
    });
    type.addEventListener('change', () => {
      filters.type = type.value;
      applyFilters();
    });
    gen.addEventListener('change', () => {
      filters.gen = gen.value;
      applyFilters();
    });
    viewport.addEventListener('scroll', schedule, { passive: true });
    new ResizeObserver(schedule).observe(viewport);
    viewport.addEventListener('keydown', onListKey);
    viewport.addEventListener('focusin', (event) => {
      const item = event.target.closest('.dex-row');
      if (!item) return;
      current = Number(item.dataset.index);
      for (const [i, row] of rows) row.firstElementChild.tabIndex = i === current ? 0 : -1;
    });
    back.addEventListener('click', toList);
    prev.addEventListener('click', () => showDetail(detailN - 1, 'keep'));
    next.addEventListener('click', () => showDetail(detailN + 1, 'keep'));
  }

  return {
    isOpen: () => Boolean(ui?.dialog.open),
    // Siempre se abre en la lista y sin filtros.
    open() {
      if (!ui) build();
      if (ui.dialog.open) return;
      filters = { query: '', type: 'all', gen: 'all' };
      ui.search.value = '';
      ui.type.value = 'all';
      ui.gen.value = 'all';
      view = 'list';
      ui.detail.hidden = true;
      ui.listPane.hidden = false;
      ui.dialog.showModal();
      if (species.length) {
        showTools(true);
        applyFilters();
      } else {
        load();
      }
    },
  };
}
