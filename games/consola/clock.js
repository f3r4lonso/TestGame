// El pulso común de la consola: los platos sincronizados y la banda se guían por él.
export const MIN_BPM = 60;
export const MAX_BPM = 180;

export function createClock(bpm = 100) {
  let t0 = 0;
  let b0 = 0;
  const beatAt = (time) => b0 + ((time - t0) * bpm) / 60;
  return {
    get bpm() {
      return bpm;
    },
    beatAt,
    timeOf: (beat) => t0 + ((beat - b0) * 60) / bpm,
    setBpm(next, time) {
      b0 = beatAt(time);
      t0 = time;
      bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, next));
    },
    align(beat, time) {
      b0 = beat;
      t0 = time;
    },
  };
}

// Un tema de 111 BPM casa con uno de 75 contando tres pulsos por cada dos: así ninguno se acelera
// hasta sonar a dibujos animados. Los múltiplos raros solo se usan si ahorran bastante estirón.
const FOLDS = [
  [1, 0],
  [0.5, 0.05],
  [2, 0.05],
  [2 / 3, 0.15],
  [1.5, 0.15],
];

export function foldFor(trackBpm, masterBpm) {
  const cost = ([fold, penalty]) => Math.abs(Math.log(masterBpm / (trackBpm * fold))) + penalty;
  return FOLDS.reduce((best, entry) => (cost(entry) < cost(best) ? entry : best))[0];
}

// Lo que le falta al plato para caer en el pulso, entre -period/2 y period/2.
export function phaseError(clockBeat, deckBeat, period = 1) {
  const gap = (clockBeat - deckBeat) / period;
  return (gap - Math.round(gap)) * period;
}
