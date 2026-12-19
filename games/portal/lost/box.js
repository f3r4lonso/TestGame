// La caja de objetos perdidos: un diálogo modal con los objetos revueltos y el jefe asomado al borde.
// main.js la importa la primera vez que se pulsa «Objetos perdidos». Los juegos se abren con `openGame`
// (la caja se cierra) y cada juguete es un módulo que se descarga al sacarlo, no antes.
import { bossArt } from '../assets/boss-art.js';
import { boxArt, objectArt, tagArt } from './assets/lost-art.js';
import { availableObjects, speechSource } from './objects.js';

const BUBBLE_MS = 3000; // lo que dura el bocadillo del jefe
const REANNOUNCE_MS = 150; // el texto queda vacío este rato para que se vuelva a anunciar
const GAME_DELAY_MS = 650; // lo que se ve la frase del jefe antes de abrir un juego
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Cada juguete: cómo se carga y cómo se monta en la vista del objeto. `mount` devuelve con qué
// desmontarlo (o null). El walkman es una sola instancia para todo el salón: se desmonta, no se destruye.
const TOYS = {
  eight: async (container, { sound }) => {
    const { mount } = await import('./eight-ball.js');
    const toy = await mount(container, { sound });
    return () => toy?.destroy?.();
  },
  maze: async (container, { sound }) => {
    const { mount } = await import('./maze.js');
    const toy = await mount(container, { sound });
    return () => toy?.destroy?.();
  },
  walkman: async (container, { getWalkman }) => {
    const walkman = await getWalkman();
    await walkman.mount(container);
    return () => walkman.unmount();
  },
};

function stylesheet() {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./lost.css', import.meta.url).href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve); // sin estilo sigue funcionando, solo feo
    document.head.append(link);
  });
}

// Todo texto entra con textContent.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text) {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

// El jefe del mostrador recortado a la cabeza, con ids propios para no chocar con los de la entrada.
// Depende del viewBox de `bossArt`: si cambia, el jefe sale entero (y se avisa) en vez de recortado.
const BOSS_VIEWBOX = 'viewBox="0 -40 500 460"';
function peekingBoss() {
  const art = bossArt({ body: 'counter' });
  if (!art.includes(BOSS_VIEWBOX)) {
    console.warn('El dibujo del jefe cambió de viewBox: la caja no puede recortarlo a la cabeza.');
  }
  return art
    .replace(BOSS_VIEWBOX, 'viewBox="60 -10 380 300" aria-hidden="true" focusable="false"')
    .replaceAll('boss-counter-eyes', 'boss-lost-eyes');
}

