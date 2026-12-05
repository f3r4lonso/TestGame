// Repetición de una expedición fuera del hilo principal.
//
// Medición (esta máquina, Node 24): una partida inactiva de 54000 ticks tarda 2-5 ms, pero con
// un tablero cargado (unas 85 losetas y la mano siempre llena) los ticks cuestan ~0,03-0,16 ms:
// 2300 ticks ya tardaron 60-360 ms, y 54000 ticks podrían ir de varios segundos a decenas.
// Muy por encima de 100 ms, así que la repetición va a un Worker reutilizable (cola acotada).
import { Worker } from 'node:worker_threads';
import { simulate } from '../games/senda/sim/replay.js';

// -> { error } | { status, tick, lap, score: { kept, score } } (clonable entre hilos)
export function summarize(input) {
  const result = simulate(input);
  if (result.error) return { error: result.error };
  const { state, score } = result;
  return { status: state.status, tick: state.tick, lap: state.lap, score };
}

// Un único Worker, creado al primer uso. Si cae, rechaza lo pendiente y se recrea al siguiente.
export function createWorkerReplay() {
  let worker = null;
  let seq = 0;
  let closed = false;
  const pending = new Map();

  function fail(error) {
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
    worker = null;
  }

  function ensure() {
    if (worker) return worker;
    const current = new Worker(new URL('./senda-worker.mjs', import.meta.url));
    current.unref(); // un Worker ocioso no mantiene vivo el proceso
    current.on('message', ({ id, result }) => {
      const job = pending.get(id);
      pending.delete(id);
      if (job) job.resolve(result);
    });
    current.on('error', (error) => {
      if (worker === current) fail(error);
    });
    current.on('exit', () => {
      if (worker === current) fail(new Error('El Worker de Senda terminó.'));
    });
    worker = current;
    return current;
  }

  return {
    run(input) {
      return new Promise((resolve, reject) => {
        if (closed) return reject(new Error('El Worker de Senda se cerró.'));
        const id = ++seq;
        pending.set(id, { resolve, reject });
        try {
          ensure().postMessage({ id, input });
        } catch (error) {
          pending.delete(id);
          reject(error);
        }
      });
    },
    async close() {
      closed = true;
      const current = worker;
      worker = null;
      // Lo pendiente se rechaza antes de terminar: ninguna petición queda colgada.
      const error = new Error('El Worker de Senda se cerró.');
      for (const { reject } of pending.values()) reject(error);
      pending.clear();
      if (current) await current.terminate();
    },
  };
}
