// Cinta del walkman: cuatro temas chiptune originales y el secuenciador que los toca con Web Audio.
// Sin DOM: lo prueba tests/portal/walkman.test.mjs con un contexto falso.
//
// Notación de la melodía: «nota/pasos», en semicorcheas (`E5/4` = negra). Sin «/pasos» vale una corchea.
// `-` es silencio. Cada compás suma 16 pasos. Los acordes (uno por compás) dan el bajo y el arpegio.
// La batería es un compás de 16 caracteres: `k` bombo, `s` caja, `h` charles, `.` nada.

const STEPS_PER_BEAT = 4; // semicorcheas
const STEPS_PER_BAR = 16;
const DEFAULT_STEPS = 2; // corchea
const REPEATS = 2; // vueltas de cada tema antes de pasar al siguiente
const TICK_MS = 100; // cada cuánto se programa
const AHEAD_S = 0.2; // cuánto se programa por delante
const AHEAD_HIDDEN_S = 1.5; // con la pestaña oculta los temporizadores van a 1 Hz
const START_DELAY_S = 0.05;
const VOLUME = 0.5;
const FADE_S = 0.03; // al pausar se corta con un fundido corto, sin chasquido

const MIX = {
  lead: 0.09,
  arp: 0.028,
  bass: 0.13,
  kick: 0.35,
  snare: 0.14,
  hat: 0.05,
};

export const TAPE = {
  A: [
    {
      title: 'Ficha de la suerte',
      bpm: 140,
      lead: { wave: 'square', notes: 'A4 C5 E5 C5 D5/4 C5 B4 | A4/4 F4 A4 C5/6 -/2 | G4 C5 E5 G5 F5/4 E5 D5 | D5/6 B4/2 G4/8 | A4 C5 E5 A5 G5/4 E5 C5 | F5/4 E5 D5 C5/4 A4/4 | B4 D5 G5 F5 E5/4 D5/4 | E5/4 G#4/4 B4/4 E5/4' },
      chords: 'Am F C G Am F G E',
      bass: 'octave',
      drums: 'k.h.s.h.k.khs.h.',
    },
    {
      title: 'Paseo por el pasillo',
      bpm: 112,
      lead: { wave: 'square', notes: 'E5 G5 C6/4 B5 G5 E5/4 | A5/4 G5 E5 C5/4 E5/4 | F5 A5 D6/4 C6 A5 F5/4 | G5/6 F5/2 D5/4 B4/4 | C5 E5 G5 C6 E6/4 D6/4 | B5/4 G#5 E5 B4/4 G#5/4 | A5 G5 F5 A5 C6/4 A5/4 | B5/4 D6/4 G5/8' },
      chords: 'C Am Dm G C E F G',
      bass: 'walk',
      drums: 'k...s..hk.k.s...',
    },
  ],
  B: [
    {
      title: 'Mostrador de noche',
      bpm: 96,
      lead: { wave: 'triangle', notes: 'D5/6 F5/2 A5/4 G5/4 | F5/6 D5/2 Bb4/8 | C5/4 F5/4 A5/4 G5 F5 | E5/8 -/4 G5/4 | Bb5/6 A5/2 G5/4 D5/4 | F5/6 E5/2 D5/8 | E5/4 C#5/4 A4/4 C#5/4 | E5/12 -/4' },
      chords: 'Dm Bb F C Gm Dm A A',
      bass: 'long',
      drums: 'k.......s.....h.',
    },
    {
      title: 'Carrera de fichas',
      bpm: 168,
      lead: { wave: 'square', notes: 'E5 E5 G5 E5 B5/4 A5 G5 | E5 G5 C6/4 B5 A5 G5 E5 | D5 G5 B5 D6 B5/4 G5/4 | F#5/4 A5/4 D6/4 C6 A5 | G5 B5 E6/4 D6 B5 G5 B5 | C6/4 B5 G5 E5/4 G5/4 | F#5 D#5 B4 D#5 F#5 B5 A5 F#5 | D#6/8 B5/8' },
      chords: 'Em C G D Em C B B',
      bass: 'octave',
      drums: 'khshkhshkhshkkss',
    },
  ],
};