// `games` es el catálogo (Truco y Solitario salen de ahí) y `cube` el juego del cubo.
// `pokedex` dice si la Pokédex está en la caja (POKEDEX_ENABLED).
export function createLostBox({ brain, sound, controls, openGame, games, cube, pokedex = false }) {
  const ready = stylesheet();
  const objects = availableObjects({ pokedex });

  const dialog = element('dialog', 'lost-box');
  dialog.id = 'lost-box';
  dialog.setAttribute('aria-labelledby', 'lost-title');

  const title = element('h2', 'lost-title', 'Objetos perdidos');
  title.id = 'lost-title';
  const close = button('push lost-close', 'Cerrar');
  const head = element('div', 'lost-head');
  head.append(title, close);

  // El jefe asoma por el borde de la caja; su frase se dibuja en el bocadillo y se lee en la región viva.
  const boss = element('div', 'lost-boss');
  boss.setAttribute('aria-hidden', 'true');
  boss.innerHTML = peekingBoss(); // plantilla fija, sin texto variable
  const bubble = element('p', 'lost-bubble');
  bubble.setAttribute('aria-hidden', 'true');
  // En la caja asoma por la pared del fondo; con un juguete fuera, va al pie de su vista.
  const speech = element('div', 'lost-speech');
  speech.append(bubble, boss);
  const live = element('p', 'lost-live');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');

  // Vista de la caja: el cartón de fondo y los objetos encima.
  const crate = element('div', 'lost-crate');
  const art = element('div', 'lost-crate-art');
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = boxArt;
  art.firstElementChild.setAttribute('preserveAspectRatio', 'none'); // en vertical la caja se estira
  const list = element('ul', 'lost-objects');
  list.setAttribute('role', 'list'); // sin viñetas, Safari le quita la semántica
  list.dataset.count = String(objects.length);
  const buttons = new Map();
  for (const object of objects) {
    const item = element('li', 'lost-item');
    const take = button('lost-object');
    take.dataset.object = object.id;
    take.setAttribute('aria-label', `${object.name}. Lo perdió ${object.owner}`);
    const picture = element('span', 'lost-object-art');
    picture.setAttribute('aria-hidden', 'true');
    picture.innerHTML = objectArt[object.id];
    const tag = element('span', 'lost-tag');
    tag.setAttribute('aria-hidden', 'true');
    tag.innerHTML = tagArt;
    const label = element('span', 'lost-tag-text');
    label.append(element('span', 'lost-tag-by', 'Perdido por'), element('span', 'lost-tag-owner', object.owner));
    tag.append(label);
    take.append(picture, tag);
    take.addEventListener('click', () => takeOut(object));
    item.append(take);
    list.append(item);
    buttons.set(object.id, take);
  }
  crate.append(art, list, speech);

  // Vista de un juguete: su nombre, «Guardar en la caja» y el sitio donde se monta.
  const toyView = element('section', 'lost-toy');
  toyView.hidden = true;
  toyView.setAttribute('aria-labelledby', 'lost-toy-title');
  const toyTitle = element('h3', 'lost-toy-title');
  toyTitle.id = 'lost-toy-title';
  toyTitle.tabIndex = -1;
  const stow = button('push lost-stow', 'Guardar en la caja');
  const toyBar = element('div', 'lost-toy-bar');
  toyBar.append(toyTitle, stow);
  const toyBody = element('div', 'lost-toy-body');
  toyView.append(toyBar, toyBody);

  const stage = element('div', 'lost-stage');
  stage.append(crate, toyView);
  dialog.append(head, stage, live);
  document.body.append(dialog);

  let opener = null;
  let current = null; // juguete fuera de la caja: { id, unmount }
  let token = 0; // cada juguete sacado lo sube: un módulo que llega tarde para otro no se monta
  let leaving = false; // se está abriendo un juego: la caja ya no responde
  let bubbleTimer = 0;
  let sayTimer = 0;
  let liveTimer = 0;
  let gameTimer = 0;
  let walkman = null; // promesa de la única instancia
  let dex = null; // promesa del panel de la Pokédex

  // ---------- El jefe ----------

  function announce(text) {
    clearTimeout(sayTimer);
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => (live.textContent = ''), BUBBLE_MS);
    if (live.textContent !== text) {
      live.textContent = text;
      return;
    }
    live.textContent = '';
    sayTimer = setTimeout(() => (live.textContent = text), REANNOUNCE_MS);
  }

  function hush() {
    bubble.classList.remove('show');
    boss.classList.remove('talking');
    clearTimeout(bubbleTimer);
    clearTimeout(sayTimer);
    clearTimeout(liveTimer);
    live.textContent = '';
    dropDexLive();
  }

  function speak(source) {
    const line = brain.react(source);
    if (!line) return;
    announce(line);
    bubble.textContent = line;
    bubble.classList.add('show');
    boss.classList.add('talking');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.classList.remove('show');
      boss.classList.remove('talking');
    }, BUBBLE_MS);
    return line;
  }

  // Con la Pokédex abierta (modal), la caja queda inerte y su región viva no se lee: la frase se lee
  // desde una región propia dentro del panel. Se mete vacía y se llena un instante después para que se anuncie.
  let dexLive = null;
  let dexLiveTimer = 0;
  function announceInPanel(text) {
    dropDexLive();
    const panel = [...document.querySelectorAll('dialog[open]')].filter((node) => node !== dialog).pop();
    if (!text || !panel) return;
    dexLive = element('p', 'lost-dex-live');
    dexLive.setAttribute('aria-live', 'polite');
    dexLive.setAttribute('aria-atomic', 'true');
    panel.append(dexLive);
    const region = dexLive;
    dexLiveTimer = setTimeout(() => (region.textContent = text), REANNOUNCE_MS);
  }
  function dropDexLive() {
    clearTimeout(dexLiveTimer);
    dexLive?.remove();
    dexLive = null;
  }

  // ---------- Juguetes ----------

  function getWalkman() {
    walkman ??= import('./walkman.js')
      .then(({ createWalkman }) =>
        createWalkman({ sound, controls, onOpen: (trigger) => open(trigger, 'walkman') }),
      )
      .catch((error) => {
        walkman = null; // se reintenta la próxima vez
        throw error;
      });
    return walkman;
  }

  function getPokedex() {
    dex ??= import('../pokedex/index.js')
      .then(({ createPokedex }) => createPokedex({ sound }))
      .catch((error) => {
        dex = null;
        throw error;
      });
    return dex;
  }

  function showCrate(focusId) {
    toyView.hidden = true;
    crate.hidden = false;
    crate.append(speech);
    dialog.classList.remove('lost-using');
    const target = buttons.get(focusId);
    if (target && dialog.open) target.focus({ preventScroll: true });
  }

  // Desmonta el juguete que esté fuera. Devuelve su id.
  function putAway() {
    token++;
    const id = current?.id ?? null;
    try {
      current?.unmount?.();
    } catch (error) {
      console.warn('El juguete no se guardó bien:', error);
    }
    current = null;
    toyBody.replaceChildren();
    return id;
  }

  function stowToy() {
    const id = putAway();
    sound.play('pop');
    showCrate(id);
  }

  async function showToy(object) {
    putAway();
    const mine = token;
    current = { id: object.id, unmount: null };
    toyTitle.textContent = object.name;
    toyBody.replaceChildren(element('p', 'lost-toy-note', 'Sacándolo de la caja…'));
    crate.hidden = true;
    toyView.hidden = false;
    toyView.append(speech);
    dialog.classList.add('lost-using');
    toyTitle.focus({ preventScroll: true });
    const note = toyBody.firstElementChild;
    // Se monta ya en la página: el juguete mide su sitio y puede enfocar lo suyo (el laberinto, su canvas).
    const container = element('div', 'lost-toy-mount');
    container.dataset.toy = object.id;
    container.tabIndex = -1;
    toyBody.append(container);
    try {
      const unmount = await TOYS[object.id](container, { sound, getWalkman });
      if (mine !== token) {
        unmount?.();
        return;
      }
      current.unmount = unmount;
      note.remove();
    } catch (error) {
      if (mine !== token) return;
      console.warn(`No se pudo sacar ${object.name}:`, error);
      toyBody.replaceChildren(
        element('p', 'lost-toy-note', 'Este objeto se ha atascado en la caja. Guárdalo y vuelve a probar.'),
      );
    }
    if (mine === token && !toyView.contains(document.activeElement)) {
      toyTitle.focus({ preventScroll: true });
    }
  }

  async function takePokedex(take) {
    const mine = token; // sacar otro juguete o cerrar la caja lo sube
    try {
      const panel = await getPokedex();
      // Mientras se descargaba, se sacó otro juguete o se cerró la caja: ya no toca abrirla.
      if (!dialog.open || mine !== token || current || crate.hidden) return;
      panel.open(take, () => {
        dropDexLive();
        speak('pokedexBack');
        if (dialog.open) take.focus({ preventScroll: true });
      });
      // Después de abrir: el bocadillo se ve en la caja y la frase se lee desde el panel.
      announceInPanel(speak('pokedex'));
    } catch (error) {
      console.warn('Sin Pokédex:', error);
    }
  }

  // ---------- Sacar un objeto ----------

  function takeOut(object) {
    if (leaving || !dialog.open) return;
    const take = buttons.get(object.id);
    // La Pokédex habla al abrirse su panel (takePokedex), no antes de quedar la caja inerte.
    if (object.id !== 'pokedex') speak(speechSource(object.id));
    if (object.kind === 'toy') {
      if (object.id === 'pokedex') takePokedex(take);
      else {
        sound.play('pop');
        showToy(object);
      }
      return;
    }
    // Un juego: se ve la frase un momento, se cierra la caja y se abre. Al cerrarlo se vuelve al salón.
    const game = object.gameId === 'cubo' ? cube : games.find((entry) => entry.id === object.gameId);
    if (!game) return;
    leaving = true;
    dialog.classList.add('lost-leaving');
    take.classList.add('taken');
    const trigger = opener?.isConnected ? opener : document.getElementById('btn-lost');
    gameTimer = setTimeout(
      () => {
        leaving = false;
        dialog.classList.remove('lost-leaving');
        take.classList.remove('taken');
        if (!dialog.open) return;
        dialog.close();
        openGame(game, trigger);
      },
      calm.matches ? 0 : GAME_DELAY_MS,
    );
  }

  // ---------- Diálogo ----------

  close.addEventListener('click', () => dialog.close());
  stow.addEventListener('click', stowToy);

  // Escape con un juguete fuera lo guarda; en la caja, la cierra (cierre nativo).
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !current) return;
    event.preventDefault();
    stowToy();
  });
  dialog.addEventListener('cancel', (event) => {
    if (leaving) event.preventDefault();
    else if (current) {
      event.preventDefault();
      stowToy();
    }
  });
  dialog.addEventListener('close', () => {
    clearTimeout(gameTimer);
    leaving = false;
    dialog.classList.remove('lost-leaving');
    for (const take of buttons.values()) take.classList.remove('taken');
    putAway();
    showCrate(null);
    hush();
    // Si quien la abrió ya no está (el minirreproductor se quita al pausar), el foco va a su botón.
    // Con el que la abrió ya quitado, el foco aún puede seguir en un objeto de la caja cerrada.
    const active = document.activeElement;
    const lost = !active || active === document.body || dialog.contains(active);
    const back = opener?.isConnected ? opener : document.getElementById('btn-lost');
    if (lost) back?.focus({ preventScroll: true });
    opener = null;
  });

  // `focusId`: el objeto que se saca al abrir (el minirreproductor abre así el walkman).
  async function open(trigger, focusId) {
    await ready;
    const object = objects.find((o) => o.id === focusId);
    if (dialog.open) {
      if (object && current?.id !== object.id) takeOut(object);
      return;
    }
    if (document.querySelector('dialog[open]')) return; // otro diálogo encima (el plano)
    opener = trigger instanceof HTMLElement ? trigger : document.activeElement;
    showCrate(null);
    dialog.showModal();
    sound.play('pop');
    if (object) takeOut(object);
    else {
      speak('lost-open');
      buttons.values().next().value?.focus({ preventScroll: true });
    }
  }

  return {
    open,
    isOpen: () => dialog.open,
    // Se entra en una máquina: el walkman no suena encima de un juego.
    gameOpened() {
      walkman?.then((player) => player.suspend?.()).catch(() => {});
    },
    gameClosed() {
      walkman?.then((player) => player.restore?.()).catch(() => {});
    },
  };
}
