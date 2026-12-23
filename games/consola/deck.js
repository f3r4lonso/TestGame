// Un plato: carga un tema, lo mueve y lo mantiene en el pulso común.
import { foldFor, phaseError } from './clock.js';

const SECONDS_PER_TURN = 1.8; // 33⅓ vueltas por minuto
const PEAK_SIZE = 256;
const LOOP_BEATS = 4;
export const JUMPS = 4;

function findPeaks(buffer) {
  const samples = buffer.getChannelData(0);
  const peaks = new Float32Array(Math.ceil(samples.length / PEAK_SIZE));
  for (let i = 0; i < samples.length; i++) {
    const value = Math.abs(samples[i]);
    const slot = Math.floor(i / PEAK_SIZE);
    if (value > peaks[slot]) peaks[slot] = value;
  }
  return peaks;
}

export function createDeck({ ctx, clock, output }) {
  const node = new AudioWorkletNode(ctx, 'deck', { numberOfInputs: 0, outputChannelCount: [2] });
  node.connect(output);
  const send = (message, transfer) => node.port.postMessage(message, transfer);
  const rate = ctx.sampleRate;

  let last = { pos: 0, v: 0, time: 0 };
  let sentSpeed = 1;
  let ticket = 0;
  node.port.onmessage = ({ data }) => {
    last = data;
  };

  const deck = {
    track: null,
    peaks: null,
    duration: 0,
    playing: false,
    synced: true,
    looping: false,
    holding: false,
    pitch: 0, // el regulador de tempo, solo sin Sync
    fold: 1,

    // Segundo del tema que suena en el instante `time`.
    position: (time = ctx.currentTime) => (last.pos + last.v * (time - last.time) * rate) / rate,
    velocity: () => last.v,
    turns: () => deck.position() / SECONDS_PER_TURN,
    beatSeconds: () => 60 / (deck.track.bpm * deck.fold),
    beat: (time) => (deck.position(time) - deck.track.first) / deck.beatSeconds(),
    speed: () => (deck.synced ? clock.bpm / (deck.track.bpm * deck.fold) : 1 + deck.pitch),

    async load(track) {
      const mine = ++ticket;
      const response = await fetch(track.url);
      if (!response.ok) throw new Error(`No se pudo cargar ${track.title}`);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (mine !== ticket) return false; // ya se pidió otro
      const data = Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
        buffer.getChannelData(channel).slice(),
      );
      deck.track = track;
      deck.duration = buffer.duration;
      deck.peaks = findPeaks(buffer);
      deck.fold = foldFor(track.bpm, clock.bpm);
      deck.playing = false;
      deck.looping = false;
      last = { pos: track.first * rate, v: 0, time: ctx.currentTime };
      send(
        { type: 'load', data, start: track.first * rate },
        data.map((channel) => channel.buffer),
      );
      return true;
    },

    // `lead`: es lo primero que suena, así que el pulso lo marca este tema.
    play({ lead }) {
      const now = ctx.currentTime;
      if (lead && deck.synced) {
        deck.fold = 1;
        clock.setBpm(deck.track.bpm, now);
        clock.align(deck.beat(now), now);
      } else {
        deck.snap(now, 4);
      }
      deck.playing = true;
      deck.tick();
      send({ type: 'motor', on: true });
    },
    // Salta lo justo para caer en el pulso (o en el compás, con `period` 4).
    snap(now, period) {
      if (!deck.synced) return;
      deck.fold = foldFor(deck.track.bpm, clock.bpm);
      const error = phaseError(clock.beatAt(now), deck.beat(now), period);
      let to = deck.position(now) + error * deck.beatSeconds();
      while (to < 0) to += period * deck.beatSeconds();
      send({ type: 'jump', to: to * rate });
      last = { ...last, pos: to * rate, time: now };
    },
    stop() {
      deck.playing = false;
      send({ type: 'motor', on: false });
    },
    cue() {
      deck.stop();
      deck.setLoop(false);
      send({ type: 'jump', to: deck.track.first * rate });
    },
    setSync(on) {
      // Al soltarse conserva la velocidad que llevaba.
      if (!on) deck.pitch = deck.speed() - 1;
      deck.synced = on;
      if (on && deck.playing) deck.snap(ctx.currentTime, 1);
      deck.tick();
    },
    setPitch(value) {
      deck.synced = false;
      deck.pitch = value;
      deck.tick();
    },
    setLoop(on) {
      deck.looping = on;
      const from = deck.track.first + Math.floor(deck.beat(ctx.currentTime)) * deck.beatSeconds();
      const length = on ? LOOP_BEATS * deck.beatSeconds() * rate : 0;
      send({ type: 'loop', from: Math.max(0, from) * rate, length });
    },
    // Cuatro puntos repartidos por el tema, en principio de compás y sin perder el pulso.
    jump(index) {
      deck.setLoop(false);
      const beat = deck.beatSeconds();
      const bars = Math.floor((deck.duration - deck.track.first) / (beat * 4));
      const bar = Math.round((bars * index) / JUMPS);
      const inside = deck.playing ? ((deck.beat(ctx.currentTime) % 4) + 4) % 4 : 0;
      send({ type: 'jump', to: (deck.track.first + (bar * 4 + inside) * beat) * rate });
    },
    grab() {
      deck.holding = true;
      send({ type: 'grab' });
    },
    move: (turns) => send({ type: 'move', by: turns * SECONDS_PER_TURN * rate }),
    drop() {
      deck.holding = false;
      send({ type: 'drop' });
    },

    // Se llama a menudo: corrige poco a poco lo que se haya ido el pulso, como un DJ con el dedo.
    tick() {
      if (!deck.track) return;
      let speed = deck.speed();
      if (deck.synced && deck.playing && !deck.holding && Math.abs(last.v - speed) < 0.3) {
        const now = ctx.currentTime;
        const error = phaseError(clock.beatAt(now), deck.beat(now));
        speed *= 1 + Math.min(0.08, Math.max(-0.08, error * 0.6));
      }
      if (Math.abs(speed - sentSpeed) < 1e-5) return;
      sentSpeed = speed;
      send({ type: 'speed', value: speed });
    },
    peakAt: (second) => deck.peaks?.[Math.floor((second * rate) / PEAK_SIZE)] ?? 0,
  };
  return deck;
}
