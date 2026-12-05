// Hilo de trabajo: repite expediciones sin bloquear el servidor HTTP.
import { parentPort } from 'node:worker_threads';
import { summarize } from './senda-replay.mjs';

parentPort.on('message', ({ id, input }) => {
  parentPort.postMessage({ id, result: summarize(input) });
});