// ---- Partitura ----

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'C#5' → semitonos MIDI. A4 = 69.
function midi(name) {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`Nota no válida: ${name}`);
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return 12 * (Number(match[3]) + 1) + NAMES[match[1]] + accidental;
}

const hz = (note) => 440 * 2 ** ((note - 69) / 12);

// 'Am' → { root: MIDI en la octava 3, third: 3 }
function chord(name) {
  const match = /^([A-G][#b]?)(m?)$/.exec(name);
  if (!match) throw new Error(`Acorde no válido: ${name}`);
  return { root: midi(`${match[1]}3`), third: match[2] ? 3 : 4 };
}

// Convierte un tema en una lista de pasos: cada paso, las notas que empiezan en él.
function compile(track) {
  const chords = track.chords.split(/\s+/).map(chord);
  const length = chords.length * STEPS_PER_BAR;
  const steps = Array.from({ length }, () => []);

  let at = 0;
  for (const token of track.lead.notes.split(/[\s|]+/).filter(Boolean)) {
    const [name, size] = token.split('/');
    const len = size ? Number(size) : DEFAULT_STEPS;
    if (name !== '-' && at < length)
      steps[at].push({ kind: 'tone', wave: track.lead.wave, freq: hz(midi(name)), len, volume: MIX.lead });
    at += len;
  }

  chords.forEach(({ root, third }, bar) => {
    const start = bar * STEPS_PER_BAR;
    const arp = [0, third, 7, 12];
    for (let i = 0; i < STEPS_PER_BAR; i++) {
      // Arpeggio una octava por encima del bajo, en semicorcheas.
      steps[start + i].push({ kind: 'tone', wave: 'square', freq: hz(root + 12 + arp[i % 4]), len: 1, volume: MIX.arp });
      if (track.bass === 'octave' && i % 2 === 0)
        steps[start + i].push({ kind: 'tone', wave: 'triangle', freq: hz(root - 12 + (i % 4 ? 12 : 0)), len: 2, volume: MIX.bass });
      if (track.bass === 'walk' && i % 4 === 0)
        steps[start + i].push({ kind: 'tone', wave: 'triangle', freq: hz(root - 12 + [0, 7, 12, 7][i / 4]), len: 4, volume: MIX.bass });
      if (track.bass === 'long' && i % 8 === 0)
        steps[start + i].push({ kind: 'tone', wave: 'triangle', freq: hz(root - 12 + (i ? 7 : 0)), len: 8, volume: MIX.bass });
      const hit = track.drums[i];
      if (hit === 'k') steps[start + i].push({ kind: 'kick' });
      if (hit === 's') steps[start + i].push({ kind: 'snare' });
      if (hit === 'h') steps[start + i].push({ kind: 'hat' });
    }
  });
  return steps;
}

const SCORES = { A: TAPE.A.map(compile), B: TAPE.B.map(compile) };

// ---- Síntesis ----

const noiseBuffers = new WeakMap();
function noise(ctx) {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    const length = Math.floor((ctx.sampleRate || 44100) * 0.3);
    buffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

function envelope(ctx, out, volume, start, end) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.setValueAtTime(volume, Math.max(start + 0.006, end - 0.03));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  gain.connect(out);
  return gain;
}

function tone(ctx, out, { wave, freq, volume }, start, duration) {
  const end = start + duration;
  const osc = ctx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, start);
  osc.connect(envelope(ctx, out, volume, start, end));
  osc.start(start);
  osc.stop(end + 0.01);
}

function kick(ctx, out, start) {
  const end = start + 0.18;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, start);
  osc.frequency.exponentialRampToValueAtTime(40, end);
  osc.connect(envelope(ctx, out, MIX.kick, start, end));
  osc.start(start);
  osc.stop(end + 0.01);
}

