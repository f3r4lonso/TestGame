// El plato, muestra a muestra. Sin nada del navegador: lo usan el AudioWorklet y los tests.
const FADE = 256; // muestras de fundido al saltar, para que no chasquee
const STIFFNESS = 90; // cuánto se agarra el disco a la mano (rad/s)

export class DeckCore {
  constructor(sampleRate) {
    this.sampleRate = sampleRate;
    this.data = null;
    this.pos = 0; // en muestras del tema
    this.v = 0; // velocidad real; 1 es la del tema
    this.speed = 1; // la que pide el motor
    this.motor = false;
    this.hand = false;
    this.target = 0;
    this.start = 0; // primer pulso: ahí vuelve al acabar
    this.loop = null;
    this.gain = 0;
    this.ghost = 0;
    this.fade = 0;
    this.launchK = this.smoothing(0.02);
    this.brakeK = this.smoothing(0.14);
    this.gainK = this.smoothing(0.002);
  }

  smoothing(seconds) {
    return 1 - Math.exp(-1 / (seconds * this.sampleRate));
  }

  handle(message) {
    switch (message.type) {
      case 'load':
        this.data = message.data;
        this.start = message.start;
        this.pos = message.start;
        this.v = 0;
        this.motor = false;
        this.loop = null;
        this.fade = 0;
        break;
      case 'motor':
        this.motor = message.on;
        break;
      case 'speed':
        this.speed = message.value;
        break;
      case 'grab':
        this.hand = true;
        this.target = this.pos;
        break;
      case 'move':
        this.target += message.by;
        break;
      case 'drop':
        this.hand = false;
        break;
      case 'jump':
        this.jump(message.to);
        break;
      case 'loop':
        this.loop = message.length
          ? { from: message.from, to: message.from + message.length }
          : null;
        break;
    }
  }

  jump(to) {
    this.ghost = this.pos;
    this.fade = FADE;
    this.pos = Math.min(this.data ? this.data[0].length - 1 : 0, Math.max(0, to));
  }

  // Interpolación de Hermite: suena limpia a cualquier velocidad y hacia atrás.
  read(channel, at) {
    const i = Math.floor(at);
    const f = at - i;
    const a = channel[i - 1] || 0;
    const b = channel[i] || 0;
    const c = channel[i + 1] || 0;
    const d = channel[i + 2] || 0;
    const c1 = (c - a) / 2;
    const c2 = a - 2.5 * b + 2 * c - d / 2;
    const c3 = (d - a) / 2 + 1.5 * (b - c);
    return ((c3 * f + c2) * f + c1) * f + b;
  }

  process(output) {
    if (!this.data) return;
    const last = this.data[0].length - 1;
    const w = STIFFNESS / this.sampleRate;
    for (let s = 0; s < output[0].length; s++) {
      if (this.hand) {
        // Muelle con amortiguación crítica: sigue la mano sin rebotar.
        this.v += w * w * (this.target - this.pos) - 2 * w * this.v;
      } else {
        const want = this.motor ? this.speed : 0;
        this.v += (want - this.v) * (this.motor ? this.launchK : this.brakeK);
      }
      this.pos = Math.max(0, this.pos + this.v);
      if (!this.hand) {
        if (this.loop && this.v > 0 && this.pos >= this.loop.to) {
          this.jump(this.pos - (this.loop.to - this.loop.from));
        } else if (this.pos >= last) {
          this.jump(this.start);
        }
      }
      if (this.pos > last) this.pos = last;

      this.gain += (Math.min(1, Math.abs(this.v) / 0.06) - this.gain) * this.gainK; // quieto no suena
      const old = this.fade / FADE;
      for (let c = 0; c < output.length; c++) {
        const channel = this.data[c % this.data.length];
        let value = this.read(channel, this.pos);
        if (old > 0) value = value * (1 - old) + this.read(channel, this.ghost) * old;
        output[c][s] = value * this.gain;
      }
      if (this.fade > 0) {
        this.fade--;
        this.ghost += this.v;
      }
    }
  }
}
