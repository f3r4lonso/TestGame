// Portal: monta el salón y conecta sus piezas.
import { createBoss } from './games/portal/boss.js';
import { createBossBrain } from './games/portal/boss-brain.js';
import { bossLines } from './games/portal/boss-lines.js';
import { createCabinet, refreshRecord } from './games/portal/cabinet.js';
import { games } from './games/portal/catalog.js';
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
const soundButton = document.getElementById('btn-sound');
const sound = createSound();

function setHallActive(on) {
  hallway.setActive(on);
  controls.inert = !on;
}

const player = createPlayer({
  onClose(game) {
    setHallActive(true);
    refreshRecord(hallway.element(game.id), game.id);
  },
});

function openGame(game, trigger) {
  if (!player.isOpen()) sound.play('coin');
  player.open(game, trigger);
  setHallActive(false);
}

// El jefe se construye con el pasillo: `hallway` aún no existe y solo se consulta al reaccionar.
const boss = createBoss({
  brain: createBossBrain({ lines: bossLines }),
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

// En la entrada solo queda a mano el botón del sonido.
function setAtDesk(on) {
  document.body.classList.toggle('at-desk', on);
  hallway.setActive(!on);
  for (const control of controls.children) control.inert = on && control !== soundButton;
}

const entrance = createEntrance(document.getElementById('entrance'), {
  sound,
  onEnter() {
    setSession(INSIDE_KEY, '1');
    entrance.hide();
    setAtDesk(false);
    // En la misma tarea que reactiva el pasillo, para que no se mueva.
    hallway.element(hallway.spot()).focus({ preventScroll: true });
  },
});

if (getSession(INSIDE_KEY) === '1') {
  entrance.hide();
  hallway.goTo(getSession(SPOT_KEY), { focus: false, instant: true });
} else {
  setAtDesk(true);
  entrance.show();
}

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

const fullscreen = document.getElementById('btn-fullscreen');
fullscreen.hidden = !document.fullscreenEnabled; // por ejemplo, en iPhone
bindFullscreenButton(fullscreen, document.documentElement);
