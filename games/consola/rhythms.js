// Los ritmos de la casa: dos compases de semicorcheas para batería, bajo y teclas.
// Batería: una fila por pad, `x` golpea. Bajo y teclas: el número es el pad (1 a 8) y `-` lo alarga.
export const STEPS = 32;

const [KICK, SNARE, CLAP, HAT, OPEN, CONGA, GUIRA, CRASH] = [0, 1, 2, 3, 4, 5, 6, 7];

export const RHYTHMS = [
  {
    id: 'house',
    name: 'House',
    bpm: 122,
    drums: {
      [KICK]: 'x...x...x...x...',
      [CLAP]: '....x.......x...',
      [HAT]: 'x..xx..xx..xx.xx',
      [OPEN]: '..x...x...x...x.',
    },
    bass: '..1...1.1-..1.3-..6...6.7-..7.5-',
    keys: '1--1--..1-....1-6--6--..7-....7-',
  },
  {
    id: 'cumbia',
    name: 'Cumbia',
    bpm: 94,
    drums: {
      [KICK]: 'x.......x.......',
      [SNARE]: '....x.......x...',
      [GUIRA]: 'x.xxx.xxx.xxx.xx',
      [CONGA]: '..x...xx..x..xxx',
    },
    bass: '1---..3-5-..1-..4---..5-7-..5-..',
    keys: '..1-..1-..1-..1-..4-..4-..5-..5-',
  },
  {
    id: 'reggaeton',
    name: 'Reguetón',
    bpm: 94,
    drums: {
      [KICK]: 'x...x...x...x...',
      [SNARE]: '...x..x....x..x.',
      [HAT]: 'x.x.x.x.x.x.x.x.',
    },
    bass: '1--1--1-....1-..6--6--6-7--7--7-',
    keys: '1-----..1-1-....6-----..7-----..',
  },
  {
    id: 'hiphop',
    name: 'Hip hop',
    bpm: 88,
    swing: 0.28,
    drums: {
      [KICK]: 'x......x..x.....x..x...x..x.....',
      [SNARE]: '....x.......x...',
      [HAT]: 'x.x.x.x.x.x.x.xx',
      [OPEN]: '..............x.................',
    },
    bass: '1--....1..3-....4--....4..3-..1-',
    keys: '1------.........4------...3-----',
  },
  {
    id: 'rock',
    name: 'Rock',
    bpm: 124,
    drums: {
      [KICK]: 'x.....x.x.x.....',
      [SNARE]: '....x.......x...',
      [HAT]: '..x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.',
      [CRASH]: 'x...............................',
    },
    bass: '1.1.1.1.1.1.1.3.6.6.6.6.7.7.7.7.',
    keys: '1------.1---1-..6------.7------.',
  },
];

function readNotes(text) {
  const notes = [];
  [...text].forEach((mark, step) => {
    if (mark === '-') notes.at(-1).length++;
    else if (mark !== '.') notes.push({ step, pad: Number(mark) - 1, length: 1 });
  });
  return notes;
}

function readHits(rows) {
  return Object.entries(rows).flatMap(([pad, row]) =>
    [...row.repeat(STEPS / row.length)].flatMap((mark, step) =>
      mark === 'x' ? [{ step, pad: Number(pad), length: 1 }] : [],
    ),
  );
}

// Lo que toca cada instrumento en un ritmo.
export const readRhythm = ({ drums, bass, keys }) => ({
  drums: readHits(drums),
  bass: readNotes(bass),
  keys: readNotes(keys),
});
