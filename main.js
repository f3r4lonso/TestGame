// Portal: monta el salón y conecta sus piezas.
import { createBoss } from './games/portal/boss.js';
import { createBossBrain } from './games/portal/boss-brain.js';
import { bossLines } from './games/portal/boss-lines.js';
import { createCabinet, refreshRecord } from './games/portal/cabinet.js';
import { games } from './games/portal/catalog.js';
import { POKEDEX_ENABLED } from './games/portal/config.js';
import { createEntrance } from './games/portal/entrance.js';
import { createAboutSign, createFloorPlan } from './games/portal/floor-plan.js';
import { createHallway } from './games/portal/hallway.js';
import { stations } from './games/portal/layout.js';
import { bindFullscreenButton, createPlayer } from './games/portal/player.js';
import { createSound } from './games/portal/sound.js';
import { getSession, setSession } from './games/portal/storage.js';
import { createToy } from './games/portal/toys.js';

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

const player = createPlayer({
  onClose(game) {
    setHallActive(true);
    if (game.id !== 'cubo') refreshRecord(hallway.element(game.id), game.id);
  },
});

function openGame(game, trigger) {
  if (!player.isOpen()) sound.play('coin');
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

const builders = {
  cabinet(id) {
    const game = games.find((entry) => entry.id === id);
    return createCabinet(game, { onOpen: openGame });
  },
  toy: (id) => createToy(id, { onDisturb: boss.disturb, sound }),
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
    hallway
      .element(hallway.spot())
      .focus({ preventScroll: true, focusVisible: !lastInputPointer });
  },
});

if (getSession(INSIDE_KEY) === '1') {
  entrance.hide();
  hallway.goTo(getSession(SPOT_KEY), { focus: false, instant: true });
} else {
  setAtDesk(true);
  entrance.show();
}

const cubeButton = document.getElementById('btn-cubo');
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
cubeButton.addEventListener('click', () => openGame(cube, cubeButton));

const planButton = document.getElementById('btn-plan');
planButton.addEventListener('click', () => {
  if (document.body.classList.contains('at-desk') || player.isOpen()) return;
  floorPlan.open(planButton);
});

document.getElementById('btn-entrance').addEventListener('click', () => {
  setAtDesk(true);
  entrance.show({ editing: true });
});

soundButton.setAttribute('aria-pressed', String(sound.isOn()));
soundButton.addEventListener('click', () => {
  soundButton.setAttribute('aria-pressed', String(sound.toggle()));
  sound.play('pop');
});

// La Pokédex del jefe es opcional y queda fuera del camino crítico: se carga con la página ya lista
// y sin nada que la nombre mientras la constante esté apagada.
if (POKEDEX_ENABLED) {
  // Contesta el jefe de donde se sacó; al devolverla, el del lugar donde está quien juega.
  const bossAnswers = (source, atDesk) => {
    if (!atDesk) {
      boss.disturb(source);
      return;
    }
    const line = brain.react(source);
    if (line) entrance.speak(line);
  };
  const mount = () =>
    import('./games/portal/pokedex/index.js')
      .then(({ mountPokedex }) =>
        mountPokedex({
          pockets: [...document.querySelectorAll('[data-pocket]')],
          controls,
          sound,
          onTake: ({ pocket }) => bossAnswers('pokedex', Boolean(pocket.closest('#entrance'))),
          onReturn: () => bossAnswers('pokedexBack', document.body.classList.contains('at-desk')),
        }),
      )
      .catch((error) => console.warn('Sin Pokédex:', error));
  const whenIdle = () =>
    'requestIdleCallback' in globalThis
      ? requestIdleCallback(mount, { timeout: 1000 })
      : setTimeout(mount, 300);
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle, { once: true });
}

const fullscreen = document.getElementById('btn-fullscreen');
fullscreen.hidden = !document.fullscreenEnabled; // por ejemplo, en iPhone
bindFullscreenButton(fullscreen, document.documentElement);
