// Los cuatro instrumentos, sintetizados: no se descarga ningún sonido.
export const MINOR = [0, 2, 3, 5, 7, 8, 10, 12];
const NOTES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];

export const INSTRUMENTS = [
  {
    id: 'drums',
    name: 'Batería',
    pads: ['Bombo', 'Caja', 'Palmas', 'Charles', 'Plato', 'Conga', 'Güira', 'Platillo'],
  },
  { id: 'bass', name: 'Bajo', held: true },
  { id: 'keys', name: 'Teclas', held: true },
  {
    id: 'fx',
    name: 'Efectos',
    pads: ['Bocina', 'Sirena', 'Láser', 'Subida', 'Bajada', 'Redoble', 'Silbato', 'Público'],
  },
];

// Semitonos del acorde de cada grado, con las notas de la escala menor.
export function chordAt(degree) {
  const scale = MINOR.slice(0, 7);
  return [0, 2, 4].map((skip) => {
    const index = degree + skip;
    return scale[index % 7] + 12 * Math.floor(index / 7);
  });
}

export function padNames(instrument, key) {
  if (instrument.pads) return instrument.pads;
  return MINOR.map((step, degree) => {
    const note = NOTES[(key + step) % 12];
    if (instrument.id === 'bass') return degree === 7 ? `${note} agudo` : note;
    const [root, third, fifth] = chordAt(degree);
    if (fifth - root === 6) return `${note} dim`;
    if (degree === 7) return `${note} agudo`;
    return third - root === 3 ? `${note} menor` : `${note} mayor`;
  });
}

