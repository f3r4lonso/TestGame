// Interfaz de la ciudad: menú de edificios, colocar, girar, mover, quitar y guardado.
import {
  CITY,
  BUILDINGS,
  CASTLE_SKILLS,
  cellsOf,
  canPlace,
  buildingAt,
  applyCityAction,
  loadCity,
} from './sim/city.js';

const KEY = 'dungeonsloop.city';
const DRAG_PX = 8;
const ERRORS = {
  'casilla-invalida': 'Ahí no cabe.',
  limite: 'Ya tienes todos los que se pueden construir.',
};

// El guardado puede fallar (modo privado, almacenamiento lleno o datos rotos): se juega igual
export function loadSavedCity() {
  try {
    return loadCity(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return loadCity(null);
  }
}

// Devuelve { state, open(), close(), escape(), pan(dx, dy) }
export function initCity({ view, canvas, toast }) {
  const $ = (id) => document.getElementById(id);
  const city = loadSavedCity();
  let active = false;
  let building = null; // tipo que se está construyendo
  let selected = null; // id del edificio elegido
  let moving = false;
  let rot = 0;
  let hover = null; // casilla bajo el ratón
  let drag = null;

  const chosen = () => city.buildings.find((b) => b.id === selected) ?? null;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(city));
    } catch {
      toast('No se pudo guardar la ciudad.', true);
    }
  }

  function act(action) {
    const res = applyCityAction(city, action);
    if (!res.ok) {
      toast(ERRORS[res.error] || 'No se pudo hacer.', true);
      return false;
    }
    save();
    view.sync(city);
    return true;
  }

  const buttons = Object.entries(BUILDINGS).map(([type, def]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn city-item';
    b.dataset.building = type;
    const name = document.createElement('span');
    name.textContent = def.name;
    const count = document.createElement('small');
    b.append(name, count);
    b.addEventListener('click', () => {
      building = building === type ? null : type;
      showCastle(false);
      selected = null;
      moving = false;
      rot = 0;
      refresh();
    });
    $('cityList').appendChild(b);
    return { type, def, b, count };
  });

  function refresh() {
    for (const { type, def, b, count } of buttons) {
      const n = city.buildings.filter((q) => q.type === type).length;
      count.textContent = def.max === Infinity ? `${n}` : `${n}/${def.max}`;
      b.setAttribute('aria-pressed', String(building === type));
      b.classList.toggle('full', n >= def.max);
    }
    const sel = chosen();
    $('cityRotate').hidden = !building && !sel;
    $('cityMove').hidden = !sel;
    $('cityRemove').hidden = !sel;
    $('cityCancel').hidden = !building && !sel;
    $('cityMove').setAttribute('aria-pressed', String(moving));
    $('cityHint').textContent = building
      ? `${BUILDINGS[building].name}: toca el mapa para construir.`
      : sel
        ? moving
          ? `${BUILDINGS[sel.type].name}: toca su nuevo sitio.`
          : BUILDINGS[sel.type].name
        : 'Elige un edificio, o toca uno construido o el castillo.';
    preview();
  }

  function preview() {
    const list = [];
    const sel = chosen();
    if (sel) list.push({ cells: cellsOf(sel.type, sel.x, sel.y, sel.rot), kind: 'selected' });
    const type = building ?? (moving ? sel?.type : null);
    if (type && hover) {
      const r = building ? rot : sel.rot;
      const ok = canPlace(city, type, hover.x, hover.y, r, building ? null : sel.id);
      list.push({ cells: cellsOf(type, hover.x, hover.y, r), kind: ok ? 'ok' : 'bad' });
    }
    view.mark(list);
  }

  // ---- Menú del castillo ----
  const skills = Object.entries(CASTLE_SKILLS).map(([id, def]) => {
    const row = document.createElement('li');
    const add = (tag, text) => {
      const e = document.createElement(tag);
      e.textContent = text;
      row.appendChild(e);
      return e;
    };
    add('b', def.name);
    const level = add('span', '');
    add('p', def.text);
    const b = add('button', '');
    b.type = 'button';
    b.className = 'btn';
    b.dataset.skill = id;
    b.addEventListener('click', () => {
      act({ type: 'upgrade', skill: id });
      renderCastle();
    });
    $('castleSkills').appendChild(row);
    return { id, def, level, b };
  });

  function renderCastle() {
    for (const { id, def, level, b } of skills) {
      const n = city.skills[id];
      level.textContent = `${def.affects} · nivel ${n}/${def.max}`;
      b.disabled = n >= def.max;
      b.textContent = n >= def.max ? 'Al máximo' : 'Mejorar';
    }
  }

  function showCastle(on) {
    $('castlePanel').hidden = !on;
    if (on) renderCastle();
  }
  $('castleClose').addEventListener('click', () => showCastle(false));

  const onCastle = ({ x, y }) => {
    const c = CITY.castle;
    return x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h;
  };

  function cancel() {
    showCastle(false);
    building = null;
    selected = null;
    moving = false;
    refresh();
  }

  function tap({ x, y }) {
    if (building) {
      if (!act({ type: 'build', building, x, y, rot })) return;
      const n = city.buildings.filter((b) => b.type === building).length;
      if (n >= BUILDINGS[building].max) building = null;
    } else if (moving) {
      if (!act({ type: 'move', id: selected, x, y })) return;
      moving = false;
    } else {
      selected = buildingAt(city, x, y)?.id ?? null;
      showCastle(onCastle({ x, y }));
    }
    refresh();
  }

  $('cityRotate').addEventListener('click', () => {
    const sel = chosen();
    if (sel) {
      act({ type: 'move', id: sel.id, x: sel.x, y: sel.y, rot: (sel.rot + 1) % 4 });
    } else {
      rot = (rot + 1) % 4;
    }
    refresh();
  });
  $('cityMove').addEventListener('click', () => {
    moving = !moving;
    refresh();
  });
  $('cityRemove').addEventListener('click', () => {
    if (act({ type: 'remove', id: selected })) cancel();
  });
  $('cityCancel').addEventListener('click', cancel);
  $('cityZoomIn').addEventListener('click', () => view.zoomBy(1));
  $('cityZoomOut').addEventListener('click', () => view.zoomBy(-1));

  canvas.addEventListener('pointerdown', (e) => {
    if (!active || e.button > 0 || !e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active) return;
    if (drag && drag.id === e.pointerId) {
      drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > DRAG_PX;
      if (drag.moved) {
        view.panBy(e.clientX - drag.lastX, e.clientY - drag.lastY);
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        return;
      }
    }
    if (e.pointerType !== 'mouse') return;
    hover = view.pick(e.clientX, e.clientY);
    preview();
  });
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('pointerup', (e) => {
    if (!active || !e.isPrimary) return;
    const tapped = drag && !drag.moved;
    drag = null;
    const cell = tapped ? view.pick(e.clientX, e.clientY) : null;
    if (cell) tap(cell);
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!active) return;
      e.preventDefault();
      view.zoomBy(e.deltaY < 0 ? 1 : -1);
    },
    { passive: false },
  );

  return {
    state: city,
    open() {
      active = true;
      view.showLabels();
      view.sync(city);
      cancel();
    },
    close() {
      active = false;
      drag = null;
      hover = null;
      view.hideLabels();
      showCastle(false);
    },
    // Escape: primero suelta lo elegido; devuelve false si no había nada
    escape() {
      if (!building && selected === null && $('castlePanel').hidden) return false;
      cancel();
      return true;
    },
    pan: (dx, dy) => view.panBy(dx, dy),
  };
}
