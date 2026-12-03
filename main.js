// Portal: monta el salón y conecta sus piezas.
import { createCabinet, refreshRecord } from './games/portal/cabinet.js';
import { games } from './games/portal/catalog.js';
import { createHallway } from './games/portal/hallway.js';
import { stations } from './games/portal/layout.js';
import { bindFullscreenButton, createPlayer } from './games/portal/player.js';

const controls = document.getElementById('controls');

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
  player.open(game, trigger);
  setHallActive(false);
}

const builders = {
  cabinet(id) {
    const game = games.find((entry) => entry.id === id);
    return createCabinet(game, { onOpen: openGame });
  },
};

const hallway = createHallway(document.getElementById('hallway'), {
  stations,
  build: ({ type, id }) => builders[type]?.(id) ?? null,
});

const fullscreen = document.getElementById('btn-fullscreen');
fullscreen.hidden = !document.fullscreenEnabled; // por ejemplo, en iPhone
bindFullscreenButton(fullscreen, document.documentElement);
