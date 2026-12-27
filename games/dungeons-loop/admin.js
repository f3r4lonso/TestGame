// Panel de administrador para probar el juego. No pausa la partida: las trampas son acciones
// de la simulación y la velocidad es cosa de la pantalla.
import { CARDS, CARD_IDS, CREATURES } from './sim/data.js';
import { cardArt } from './card-art.js';

const SPEEDS = [1, 2, 5, 10];
const LOOPS = 9;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(text, onClick, cls = '') {
  const b = el('button', `btn ${cls}`.trim(), text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function select(label, options) {
  const s = el('select', 'adm-field');
  s.setAttribute('aria-label', label);
  for (const [value, text] of options) {
    const o = el('option', '', text);
    o.value = value;
    s.appendChild(o);
  }
  return s;
}

// hooks: { toolbar, getState, act(action), setSpeed(n), restart(seed|null), rarities }
export function initAdmin(hooks) {
  const { toolbar, getState, act, setSpeed, restart, rarities } = hooks;
  let speed = 1;

  const panel = el('aside');
  panel.id = 'adminPanel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Panel de administrador');

  const toggle = button('Admin', () => show(panel.hidden));
  toggle.id = 'adminBtn';
  toggle.setAttribute('aria-expanded', 'false');
  toolbar.prepend(toggle);

  const head = el('div', 'adm-head');
  head.append(
    el('h2', '', 'Administrador'),
    button('Cerrar', () => show(false)),
  );
  panel.appendChild(head);

  function section(title, ...controls) {
    const s = el('section');
    const row = el('div', 'adm-row');
    row.append(...controls);
    s.append(el('h3', '', title), row);
    panel.appendChild(s);
    return row;
  }

  const run = (action) => {
    act(action);
    sync();
  };

  const speedButtons = SPEEDS.map((n) =>
    button(`×${n}`, () => {
      speed = n;
      setSpeed(n);
      sync();
    }),
  );
  section(
    'Tiempo',
    ...speedButtons,
    button('Saltar vuelta', () => run({ type: 'admin:skipLap' })),
  );

  const loopButtons = Array.from({ length: LOOPS }, (_, i) => {
    const b = button(String(i + 1), () => run({ type: 'admin:goLoop', loop: i }));
    b.setAttribute('aria-label', `Bucle ${i + 1}`);
    return b;
  });
  section('Bucle', ...loopButtons);

  const invincible = button('Invencible', () =>
    run({ type: 'admin:invincible', on: !getState().hero.invincible }),
  );
  section(
    'Héroe',
    invincible,
    button('Curar', () => run({ type: 'admin:heal' })),
    button('Nivel +1', () => run({ type: 'admin:levelUp' })),
    button('Matar', () => run({ type: 'admin:kill' })),
  );

  const cardButtons = CARD_IDS.map((id) => {
    const b = button(CARDS[id].name, () => run({ type: 'admin:card', card: id }));
    const art = cardArt(id);
    if (art) b.prepend(art);
    b.dataset.add = id;
    return b;
  });
  section('Cartas: toca una para añadirla', ...cardButtons).classList.add('adm-cards');

  const kind = select(
    'Criatura',
    Object.entries(CREATURES).map(([id, c]) => [id, c.name]),
  );
  section(
    'Criaturas',
    kind,
    button('Generar', () => run({ type: 'admin:spawn', kind: kind.value })),
    button('Borrar todas', () => run({ type: 'admin:clearCreatures' })),
  );

  section(
    'Jefes: los deja listos para pelear',
    button('Jefe del mapa', () => run({ type: 'admin:bossReady', slot: 'mapa' })),
    button('Jefe de desafío', () => run({ type: 'admin:bossReady', slot: 'desafio' })),
  );

  const rarity = select('Rareza', Object.entries(rarities));
  section(
    'Botín',
    rarity,
    button('Crear ítem', () => run({ type: 'admin:item', rarity: rarity.value })),
  );

  const seed = el('input', 'adm-field');
  seed.type = 'text';
  seed.inputMode = 'numeric';
  seed.placeholder = 'Semilla al azar';
  seed.setAttribute('aria-label', 'Semilla');
  section(
    'Partida',
    seed,
    button('Reiniciar', () => {
      const raw = seed.value.trim();
      restart(/^\d+$/.test(raw) ? Number(raw) >>> 0 : null);
    }),
  );
  const current = el('p', 'adm-note');
  panel.appendChild(current);

  document.body.appendChild(panel);

  // Refleja el estado actual en los botones
  function sync() {
    const state = getState();
    speedButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(SPEEDS[i] === speed)));
    loopButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.loopIndex)));
    invincible.setAttribute('aria-pressed', String(!!state.hero.invincible));
    current.textContent = `Semilla actual: ${state.seed}`;
  }

  function show(on) {
    panel.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    if (on) sync();
  }

  sync();
  return { sync };
}
