/* global AudioWorkletProcessor, registerProcessor, sampleRate, currentTime */
import { DeckCore } from './deck-core.js';

const REPORT_EVERY = 4; // bloques de 128 muestras entre avisos de posición

registerProcessor(
  'deck',
  class extends AudioWorkletProcessor {
    constructor() {
      super();
      this.core = new DeckCore(sampleRate);
      this.blocks = 0;
      this.port.onmessage = ({ data }) => this.core.handle(data);
    }

    process(_, [output]) {
      this.core.process(output);
      if (++this.blocks % REPORT_EVERY === 0) {
        const time = currentTime + output[0].length / sampleRate;
        this.port.postMessage({ pos: this.core.pos, v: this.core.v, time });
      }
      return true;
    }
  },
);
