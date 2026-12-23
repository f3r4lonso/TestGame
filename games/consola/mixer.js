// La mesa: ecualizador, filtro, volumen y crossfader de cada canal, más el eco y la salida.
const RAMP = 0.012;

export function createMixer(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.85;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 6;
  limiter.ratio.value = 14;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.16;
  master.connect(limiter).connect(ctx.destination);

  const glide = (param, value) => param.setTargetAtTime(value, ctx.currentTime, RAMP);

  function filter(type, frequency, options = {}) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    if (options.q) node.Q.value = options.q;
    return node;
  }

  // Eco compartido: tres cuartos de pulso, cada vuelta más oscura.
  const echo = ctx.createDelay(2);
  const feedback = ctx.createGain();
  feedback.gain.value = 0.55;
  const dark = filter('lowpass', 2600);
  const thin = filter('highpass', 260);
  echo.connect(dark).connect(thin).connect(feedback).connect(echo);
  thin.connect(master);

  function createChannel() {
    const input = ctx.createGain();
    const high = filter('highshelf', 3800);
    const mid = filter('peaking', 1000, { q: 0.7 });
    const low = filter('lowshelf', 220);
    const lowpass = filter('lowpass', 20000, { q: 1.2 });
    const highpass = filter('highpass', 10, { q: 1.2 });
    const volume = ctx.createGain();
    const cross = ctx.createGain();
    const send = ctx.createGain();
    send.gain.value = 0;
    const meter = ctx.createAnalyser();
    meter.fftSize = 512;
    const samples = new Float32Array(meter.fftSize);
    [input, high, mid, low, lowpass, highpass, volume, cross, master].reduce((a, b) =>
      a.connect(b),
    );
    volume.connect(meter);
    cross.connect(send).connect(echo);
    const eq = { high, mid, low };

    return {
      input,
      // De -1 (fuera) a 1 (más presente).
      setEq: (band, value) => glide(eq[band].gain, value < 0 ? value * 30 : value * 7),
      // A la izquierda quita agudos; a la derecha, graves; en el centro no hace nada.
      setFilter(value) {
        glide(lowpass.frequency, value < -0.03 ? 20000 * 0.008 ** -value : 20000);
        glide(highpass.frequency, value > 0.03 ? 20 * 250 ** value : 10);
      },
      setVolume: (value) => glide(volume.gain, value * value),
      setCross: (value) => glide(cross.gain, value),
      setEcho: (on) => glide(send.gain, on ? 0.6 : 0),
      level() {
        meter.getFloatTimeDomainData(samples);
        let peak = 0;
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
        return Math.min(1, peak * 1.3);
      },
    };
  }

  const channels = [createChannel(), createChannel()];
  const band = ctx.createGain();
  band.connect(master);

  return {
    channels,
    band,
    setBand: (value) => glide(band.gain, value * value * 1.25),
    // De 0 (solo el plato rojo) a 1 (solo el verde), sin bajón en el centro.
    setCross(value) {
      channels[0].setCross(Math.cos((value * Math.PI) / 2));
      channels[1].setCross(Math.sin((value * Math.PI) / 2));
    },
    setTempo(bpm) {
      echo.delayTime.setTargetAtTime(Math.min(1.9, 45 / bpm), ctx.currentTime, 0.1);
    },
  };
}
