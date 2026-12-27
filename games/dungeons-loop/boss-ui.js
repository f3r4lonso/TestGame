// Panel «Jefes»: objetivos de los jefes opcionales del bucle y botón para enfrentarse a ellos.
// No pausa la partida. Se actualiza sin rehacer las filas, para no perder el foco del teclado.
import { bossGoals } from './sim/index.js';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// hooks: { button, badge, panel, getState, call(slot | null) }
export function initBossUi({ button, badge, panel, getState, call }) {
  const list = el('ul', 'boss-list');
  const title = el('h2');
  const close = el('button', 'btn', 'Cerrar');
  close.type = 'button';
  const head = el('header');
  head.append(title, close);
  panel.append(head, list);
  let rows = [];
  let shown = ''; // bucle y partida de las filas actuales
  let key = '';

  function show(on) {
    const inside = panel.contains(document.activeElement);
    panel.hidden = !on;
    if (!on && inside) button.focus();
    button.setAttribute('aria-expanded', String(on));
    if (on) sync();
  }
  button.addEventListener('click', () => show(panel.hidden));
  close.addEventListener('click', () => show(false));

  function build(goals) {
    rows = goals.map((g) => {
      const row = el('li');
      row.dataset.slot = g.slot;
      const text = el('p', 'boss-goal');
      const bar = el('div', 'boss-bar');
      const fill = el('div');
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-label', `${g.name}: ${g.label}`);
      bar.setAttribute('aria-valuemin', '0');
      bar.append(fill);
      const act = el('button', 'btn');
      act.type = 'button';
      act.addEventListener('click', () => {
        call(getState().bossMark === g.slot ? null : g.slot);
        sync();
      });
      row.append(el('b', '', g.name), text, bar, act);
      list.append(row);
      return { row, text, bar, fill, act };
    });
  }

  function describe(g, state) {
    if (state.duel?.slot === g.slot) return 'En combate';
    if (g.status === 'vencido') return 'Vencido';
    if (state.bossMark === g.slot) return `Te espera ${g.where}`;
    if (g.status === 'listo') return 'Listo para pelear';
    return `${g.label}: ${g.progress} de ${g.target}`;
  }

  function sync() {
    const state = getState();
    const goals = bossGoals(state);
    const next = JSON.stringify([state.seed, state.loopIndex, state.bossMark, state.duel?.slot, !!state.hero.link, goals]);
    if (next === key) return;
    key = next;
    button.hidden = !goals.length || !!state.hero.link;
    if (button.hidden) show(false);
    badge.hidden = !goals.some((g) => g.status === 'listo') || !!state.bossMark || !!state.duel;
    button.setAttribute('aria-label', badge.hidden ? 'Jefes' : 'Jefes: hay uno listo para pelear');
    title.textContent = `Jefes del bucle ${state.loopIndex + 1}`;
    const now = `${state.seed}|${state.loopIndex}`;
    if (now !== shown) {
      shown = now;
      list.replaceChildren();
      build(goals);
    }
    goals.forEach((g, i) => {
      const { row, text, bar, fill, act } = rows[i];
      row.dataset.status = g.status;
      text.textContent = describe(g, state);
      bar.hidden = g.status !== 'pendiente';
      bar.setAttribute('aria-valuemax', String(g.target));
      bar.setAttribute('aria-valuenow', String(g.progress));
      fill.style.width = `${(100 * g.progress) / g.target}%`;
      const off = g.status !== 'listo' || !!state.duel;
      if (off && document.activeElement === act) close.focus();
      act.hidden = off;
      const marked = state.bossMark === g.slot;
      act.textContent = marked ? 'Cancelar' : 'Enfrentar';
      act.setAttribute('aria-label', `${act.textContent}: ${g.name}`);
      act.classList.toggle('btn-boss', !marked);
    });
  }

  return {
    sync,
    get open() {
      return !panel.hidden;
    },
    close: () => show(false),
  };
}
