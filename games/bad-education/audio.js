globalThis.Sound = (() => {
  let context,
    music,
    effects,
    noise,
    musicOn,
    timer,
    beat = 0,
    tension = 0;
  function tone(
    hz,
    duration,
    volume,
    type = "sine",
    delay = 0,
    end = hz,
    bus = effects,
  ) {
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    const t = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, t);
    oscillator.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + Math.min(0.01, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(gain).connect(bus);
    oscillator.start(t);
    oscillator.stop(t + duration);
  }
  function bar() {
    const note = [110, 130.81, 164.81, 103.83, 110, 146.83, 123.47, 82.41][
      beat++ % 8
    ];
    tone(note, 3, 0.035, "sine", 0, note, music);
    tone(note * 3, 2, 0.014, "triangle", 0.38, note * 3, music);
    // Disonancia: un segundo de menor por encima de la nota, cada vez más fuerte.
    if (tension > 0)
      tone(
        note * 1.0595,
        3,
        0.03 * tension,
        "sine",
        0.05,
        note * 1.0595,
        music,
      );
    if (tension >= 0.5) {
      thump(0);
      thump(0.2);
    }
  }
  // Latido de graves: seno corto pasado por un filtro paso bajo.
  function thump(delay) {
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 140;
    filter.connect(music);
    tone(62, 0.22, 0.09 * tension, "sine", delay, 38, filter);
  }
  const period = () => 1750 / (1 + 0.8 * tension);
  // Compás autoprogramado: el periodo nuevo vale desde el siguiente compás.
  function tick() {
    bar();
    timer = setTimeout(tick, period());
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(tick, period());
  }
  // t en [0, 1]: 0 es la música base; 1, tempo x1,8 con latido.
  function setTension(t) {
    const next = Math.round(Math.min(1, Math.max(0, Number(t) || 0)) * 20) / 20;
    if (next === tension) return;
    tension = next;
    // Sin reprogramar: el siguiente compás ya usa el periodo nuevo.
  }
  function configure(enabled, sound) {
    if (!globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      music = context.createGain();
      music.connect(context.destination);
      effects = context.createGain();
      effects.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = 2 * Math.random() - 1;
    }
    if (context.state === "suspended") context.resume();
    effects.gain.value = sound ? 1 : 0;
    if (musicOn !== enabled) {
      musicOn = enabled;
      music.gain.cancelScheduledValues(context.currentTime);
      music.gain.setValueAtTime(enabled ? 1 : 0, context.currentTime);
    }
    if (enabled && !timer) {
      bar();
      schedule();
    }
    if (!enabled) {
      clearTimeout(timer);
      timer = null;
    }
  }
  function rustle(hz, duration, volume, delay = 0) {
    const src = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      env = context.createGain();
    const at = context.currentTime + delay;
    src.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    env.gain.setValueAtTime(volume, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter).connect(env).connect(effects);
    src.start(at, 0, duration);
  }
  function knock(hz, delay = 0) {
    rustle(hz * 5, 0.11, 0.32, delay);
    tone(hz, 0.24, 0.14, "triangle", delay, hz * 0.45);
  }
  function bell(delay = 0) {
    for (const ratio of [1, 2.01, 2.73, 4.2])
      tone(392 * ratio, 2.7, 0.075 / ratio, "sine", delay);
  }
  function key() {
    knock(780);
    knock(450, 0.14);
    tone(1630, 0.32, 0.034, "sine", 0.17);
  }
  function scrape() {
    rustle(620, 0.85, 0.26);
    tone(103, 0.52, 0.045, "triangle", 0, 247);
  }
  const cues = {
    start: bell,
    "A5.17": bell,
    "TO.01": bell,
    "F5.04": () => {
      knock(85);
      bell(0.19);
    },
    "Q.OK": key,
    "02.01": key,
    "D.08": key,
    "Q.NO": () => {
      rustle(4400, 0.15, 0.28);
      knock(970, 0.06);
    },
    question: () =>
      [0, 0.12, 0.19, 0.39].forEach((t) => rustle(3400, 0.17, 0.08, t)),
    "01.08": () => {
      scrape();
      knock(162, 0.6);
    },
    "02.08": () => knock(225),
    "A1.03": () => {
      rustle(820, 0.3, 0.3);
      tone(1280, 0.43, 0.04, "sine", 0.15);
    },
    "A2.02": () => {
      scrape();
      knock(110, 0.46);
    },
    "A5.04": scrape,
    "A3.05": () => {
      tone(1400, 0.65, 0.085);
      tone(2790, 0.4, 0.025);
    },
    "A4.06": () => {
      rustle(1020, 0.9, 0.42);
      for (let i = 0; i < 10; i++)
        tone(470 + i * 62, 0.1, 0.036, "sine", 0.14 + i * 0.047, 1200);
    },
    "F1.02": () => {
      knock(490);
      [0.25, 0.39, 0.49, 0.56, 0.61].forEach((t) =>
        rustle(1100, 0.065, 0.17, t),
      );
    },
    "F2.03": () => {
      rustle(3100, 0.4, 0.16);
      knock(145, 0.13);
      rustle(1720, 0.48, 0.12, 0.2);
    },
    "F3.02": () => {
      tone(60, 0.85, 0.049, "sawtooth");
      scrape();
    },
    "F3.09": () => {
      knock(116);
      tone(84, 0.86, 0.12, "sine", 0.1, 38);
    },
    "F4.04": () => {
      knock(320);
      rustle(6000, 0.13, 0.19, 0.08);
      tone(115, 0.18, 0.07, "triangle", 0, 23);
    },
    "V.02": () => {
      knock(820);
      knock(560, 0.55);
    },
    "V.09": () =>
      [0, 0.15, 0.52].forEach((t) => tone(1900, 0.18, 0.035, "sine", t, 3100)),
  };
  function playCue(id) {
    if (!context || !Object.hasOwn(cues, id)) return;
    if (musicOn) {
      const t = context.currentTime;
      music.gain.cancelScheduledValues(t);
      music.gain.setTargetAtTime(id === "F4.04" ? 0 : 0.26, t, 0.02);
      music.gain.setTargetAtTime(1, t + (id === "F4.04" ? 1.8 : 0.65), 0.23);
    }
    cues[id]();
  }
  return { configure, playCue, setTension };
})();
