// Los temas del salón con lo que necesita la consola, medido sobre los MP3: tempo, segundo en que
// cae un pulso y tonalidad (0 es Do; todos están en modo menor).
import { TRACKS } from '../portal/dj-music.js';

const measured = {
  'empty-room': { bpm: 76.13, first: 0.06, key: 7 },
  'tick-tock': { bpm: 111.11, first: 0.52, key: 4 },
  'pixelated-panic': { bpm: 75, first: 0.195, key: 4 },
  'victory-fades': { bpm: 75, first: 0.015, key: 0 },
};

export const tracks = TRACKS.filter(({ id }) => measured[id]).map((track) => ({
  ...track,
  ...measured[track.id],
  url: new URL(`../portal/music/${track.id}.mp3`, import.meta.url).href,
}));
