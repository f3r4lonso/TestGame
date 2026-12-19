// Pasillo: desplazamiento horizontal nativo, con arrastre de ratón, rueda y flechas por encima.
import { CATEGORY_LABELS, games } from './catalog.js';

const DRAG_PX = 7; // a partir de aquí es un arrastre y no una pulsación
const TRAVEL_MS = 130; // amortiguación de rueda, flechas y goTo
const THROW_MS = 320; // amortiguación al soltar un arrastre
const MAX_LEAN = 1.6; // grados que se inclina la fila al moverse

// Cada capa repite su dibujo: basta con moverla dentro de una repetición (ver style.css).
const LAYERS = [
  { name: 'wall', tile: 260, speed: 0.6 },
  { name: 'floor', tile: 320, speed: 1 },
];

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// `build(station)` puede devolver null: esa estación se omite.
// `onSpot(id)` avisa cuando cambia la máquina más centrada.
export function createHallway(root, { stations, build, onSpot }) {
  const places = new Map(); // id -> { type, element, station }
  const row = document.createElement('div');
  row.className = 'hall-row';

  let category;
  for (const { type, id, zoneSign = true } of stations) {
    const element = build({ type, id });
    if (!element) continue;
    const station = document.createElement('div');
    station.className = 'station';
    const game = zoneSign && type === 'cabinet' && games.find((entry) => entry.id === id);
    if (game && game.category !== category) {
      category = game.category;
      const sign = document.createElement('h2');
      sign.className = 'zone-sign';
      sign.textContent = CATEGORY_LABELS[category];
      station.append(sign);
    }
    station.append(element);
    row.append(station);
    places.set(id, { type, element, station });
  }

  const track = document.createElement('div');
  track.className = 'hall-track';
  track.append(row);
  root.append(track);

  const layers = LAYERS.map((layer) => {
    const element = document.createElement('div');
    element.className = `hall-${layer.name}`;
    root.before(element);
    return { ...layer, element };
  });

  let active = true;
  let resuming = false; // solo durante la tarea que reactiva el pasillo
  let anchor = null; // estación a la que se fue a propósito: se conserva al girar la pantalla
  let kept = null; // punto exacto al apagarse: la pantalla completa del juego cambia el tamaño y lo devuelve
  let lastX = root.scrollLeft;
  let drag = null; // ratón pulsado sobre el pasillo
  let dragged = false; // esa pulsación ya superó DRAG_PX

  let frame = 0;
  let frameTime = 0;
  let goal = null;
  let damping = TRAVEL_MS;
  let position = 0;
  let lean = 0;

  // Pantallas encendidas (`.screen-on`, ver style.css): las de las máquinas con una parte útil de
  // la pantalla a la vista, solo con el pasillo activo, la pestaña visible, sin diálogo encima
  // y sin movimiento reducido.
  // "A la vista" es `intersectionRatio >= SCREEN_SHOWN`: el área del rectángulo `.screen` dentro del
  // pasillo entre su área total. `isIntersecting` no vale: es cierto con 1 px de solapamiento.
  // Con ese único umbral, el aviso llega justo al cruzarlo, subiendo o bajando.
  const SCREEN_SHOWN = 0.25;
  const inView = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        const cabinet = target.closest('.cabinet');
        if (intersectionRatio >= SCREEN_SHOWN) inView.add(cabinet);
        else inView.delete(cabinet);
      }
      lightScreens();
    },
    { root, threshold: SCREEN_SHOWN },
  );
  for (const { element } of places.values()) {
    const screen = element.querySelector('.screen');
    if (screen) observer.observe(screen);
  }

  // Mientras el pasillo se mueve (`.moving`) los bucles se pausan, aunque la pantalla siga encendida:
  // animar `transform` dentro de un SVG se pinta en el hilo principal y el desplazamiento se entrecorta.
  // La marca cae sola `MOVING_MS` después del último `scroll`, y se quita al apagarse las pantallas.
  const MOVING_MS = 150;
  let lit = false;
  let stillTimer = 0;

  function stopMoving() {
    clearTimeout(stillTimer);
    stillTimer = 0;
    root.classList.remove('moving');
  }

  function markMoving() {
    if (!lit) return;
    root.classList.add('moving');
    clearTimeout(stillTimer);
    stillTimer = setTimeout(stopMoving, MOVING_MS);
  }

  function lightScreens() {
    lit = active && !document.hidden && !calm.matches && !document.querySelector('dialog[open]');
    if (!lit) stopMoving();
    for (const { element } of places.values()) {
      element.classList.toggle('screen-on', lit && inView.has(element));
    }
  }

  document.addEventListener('visibilitychange', lightScreens);
  calm.addEventListener('change', lightScreens);
  // Un diálogo se abre con `showModal` y solo cambia su atributo `open`.
  new MutationObserver(lightScreens).observe(document.body, {
    attributes: true,
    attributeFilter: ['open'],
    subtree: true,
  });

  const limit = (x) => clamp(x, 0, root.scrollWidth - root.clientWidth);

  function center(id) {
    const { element, station } = places.get(id);
    return station.offsetLeft + element.offsetLeft + element.offsetWidth / 2;
  }

  function nearestCabinet() {
    const middle = root.scrollLeft + root.clientWidth / 2;
    let nearest = null;
    let distance = Infinity;
    for (const [id, { type }] of places) {
      if (type !== 'cabinet') continue;
      const away = Math.abs(center(id) - middle);
      if (away < distance) [nearest, distance] = [id, away];
    }
    return nearest;
  }

  let current = nearestCabinet();

  function moveLayers() {
    for (const { element, tile, speed } of layers) {
      const offset = (((root.scrollLeft * speed) % tile) + tile) % tile;
      element.style.transform = `translate3d(${-offset}px, 0, 0)`;
    }
  }

  function update() {
    moveLayers();
    const nearest = nearestCabinet();
    if (nearest === current) return;
    current = nearest;
    onSpot?.(current);
  }

  function run() {
    if (frame) return;
    frameTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    const elapsed = clamp(now - frameTime, 0, 64);
    frameTime = now;

    if (goal !== null) {
      // Si algo más ha movido el pasillo (la barra de desplazamiento), se sigue desde ahí.
      if (Math.abs(root.scrollLeft - position) > 2) position = root.scrollLeft;
      position += (goal - position) * (1 - Math.exp(-elapsed / damping));
      if (Math.abs(goal - position) < 0.5) {
        position = goal;
        goal = null;
      }
      root.scrollLeft = position;
    }

    lean *= Math.exp(-elapsed / 90);
    if (Math.abs(lean) < 0.02) lean = 0;
    row.style.transform = lean ? `skewX(${lean}deg)` : '';

    frame = goal !== null || lean ? requestAnimationFrame(tick) : 0;
  }

  function halt() {
    goal = null;
  }

  function glide(x, { instant = false, time = TRAVEL_MS } = {}) {
    if (instant || calm.matches) {
      halt();
      root.scrollLeft = limit(x);
      return;
    }
    if (goal === null) position = root.scrollLeft;
    goal = limit(x);
    damping = time;
    run();
  }

  // Moverse a propósito olvida los puntos guardados.
  function release() {
    anchor = null;
    kept = null;
  }

  function glideBy(delta) {
    release();
    glide((goal ?? root.scrollLeft) + delta);
  }

  function goTo(id, { focus = true, instant = false } = {}) {
    const place = places.get(id);
    if (!place) return;
    if (focus) place.element.focus({ preventScroll: true });
    release();
    anchor = id;
    glide(center(id) - root.clientWidth / 2, { instant });
  }

  root.addEventListener(
    'scroll',
    () => {
      const moved = root.scrollLeft - lastX;
      lastX = root.scrollLeft;
      update();
      markMoving();
      if (calm.matches) return;
      lean = clamp(lean + moved * 0.012, -MAX_LEAN, MAX_LEAN);
      run();
    },
    { passive: true },
  );

  // El navegador no mueve lo que ya asoma en parte: aquí se trae entera.
  // Quedan fuera el foco de ratón o táctil (moverse antes del clic lo haría fallar) y el que vuelve
  // al cerrar un juego, que conserva el punto.
  root.addEventListener('focusin', (event) => {
    for (const [id, { element, station }] of places) {
      if (!element.contains(event.target)) continue;
      halt();
      anchor = id;
      if (!resuming) kept = null;
      else if (kept) kept.anchor = id;
      const left = station.offsetLeft + element.offsetLeft - root.scrollLeft;
      const whole = left >= 0 && left + element.offsetWidth <= root.clientWidth;
      const pointed = !event.target.matches(':focus-visible');
      if (!whole && !pointed && !resuming) goTo(id, { focus: false });
    }
  });

  // `resize` llega antes que el `scroll` que provoca el nuevo tamaño: `current` aún es la de antes.
  addEventListener('resize', () => {
    const id = anchor ?? current;
    const same =
      kept?.anchor === anchor &&
      kept.width === root.clientWidth &&
      kept.height === root.clientHeight;
    if (same) glide(kept.left, { instant: true });
    else if (id) glide(center(id) - root.clientWidth / 2, { instant: true });
    update();
  });

  root.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // ampliar la página
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        halt(); // gesto lateral: lo mueve el navegador
        release();
        return;
      }
      event.preventDefault();
      const unit = [1, 40, root.clientWidth][event.deltaMode];
      glideBy(event.deltaY * unit);
    },
    { passive: false },
  );

  document.addEventListener('keydown', (event) => {
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!direction || !active || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open]')) return;
    event.preventDefault();
    glideBy(direction * row.querySelector('.cabinet').offsetWidth * 1.1);
  });

  // Arrastre con ratón. El táctil usa el desplazamiento nativo.
  root.addEventListener('pointerdown', (event) => {
    halt();
    release();
    dragged = false;
    const onScrollbar = event.clientY > root.getBoundingClientRect().top + root.clientHeight;
    if (event.pointerType !== 'mouse' || event.button !== 0 || onScrollbar) return;
    drag = {
      startX: event.clientX,
      startScroll: root.scrollLeft,
      x: event.clientX,
      time: event.timeStamp,
      speed: 0,
    };
  });

  root.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!(event.buttons & 1)) {
      endDrag(event); // se soltó fuera de la ventana
      return;
    }
    const distance = event.clientX - drag.startX;
    if (!dragged) {
      if (Math.abs(distance) <= DRAG_PX) return;
      dragged = true;
      release();
      root.setPointerCapture(event.pointerId);
      root.classList.add('dragging');
    }
    const elapsed = Math.max(1, event.timeStamp - drag.time);
    drag.speed = drag.speed * 0.4 + ((drag.x - event.clientX) / elapsed) * 0.6;
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    root.scrollLeft = drag.startScroll - distance;
  });

  function endDrag(event) {
    if (!drag) return;
    const { speed, time } = drag;
    drag = null;
    root.classList.remove('dragging');
    const stopped = event.timeStamp - time > 60;
    if (dragged && !stopped && !calm.matches) {
      glide(root.scrollLeft + clamp(speed, -4, 4) * THROW_MS, { time: THROW_MS });
    }
  }
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);
  root.addEventListener('dragstart', (event) => event.preventDefault());

  // Un arrastre nunca pulsa nada. El teclado llega con `detail` 0 y siempre pasa.
  root.addEventListener(
    'click',
    (event) => {
      if (!dragged || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );

  moveLayers();

  return {
    goTo,
    element: (id) => places.get(id)?.element,
    spot: () => current,
    // Visible: su centro está dentro del pasillo.
    isVisible(id) {
      const place = places.get(id);
      if (!place) return false;
      const box = place.element.getBoundingClientRect();
      const view = root.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      return middle >= view.left && middle <= view.right;
    },
    // Apagado no se mueve ni recibe foco: hay algo encima.
    setActive(on) {
      if (!on && active) {
        halt();
        const { scrollLeft: left, clientWidth: width, clientHeight: height } = root;
        kept = { anchor, left, width, height };
      }
      active = on;
      root.inert = !on;
      lightScreens();
      resuming = on;
      queueMicrotask(() => {
        resuming = false;
      });
    },
  };
}
