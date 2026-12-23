// La banda: toca los pads al momento, graba lo que se toca y lo repite en dos compases.
import { INSTRUMENTS } from './instruments.js';
import { readRhythm, STEPS } from './rhythms.js';

const AHEAD = 0.12; // segundos que se programan por adelantado
const AHEAD_HIDDEN = 1.6; // en segundo plano el navegador apenas avisa

// `play(id, pad, time)` hace sonar una nota y devuelve cómo soltarla.
export function createBand({ clock, play, now, latency = () => 0, onChange = () => {} }) {
  const tracks = Object.fromEntries(INSTRUMENTS.map(({ id }) => [id, { notes: [], muted: false }]));
  let double = false; // semicorcheas al doble, para que un house no vaya a 75
  let swing = 0;
  let next = 0; // siguiente semicorchea por programar
  const perBeat = () => (double ? 8 : 4);
  const stepAt = (time) => clock.beatAt(time) * perBeat();
  const timeOf = (step) => clock.timeOf(step / perBeat());
  const resync = () => {
    next = Math.ceil(stepAt(now()));
  };

  const band = {
    tracks,
    playing: false,
    recording: false,
    rhythm: null,
    isEmpty: () => Object.values(tracks).every(({ notes }) => notes.length === 0),
    // Semicorchea que suena ahora, de 0 a 31.
    step: () => ((Math.floor(stepAt(now() - latency())) % STEPS) + STEPS) % STEPS,
    resync,

    start() {
      band.playing = true;
      resync();
      onChange();
    },
    stop() {
      band.playing = false;
      band.recording = false;
      onChange();
    },
    setRecording(on) {
      band.recording = on;
      if (on && !band.playing) band.start();
      else onChange();
    },
    // `free`: no suena ningún plato, así que el ritmo puede poner su propio tempo.
    setRhythm(rhythm, { free }) {
      const time = now();
      if (free) {
        clock.setBpm(rhythm.bpm, time);
        if (!band.playing) clock.align(0, time + 0.05);
        double = false;
      } else {
        const distance = (bpm) => Math.abs(Math.log(bpm / rhythm.bpm));
        double = distance(clock.bpm * 2) < distance(clock.bpm);
      }
      swing = rhythm.swing ?? 0;
      band.rhythm = rhythm.id;
      for (const [id, notes] of Object.entries(readRhythm(rhythm))) {
        tracks[id].notes = notes;
        tracks[id].muted = false;
      }
      band.start();
    },
    toggleMute(id) {
      tracks[id].muted = !tracks[id].muted;
      onChange();
    },
    clear(id) {
      tracks[id].notes = [];
      onChange();
    },

    // Suena ya; si se está grabando, se guarda en la semicorchea más cercana. Devuelve cómo soltarlo.
    press(id, pad) {
      const release = play(id, pad, now());
      let note = null;
      let from = 0;
      if (band.recording) {
        from = stepAt(now() - latency());
        const step = Math.round(from);
        const track = tracks[id];
        note = { step: ((step % STEPS) + STEPS) % STEPS, pad, length: 1, born: step };
        track.notes = track.notes.filter((old) => old.step !== note.step || old.pad !== pad);
        track.notes.push(note);
        track.muted = false;
        onChange();
      }
      return () => {
        release?.(now());
        if (!note) return;
        const length = Math.round(stepAt(now() - latency()) - from);
        note.length = Math.min(STEPS - 1, Math.max(1, length));
        onChange();
      };
    },

    // Programa lo que viene. Se llama muchas veces por segundo.
    schedule(hidden = false) {
      if (!band.playing) return;
      const until = now() + (hidden ? AHEAD_HIDDEN : AHEAD);
      if (timeOf(next) < now() - 0.05) resync();
      for (; timeOf(next) < until; next++) {
        const step = ((next % STEPS) + STEPS) % STEPS;
        const size = timeOf(next + 1) - timeOf(next);
        const time = timeOf(next) + (next % 2 ? swing * size : 0);
        for (const [id, { notes, muted }] of Object.entries(tracks)) {
          if (muted) continue;
          for (const note of notes) {
            if (note.step !== step || note.born >= next) continue; // recién grabada: ya sonó
            play(id, note.pad, time)?.(time + note.length * size * 0.92);
          }
        }
      }
    },
  };
  return band;
}