function hiss(ctx, out, start, duration, cutoff, volume) {
  const source = ctx.createBufferSource();
  source.buffer = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(cutoff, start);
  source.connect(filter).connect(envelope(ctx, out, volume, start, start + duration));
  source.start(start);
  source.stop(start + duration + 0.01);
}

function playStep(ctx, out, events, start, stepS) {
  for (const event of events) {
    if (event.kind === 'tone') tone(ctx, out, event, start, event.len * stepS * 0.9);
    else if (event.kind === 'kick') kick(ctx, out, start);
    else if (event.kind === 'snare') hiss(ctx, out, start, 0.12, 1200, MIX.snare);
    else hiss(ctx, out, start, 0.04, 7000, MIX.hat);
  }
}

// ---- Pletina ----

export function createDeck({ getContext }) {
  let side = 'A';
  let track = 0;
  let playing = false;
  let suspended = false; // la pausa vino de suspend(): restore() la reanuda

  let ctx = null;
  let master = null; // ganancia de esta tirada: se corta entera al parar
  let timer = null;
  let step = 0;
  let nextTime = 0;
  const listeners = new Set();

  const notify = () => {
    for (const fn of [...listeners]) fn();
  };

  function cut() {
    clearInterval(timer);
    timer = null;
    if (master && ctx) {
      const old = master;
      try {
        old.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 3);
        setTimeout(() => old.disconnect(), FADE_S * 4000);
      } catch {}
    }
    master = null;
  }

  function tick() {
    if (!master) return;
    const score = SCORES[side][track];
    const stepS = 60 / TAPE[side][track].bpm / STEPS_PER_BEAT;
    const ahead = globalThis.document?.hidden ? AHEAD_HIDDEN_S : AHEAD_S;
    // Si los temporizadores se han retrasado mucho, se salta lo perdido en vez de amontonarlo.
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + START_DELAY_S;
    while (nextTime < ctx.currentTime + ahead) {
      try {
        playStep(ctx, master, score[step % score.length], nextTime, stepS);
      } catch {}
      nextTime += stepS;
      step++;
      if (step >= score.length * REPEATS) {
        // Fin del tema: el siguiente de la misma cara, con su propio tempo.
        track = (track + 1) % TAPE[side].length;
        step = 0;
        notify();
        tick();
        return;
      }
    }
  }

  function start() {
    cut();
    ctx = getContext();
    if (!ctx) return false;
    try {
      master = ctx.createGain();
      master.gain.setValueAtTime(VOLUME, ctx.currentTime);
      master.connect(ctx.destination);
    } catch {
      master = null;
      return false;
    }
    nextTime = ctx.currentTime + START_DELAY_S;
    tick();
    timer = setInterval(tick, TICK_MS);
    return true;
  }

  // Cambia de tema o de cara: vuelve al principio y, si sonaba, suena lo nuevo.
  function jump(nextSide, nextTrack) {
    side = nextSide;
    track = nextTrack;
    step = 0;
    if (playing) playing = start();
    notify();
  }

  return {
    play() {
      suspended = false;
      if (!playing) playing = start();
      notify();
    },
    pause() {
      suspended = false;
      playing = false;
      cut();
      notify();
    },
    flip() {
      jump(side === 'A' ? 'B' : 'A', 0);
    },
    skip(dir) {
      const count = TAPE[side].length;
      jump(side, (track + (dir < 0 ? -1 : 1) + count) % count);
    },
    suspend() {
      if (!playing) return;
      playing = false;
      suspended = true;
      cut();
      notify();
    },
    restore() {
      if (!suspended) return;
      suspended = false;
      playing = start();
      notify();
    },
    state: () => ({ side, track, playing, suspended }),
    current: () => TAPE[side][track],
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