export function createInstruments(ctx, output) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // Volumen que sube en un instante y cae hasta cero en `length` segundos.
  function envelope(time, peak, length, to = output) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    gain.connect(to);
    return gain;
  }

  function tone(time, { type = 'sine', from, to = from, glide = 0.1, peak, length }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + glide);
    osc.connect(envelope(time, peak, length));
    osc.start(time);
    osc.stop(time + length);
  }

  function hiss(time, { type = 'highpass', from, to = from, q = 0.7, peak, length }) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(to, time + length);
    source.connect(filter).connect(envelope(time, peak, length));
    source.start(time, Math.random());
    source.stop(time + length);
  }

  const drums = [
    (t) => {
      tone(t, { from: 165, to: 47, glide: 0.09, peak: 1, length: 0.42 });
      hiss(t, { type: 'lowpass', from: 3000, peak: 0.25, length: 0.012 });
    },
    (t) => {
      tone(t, { type: 'triangle', from: 230, to: 165, glide: 0.06, peak: 0.5, length: 0.13 });
      hiss(t, { from: 1700, peak: 0.55, length: 0.2 });
    },
    (t) => {
      for (const delay of [0, 0.011, 0.023]) {
        hiss(t + delay, { type: 'bandpass', from: 1500, q: 1.3, peak: 0.8, length: 0.03 });
      }
      hiss(t + 0.03, { type: 'bandpass', from: 1400, q: 1, peak: 0.8, length: 0.19 });
    },
    (t) => hiss(t, { from: 8500, peak: 0.3, length: 0.055 }),
    (t) => hiss(t, { from: 7600, peak: 0.28, length: 0.3 }),
    (t) => {
      tone(t, { from: 290, to: 205, glide: 0.05, peak: 0.7, length: 0.24 });
      tone(t, { type: 'triangle', from: 580, to: 400, glide: 0.03, peak: 0.2, length: 0.06 });
    },
    (t) => {
      hiss(t, { type: 'bandpass', from: 4200, to: 6800, q: 2.5, peak: 0.65, length: 0.1 });
    },
    (t) => {
      hiss(t, { from: 5200, to: 7600, peak: 0.42, length: 1.5 });
      hiss(t, { type: 'bandpass', from: 3300, q: 4, peak: 0.25, length: 0.7 });
    },
  ];

  // Una nota que se mantiene hasta `stop`. `voices`: osciladores [tipo, frecuencia, volumen].
  function hold(time, voices, { peak, bright, dark, decay, q, release }) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(bright, time);
    filter.frequency.setTargetAtTime(dark, time + 0.005, decay);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.setTargetAtTime(peak * 0.65, time + 0.02, 0.2);
    filter.connect(gain).connect(output);
    const oscillators = voices.map(([type, frequency, level]) => {
      const osc = ctx.createOscillator();
      const amount = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      amount.gain.value = level;
      osc.connect(amount).connect(filter);
      osc.start(time);
      return osc;
    });
    let stopped = false;
    return (end) => {
      if (stopped) return;
      stopped = true;
      const at = Math.max(end, time + 0.04);
      gain.gain.setTargetAtTime(0, at, release);
      for (const osc of oscillators) osc.stop(at + release * 8);
    };
  }

  const pitch = (midi, tune) => 440 * 2 ** ((midi - 69) / 12) * tune;

  function bass(time, degree, { key, tune }) {
    const low = 28 + ((key - 4 + 12) % 12); // entre el Mi grave de un bajo y el Mi♭ de arriba
    const frequency = pitch(low + MINOR[degree], tune);
    return hold(
      time,
      [
        ['sawtooth', frequency, 0.5],
        ['square', frequency, 0.22],
        ['sine', frequency, 0.6],
      ],
      { peak: 0.3, bright: 1500, dark: 380, decay: 0.09, q: 3, release: 0.035 },
    );
  }

  function keys(time, degree, { key, tune }) {
    const low = 52 + ((key - 4 + 12) % 12);
    const notes = chordAt(degree).map((step) => low + step);
    // Los grados altos bajan una nota para que el acorde no se vaya a las nubes.
    if (degree > 3) notes[2] -= 12;
    if (degree > 4) notes[1] -= 12;
    const voices = notes.flatMap((midi) => [
      ['sawtooth', pitch(midi, tune) * 1.004, 0.3],
      ['sawtooth', pitch(midi, tune) * 0.996, 0.3],
      ['triangle', pitch(midi + 12, tune), 0.22],
    ]);
    return hold(time, voices, {
      peak: 0.42,
      bright: 3600,
      dark: 1300,
      decay: 0.16,
      q: 0.8,
      release: 0.07,
    });
  }

  function wobble(time, { from, to, speed, peak, length, type = 'square' }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    for (let t = 0; t <= length; t += 1 / 60) {
      const swing = (1 - Math.cos(t * speed * 2 * Math.PI)) / 2;
      osc.frequency.linearRampToValueAtTime(from + (to - from) * swing, time + t);
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.setTargetAtTime(0, time + length * 0.8, length * 0.05);
    osc.connect(filter).connect(gain).connect(output);
    osc.start(time);
    osc.stop(time + length);
  }

  const fx = [
    (t) => {
      // Bocina de fiesta: tres toques cortos y uno largo.
      for (const [delay, length] of [
        [0, 0.1],
        [0.14, 0.1],
        [0.28, 0.1],
        [0.42, 0.6],
      ]) {
        for (const from of [466, 587, 698]) {
          tone(t + delay, {
            type: 'sawtooth',
            from,
            to: from * 0.97,
            glide: length,
            peak: 0.16,
            length,
          });
        }
      }
    },
    (t) => wobble(t, { from: 520, to: 1150, speed: 1.4, peak: 0.13, length: 2.1 }),
    (t) => {
      for (const delay of [0, 0.13, 0.26]) {
        tone(t + delay, {
          type: 'square',
          from: 2400,
          to: 160,
          glide: 0.12,
          peak: 0.16,
          length: 0.14,
        });
      }
    },
    (t, beat) => {
      const length = beat * 4;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2;
      filter.frequency.setValueAtTime(300, t);
      filter.frequency.exponentialRampToValueAtTime(9000, t + length);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.exponentialRampToValueAtTime(0.6, t + length);
      gain.gain.linearRampToValueAtTime(0, t + length + 0.02);
      source.connect(filter).connect(gain).connect(output);
      source.start(t);
      source.stop(t + length + 0.03);
    },
    (t) => {
      tone(t, { from: 210, to: 28, glide: 1.1, peak: 0.8, length: 1.5 });
      hiss(t, { type: 'lowpass', from: 5000, to: 120, peak: 0.5, length: 1.3 });
    },
    (t, beat) => {
      for (let i = 0; i < 16; i++) {
        const time = t + (i * beat) / 8;
        const peak = 0.12 + (i / 16) * 0.4;
        tone(time, { type: 'triangle', from: 220, to: 170, glide: 0.04, peak, length: 0.07 });
        hiss(time, { from: 1800, peak, length: 0.09 });
      }
    },
    (t) => {
      wobble(t, { from: 2250, to: 2600, speed: 26, peak: 0.12, length: 0.16, type: 'sine' });
      wobble(t + 0.22, { from: 2250, to: 2600, speed: 26, peak: 0.12, length: 0.5, type: 'sine' });
    },
    (t) => {
      for (let i = 0; i < 70; i++) {
        const delay = Math.random() * 1.6;
        const from = 900 + Math.random() * 1500;
        hiss(t + delay, { type: 'bandpass', from, q: 1.6, peak: 0.2, length: 0.05 });
      }
      hiss(t, { type: 'bandpass', from: 700, to: 1300, q: 1.2, peak: 0.28, length: 1.9 });
    },
  ];

  // Devuelve cómo soltar la nota; los golpes sueltos acaban solos.
  return function play(id, pad, time, { key, tune, beat }) {
    const at = Math.max(time, ctx.currentTime);
    if (id === 'bass') return bass(at, pad, { key, tune });
    if (id === 'keys') return keys(at, pad, { key, tune });
    (id === 'drums' ? drums : fx)[pad](at, beat);
    return null;
  };
}
