// Portal: monta el salón y conecta sus piezas.
import { createBoss } from './games/portal/boss.js';
import { createBossBrain } from './games/portal/boss-brain.js';
import { bossLines } from './games/portal/boss-lines.js';
import { createCabinet, refreshRecord } from './games/portal/cabinet.js';
import { games } from './games/portal/catalog.js';
import { POKEDEX_ENABLED } from './games/portal/config.js';
import { createEntrance } from './games/portal/entrance.js';
import { createAboutSign, createFloorPlan } from './games/portal/floor-plan.js';
import { djLines } from './games/portal/dj-lines.js';
import { createDj } from './games/portal/dj.js';
import { hackerLines } from './games/portal/hacker-lines.js';
import { createHacker } from './games/portal/hacker.js';
import { createHallway } from './games/portal/hallway.js';
import { stations } from './games/portal/layout.js';
import { bindFullscreenButton, createPlayer } from './games/portal/player.js';
import { createSound } from './games/portal/sound.js';
import { getSession, setSession } from './games/portal/storage.js';

const INSIDE_KEY = 'sma_portal_inside'; // '1' tras pasar por la entrada
const SPOT_KEY = 'sma_portal_spot'; // máquina más centrada

const controls = document.getElementById('controls');
const entranceRoot = document.getElementById('entrance');
const soundButton = document.getElementById('btn-sound');
const sound = createSound();

function setHallActive(on) {
  const atDesk = document.body.classList.contains('at-desk');
  hallway.setActive(on && !atDesk);
  if (atDesk) entranceRoot.inert = !on;
  controls.inert = !on;
}

let box = null; // la caja de objetos perdidos, cargada al primer clic en su botón

const player = createPlayer({
  onClose(game) {
    setHallActive(true);
    // Los juegos de la caja (Truco, Solitario, el cubo) no tienen máquina en el pasillo.
    const cabinet = hallway.element(game.id);
    if (cabinet) refreshRecord(cabinet, game.id);
    box?.gameClosed();
    dj.restore();
  },
});

function openGame(game, trigger) {
  clearTimeout(accepting); // abrir otra cosa anula el reto a medio aceptar
  if (!player.isOpen()) sound.play('coin');
  box?.gameOpened();
  dj.suspend();
  player.open(game, trigger);
  setHallActive(false);
}

// Un solo cerebro para los dos jefes: el hueco entre bocadillos cuenta para el conjunto.
const brain = createBossBrain({ lines: bossLines });

// El jefe se construye con el pasillo: `hallway` aún no existe y solo se consulta al reaccionar.
const boss = createBoss({
  brain,
  hallway: { isVisible: (id) => hallway.isVisible(id) },
  sound,
});

const dj = createDj({
  brain: createBossBrain({ lines: djLines, gap: 0 }),
  announce: boss.announce,
  onTrack: (note) => boss.disturb('music', note),
  onConsole(button) {
    sound.claimMusic(() => {}); // calla a DJ Gengis o al walkman: ahora pincha quien juega
    openGame(djConsole, button);
  },
  sound,
});

const djConsole = {
  id: 'consola',
  title: 'La consola de DJ Gengis',
  path: 'games/consola/index.html',
  enamel: '#7a4fc0',
};

// Antes de abrir su ordenador, un momento para leer a Morry y la queja del jefe.
const ACCEPT_MS = 1500;
let accepting = 0;

const morry = {
  id: 'morry',
  title: 'El PC de Morry',
  path: 'games/hacker/index.html',
  enamel: '#55703a',
};

const hacker = createHacker({
  brain: createBossBrain({ lines: hackerLines, gap: 0 }),
  announce: boss.announce,
  onAccept(button, note) {
    boss.disturb('hack', note);
    clearTimeout(accepting);
    accepting = setTimeout(() => {
      // Entretanto se pudo abrir el plano o la caja, o volver a la entrada.
      if (!document.querySelector('dialog[open], body.at-desk')) openGame(morry, button);
    }, ACCEPT_MS);
  },
  sound,
});

const toys = { dj, hacker };

