/* Worker de la IA de Go: ejecuta el motor MCTS fuera del hilo principal. */
importScripts('engine.js');

self.onmessage = (e) => {
  const m = e.data;
  try {
    if (m.type === 'move') {
      const r = GoEngine.search(m.state, m.level);
      self.postMessage({ id: m.id, move: r.move, winrate: r.winrate, playouts: r.playouts });
    } else if (m.type === 'dead') {
      self.postMessage({ id: m.id, dead: GoEngine.estimateDead(m.state, m.sims) });
    }
  } catch (err) {
    self.postMessage({ id: m.id, error: String((err && err.message) || err) });
  }
};
