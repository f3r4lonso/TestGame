// Los temas de DJ Gengis y cómo suenan. Cada uno se descarga al ponerlo, nunca antes.
export const TRACKS = [
  { id: 'empty-room', title: 'Empty Room Loop' },
  { id: 'tick-tock', title: 'Tick-tock in the Dark' },
  { id: 'pixelated-panic', title: 'Pixelated Panic' },
  { id: 'victory-fades', title: 'Victory Fades' },
];

const VOLUME = 0.6;

// `onTrack(track)`: empieza un tema nuevo. `onState({ playing, track, failed })`: algo cambió.
export function createMusic({ sound, onTrack, onState }) {
  const audio = new Audio();
  audio.preload = 'none';
  audio.volume = VOLUME;
  let index = -1;
  let suspended = false; // la calló un juego: restore() la reanuda
  let failed = false;

  const notify = () => onState({ playing: !audio.paused, track: TRACKS[index], failed });

  function stop() {
    suspended = false;
    audio.pause();
    notify();
  }

  function start() {
    suspended = false;
    failed = false;
    sound.claimMusic(stop);
    const mine = index;
    audio.play().catch((error) => {
      // Pararla o cambiar de tema mientras carga no es un fallo.
      if (error.name === 'AbortError' || mine !== index) return;
      failed = true;
      stop();
    });
    notify();
  }

  function next() {
    // Pedir música enciende el sonido del salón: es un gesto de quien juega.
    if (!sound.isOn()) sound.setOn(true);
    index = (index + 1) % TRACKS.length;
    audio.src = new URL(`./music/${TRACKS[index].id}.mp3`, import.meta.url).href;
    start();
    onTrack(TRACKS[index]);
  }

  audio.addEventListener('ended', next);
  audio.addEventListener('pause', notify); // también desde las teclas multimedia
  audio.addEventListener('play', notify);
  sound.onChange((on) => {
    if (!on) stop();
  });

  return {
    isPlaying: () => !audio.paused,
    next,
    stop,
    suspend() {
      if (audio.paused) return;
      audio.pause();
      suspended = true;
    },
    restore() {
      if (suspended) start();
    },
  };
}