const builders = {
  cabinet(id) {
    const game = games.find((entry) => entry.id === id);
    return createCabinet(game, { onOpen: openGame });
  },
  toy: (id) => toys[id]?.element,
  boss: () => boss.element,
  about: () => createAboutSign({ onOpen: (sign) => floorPlan.openAbout(sign) }),
};

const hallway = createHallway(document.getElementById('hallway'), {
  stations,
  build: ({ type, id }) => builders[type]?.(id) ?? null,
  onSpot: (id) => setSession(SPOT_KEY, id),
});

const floorPlan = createFloorPlan({ hallway, openGame });

// En la entrada solo queda a mano el botón del sonido y lo que se marque con `data-at-desk`.
function setAtDesk(on) {
  document.body.classList.toggle('at-desk', on);
  hallway.setActive(!on);
  for (const control of controls.children) {
    control.inert = on && control !== soundButton && !control.hasAttribute('data-at-desk');
  }
}

// Quien entra con el dedo o el ratón no necesita el anillo de foco en la primera máquina.
let lastInputPointer = false;
document.addEventListener('pointerdown', () => (lastInputPointer = true), true);
document.addEventListener('keydown', () => (lastInputPointer = false), true);

const entrance = createEntrance(entranceRoot, {
  sound,
  onEnter() {
    setSession(INSIDE_KEY, '1');
    entrance.hide();
    setAtDesk(false);
    // En la misma tarea que reactiva el pasillo, para que no se mueva.
    hallway.element(hallway.spot()).focus({ preventScroll: true, focusVisible: !lastInputPointer });
  },
});

if (getSession(INSIDE_KEY) === '1') {
  entrance.hide();
  hallway.goTo(getSession(SPOT_KEY), { focus: false, instant: true });
} else {
  setAtDesk(true);
  entrance.show();
}

// El cubo se abre desde la caja de objetos perdidos.
const cube = {
  id: 'cubo',
  title: 'El cubo del gaspacho',
  // En Pages se abre el juego de su propio repositorio, bajo el mismo origen.
  path:
    location.origin === 'https://f3r4lonso.github.io'
      ? 'https://f3r4lonso.github.io/cubo-del-jefe/'
      : 'games/cubo/index.html',
  enamel: '#2279c9',
};

// La caja queda fuera del camino crítico: se descarga la primera vez que se pulsa su botón.
const lostButton = document.getElementById('btn-lost');
let loadingBox = null;
function loadBox() {
  loadingBox ??= import('./games/portal/lost/box.js')
    .then(({ createLostBox }) => {
      box = createLostBox({
        brain,
        sound,
        controls,
        openGame,
        games,
        cube,
        pokedex: POKEDEX_ENABLED,
      });
      return box;
    })
    .catch((error) => {
      loadingBox = null; // el próximo clic lo reintenta
      throw error;
    });
  return loadingBox;
}
lostButton.addEventListener('click', () => {
  if (player.isOpen()) return;
  loadBox()
    .then((lost) => {
      // Mientras se descargaba pudo abrirse un juego (por ejemplo, desde el plano).
      if (!player.isOpen()) lost.open(lostButton);
    })
    .catch((error) => console.warn('Sin caja de objetos perdidos:', error));
});

const planButton = document.getElementById('btn-plan');
planButton.addEventListener('click', () => {
  if (document.body.classList.contains('at-desk') || player.isOpen()) return;
  floorPlan.open(planButton);
});

document.getElementById('btn-entrance').addEventListener('click', () => {
  setAtDesk(true);
  entrance.show({ editing: true });
});

// El sonido también se enciende desde fuera (el play del walkman): el botón sigue lo que diga `sound`.
const syncSoundButton = (on) => soundButton.setAttribute('aria-pressed', String(on));
syncSoundButton(sound.isOn());
sound.onChange?.(syncSoundButton);
soundButton.addEventListener('click', () => {
  syncSoundButton(sound.toggle());
  sound.play('pop');
});

const fullscreen = document.getElementById('btn-fullscreen');
fullscreen.hidden = !document.fullscreenEnabled; // por ejemplo, en iPhone
bindFullscreenButton(fullscreen, document.documentElement);
