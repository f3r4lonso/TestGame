/* Worker de la IA de Damas: usa rapid-draughts (alpha-beta) fuera del hilo principal. */
importScripts('../vendor/rapid-draughts/rapid-draughts.iife.js');

const { EnglishDraughts, EnglishDraughtsComputerFactory } = RapidDraughts;

self.onmessage = async (e) => {
  const { id, data, maxDepth, quiescence, randomChance } = e.data;
  try {
    const game = EnglishDraughts.setup(data);
    let move;
    if (randomChance && Math.random() < randomChance) {
      move = await EnglishDraughtsComputerFactory.random()(game);
    } else {
      move = await EnglishDraughtsComputerFactory.alphaBeta({ maxDepth, quiescence })(game);
    }
    self.postMessage({ id, move });
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
