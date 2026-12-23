// La consola de DJ Gengis: monta los mandos y los conecta al sonido.
import { djBust, record, speaker } from './art.js';
import { createBand } from './band.js';
import { createClock } from './clock.js';
import { createFader, createKnob } from './controls.js';
import { createDeck, JUMPS } from './deck.js';
import { createInstruments, INSTRUMENTS, padNames } from './instruments.js';
import { FAILED, FREE, LESSONS, NO_AUDIO } from './lines.js';
import { createMixer } from './mixer.js';
import { RHYTHMS, STEPS } from './rhythms.js';
import { tracks } from './tracks.js';
import { createWaves } from './waves.js';

const COLORS = ['#e9472f', '#4dc9b8'];
const DECK_NAMES = ['plato rojo', 'plato verde'];
const PAD_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F'];
const PLAY_KEYS = { KeyZ: 0, KeyM: 1 };
const PITCH_RANGE = 0.16;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const press = (button, on) => button.setAttribute('aria-pressed', String(on));
const signed = (value) => `${value > 0 ? '+' : ''}${(value * 100).toFixed(0)} %`;

// ===== Dibujo fijo =====
$('.gengis').innerHTML = djBust;
for (const box of $$('.speaker')) box.innerHTML = speaker;
const head = $('.dj-head');
const cones = $$('.cone');

const deckViews = $$('.deck').map((root, i) => {
  root.innerHTML = `
    <div class="platter" role="img" aria-label="Disco del ${DECK_NAMES[i]}. Arrástralo para hacer scratch">
      ${record(COLORS[i], i ? 'B' : 'A')}
    </div>
    <div class="pitch"></div>
    <div class="deck-panel">
      <div class="label">
        <button class="track-step" data-step="-1" type="button" aria-label="Tema anterior">◀</button>
        <p class="track"><strong></strong><span></span></p>
        <button class="track-step" data-step="1" type="button" aria-label="Tema siguiente">▶</button>
      </div>
      <div class="jumps" role="group" aria-label="Saltar por el tema">
        ${Array.from({ length: JUMPS }, (_, j) => `<button class="key" type="button" aria-label="Saltar a la parte ${j + 1}">${j + 1}</button>`).join('')}
      </div>
      <div class="tricks">
        <button class="key" data-do="loop" type="button" aria-pressed="false">Loop</button>
        <button class="key" data-do="echo" type="button" aria-pressed="false">Eco</button>
        <button class="key" data-do="sync" type="button" aria-pressed="true">Sync</button>
      </div>
      <div class="transport">
        <button class="key" data-do="cue" type="button" aria-label="Cue: parar y volver al principio">Cue</button>
        <button class="key key-play" data-do="play" type="button" aria-pressed="false">Play</button>
      </div>
    </div>`;
  return {
    root,
    platter: $('.platter', root),
    disc: $('.platter svg', root),
    title: $('.track strong', root),
    detail: $('.track span', root),
    button: (name) => $(`[data-do="${name}"]`, root),
  };
});

// ===== DJ Gengis enseña =====
const bubble = $('.bubble');
const learned = new Set();
let freeTimer = 0;
let freeLine = 0;

function say(line) {
  if (bubble.textContent !== line) bubble.textContent = line;
}
function teach() {
  const lesson = LESSONS.find(({ done }) => !learned.has(done));
  if (lesson) return say(lesson.line);
  if (freeTimer) return;
  const chat = () => say(FREE[freeLine++ % FREE.length]);
  chat();
  freeTimer = setInterval(chat, 14000);
}
function learn(what) {
  if (learned.has(what)) return;
  learned.add(what);
  teach();
}
say('Te dejo mi cabina. Enciéndela tú.');

// ===== Encendido =====
// Todo se monta y se carga al llegar, con el audio en pausa: el navegador pide un gesto para sonar.
async function build() {
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  await ctx.audioWorklet.addModule(new URL('./deck-worklet.js', import.meta.url));
  start(ctx);
  return ctx;
}
const ready = build();
ready.catch((error) => {
  console.warn('La consola no arranca:', error);
  $('#power').disabled = true;
  $('#power-note').textContent = NO_AUDIO;
});
$('#power').addEventListener('click', async () => {
  const ctx = await ready;
  ctx.resume();
  $('.power').remove();
  $('main').inert = false;
  deckViews[0].button('play').focus({ preventScroll: true, focusVisible: false });
  teach();
  document.addEventListener('visibilitychange', () => ctx.resume());
});

function start(ctx) {
  const clock = createClock(100);
  const mixer = createMixer(ctx);
  const decks = mixer.channels.map(({ input }) => createDeck({ ctx, clock, output: input }));
  const strips = [{ volume: 0.85 }, { volume: 0.85 }];
  let cross = 0.5;
  let harmony = { key: 9, tune: 1 }; // sin música, en La menor

  // ----- Afinación: los instrumentos siguen al plato que más se oye -----
  const presence = (i) => {
    if (!decks[i].playing) return 0;
    return (
      strips[i].volume * (i ? Math.sin((cross * Math.PI) / 2) : Math.cos((cross * Math.PI) / 2))
    );
  };
  function tuneUp() {
    const i = presence(1) > presence(0) ? 1 : 0;
    const deck = decks[i];
    if (!deck.playing || presence(i) === 0) return;
    const { key } = deck.track;
    const changed = key !== harmony.key;
    harmony = { key, tune: deck.speed() };
    if (changed) namePads();
  }

  const instrument = createInstruments(ctx, mixer.band);
  const band = createBand({
    clock,
    now: () => ctx.currentTime,
    latency: () => ctx.outputLatency || ctx.baseLatency || 0,
    play: (id, pad, time) => instrument(id, pad, time, { ...harmony, beat: 60 / clock.bpm }),
    onChange: () => paintBand(),
  });

  // ----- Tempo -----
  function setTempo(bpm) {
    clock.setBpm(bpm, ctx.currentTime);
    afterTempo();
  }
  function afterTempo() {
    $('#bpm').textContent = Math.round(clock.bpm);
    mixer.setTempo(clock.bpm);
    band.resync();
    decks.forEach((deck) => deck.tick());
    deckViews.forEach((_, i) => paintDeck(i));
    tuneUp();
  }
  $('#slower').addEventListener('click', () => setTempo(Math.round(clock.bpm) - 1));
  $('#faster').addEventListener('click', () => setTempo(Math.round(clock.bpm) + 1));

  // ----- Platos -----
  const pitches = [];

  function paintDeck(i) {
    const deck = decks[i];
    const view = deckViews[i];
    view.root.classList.toggle('playing', deck.playing);
    press(view.button('play'), deck.playing);
    press(view.button('loop'), deck.looping);
    press(view.button('sync'), deck.synced);
    if (!deck.track) return;
    view.title.textContent = deck.track.title;
    // Parado y con Sync enseña el tempo original: el definitivo depende de lo que suene al darle.
    const speed = deck.playing || !deck.synced ? deck.speed() : 1;
    view.detail.textContent = `${Math.round(deck.track.bpm * speed)} BPM`;
    pitches[i].set(Math.min(PITCH_RANGE, Math.max(-PITCH_RANGE, speed - 1)), false);
  }

  function togglePlay(i) {
    const deck = decks[i];
    if (!deck.track) return;
    if (deck.playing) deck.stop();
    else {
      const lead = !decks[1 - i].playing && !band.playing;
      deck.play({ lead });
      learn(decks[1 - i].playing ? 'both' : 'play');
      if (lead) afterTempo();
    }
    paintDeck(i);
    tuneUp();
  }

  const chosen = [0, 1];
  async function loadTrack(i, index) {
    const { root, title, detail } = deckViews[i];
    chosen[i] = (index + tracks.length) % tracks.length;
    const track = tracks[chosen[i]];
    if (decks[i].playing) decks[i].stop();
    paintDeck(i);
    root.classList.add('loading');
    title.textContent = track.title;
    detail.textContent = 'Cargando…';
    try {
      if (!(await decks[i].load(track))) return;
      root.classList.remove('loading');
      paintDeck(i);
    } catch (error) {
      console.warn(error);
      if (tracks[chosen[i]] !== track) return;
      detail.textContent = 'No carga';
      say(FAILED);
    }
  }

  deckViews.forEach((view, i) => {
    const deck = decks[i];
    const pitch = createFader({
      label: `Tempo del ${DECK_NAMES[i]}`,
      vertical: true,
      min: -PITCH_RANGE,
      max: PITCH_RANGE,
      value: 0,
      text: signed,
      onInput(value) {
        deck.setPitch(value);
        paintDeck(i);
        tuneUp();
      },
    });
    pitches[i] = pitch;
    $('.pitch', view.root).append(pitch.element);

    const actions = {
      play: () => togglePlay(i),
      cue: () => deck.cue(),
      loop: () => deck.setLoop(!deck.looping),
      sync: () => deck.setSync(!deck.synced),
      echo(button) {
        const on = button.getAttribute('aria-pressed') !== 'true';
        press(button, on);
        mixer.channels[i].setEcho(on);
      },
    };
    view.root.addEventListener('click', ({ target }) => {
      const button = target.closest('button');
      if (!button) return;
      if (button.dataset.step) return loadTrack(i, chosen[i] + Number(button.dataset.step));
      if (!deck.track) return;
      if (button.closest('.jumps')) deck.jump([...button.parentNode.children].indexOf(button));
      else if (button.dataset.do) actions[button.dataset.do](button);
      paintDeck(i);
    });
    bindScratch(view.platter, deck);
    loadTrack(i, i);
  });

  function bindScratch(platter, deck) {
    let pointer = null;
    let last = 0;
    let turned = 0;
    const angle = (event) => {
      const box = platter.getBoundingClientRect();
      return Math.atan2(
        event.clientY - box.top - box.height / 2,
        event.clientX - box.left - box.width / 2,
      );
    };
    platter.addEventListener('pointerdown', (event) => {
      if (pointer !== null || event.button > 0 || !deck.track) return;
      pointer = event.pointerId;
      platter.setPointerCapture(pointer);
      platter.classList.add('held');
      last = angle(event);
      turned = 0;
      deck.grab();
    });
    platter.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const now = angle(event);
      const step = Math.atan2(Math.sin(now - last), Math.cos(now - last)) / (2 * Math.PI);
      last = now;
      deck.move(step);
      turned += Math.abs(step);
      if (turned > 0.3) learn('scratch');
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      platter.addEventListener(type, (event) => {
        if (event.pointerId !== pointer) return;
        pointer = null;
        platter.classList.remove('held');
        deck.drop();
      });
    }
  }

  // ----- Mezclador -----
  const meters = mixer.channels.map((channel, i) => {
    const where = ` del ${DECK_NAMES[i]}`;
    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.dataset.strip = i;
    const knobs = document.createElement('div');
    knobs.className = 'knobs';
    for (const [band, label] of [
      ['high', 'Agudos'],
      ['mid', 'Medios'],
      ['low', 'Graves'],
    ]) {
      const onInput = (value) => channel.setEq(band, value);
      knobs.append(createKnob({ label, name: label + where, onInput }).element);
    }
    const filter = createKnob({
      label: 'Filtro',
      name: `Filtro${where}`,
      onInput: channel.setFilter,
    });
    filter.element.classList.add('knob-filter');
    knobs.append(filter.element);
    const volume = createFader({
      label: `Volumen${where}`,
      vertical: true,
      value: strips[i].volume,
      onInput(value) {
        strips[i].volume = value;
        channel.setVolume(value);
        tuneUp();
      },
    });
    channel.setVolume(strips[i].volume);
    const meter = document.createElement('div');
    meter.className = 'meter';
    strip.append(knobs, volume.element, meter);
    $('.mixer').append(strip);
    return meter;
  });
  const crossfader = createFader({
    label: 'Crossfader',
    value: cross,
    text: (value) => `${Math.round((1 - value) * 100)} % rojo, ${Math.round(value * 100)} % verde`,
    onInput(value) {
      cross = value;
      mixer.setCross(value);
      tuneUp();
      if (value < 0.15 || value > 0.85) learn('cross');
    },
  });
  mixer.setCross(cross);
  $('.cross').append(crossfader.element);

  // ----- Banda -----
  let selected = INSTRUMENTS[0];
  const padBox = $('.pads');
  const pads = PAD_KEYS.map((key, i) => {
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.className = 'pad';
    pad.innerHTML = '<span class="pad-name"></span><kbd aria-hidden="true"></kbd>';
    $('kbd', pad).textContent = key;
    pad.addEventListener('pointerdown', (event) => {
      if (event.button > 0) return;
      pad.setPointerCapture(event.pointerId);
      pressPad(i, `p${event.pointerId}`);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pad.addEventListener(type, (event) => releasePad(`p${event.pointerId}`));
    }
    // Con teclado o lector de pantalla no hay `pointerdown`: un toque corto.
    pad.addEventListener('click', (event) => {
      if (event.detail !== 0) return;
      pressPad(i, 'click');
      setTimeout(releasePad, 220, 'click');
    });
    padBox.append(pad);
    return pad;
  });
  const heldPads = new Map();

  function pressPad(i, source) {
    releasePad(source);
    heldPads.set(source, { pad: pads[i], release: band.press(selected.id, i) });
    pads[i].classList.add('hit');
    learn('pad');
  }
  function releasePad(source) {
    const held = heldPads.get(source);
    if (!held) return;
    heldPads.delete(source);
    held.release();
    if (![...heldPads.values()].some(({ pad }) => pad === held.pad))
      held.pad.classList.remove('hit');
  }
  function namePads() {
    const names = padNames(selected, harmony.key);
    pads.forEach((pad, i) => {
      $('.pad-name', pad).textContent = names[i];
    });
  }

  const rows = INSTRUMENTS.map((entry, i) => {
    const row = document.createElement('div');
    row.className = 'track-row';
    row.dataset.instrument = entry.id;
    row.innerHTML = `
      <button class="pick" type="button">${entry.name}</button>
      <div class="cells" aria-hidden="true">${'<i></i>'.repeat(STEPS)}</div>
      <button class="mini mute" type="button" aria-pressed="false" aria-label="Silenciar ${entry.name}">Mute</button>
      <button class="mini clear" type="button" aria-label="Borrar lo grabado en ${entry.name}">Borrar</button>`;
    $('.pick', row).addEventListener('click', () => pick(i));
    $('.mute', row).addEventListener('click', () => band.toggleMute(entry.id));
    $('.clear', row).addEventListener('click', () => band.clear(entry.id));
    $('.tracks').append(row);
    return { id: entry.id, row, cells: $$('i', row) };
  });

  function pick(i) {
    for (const source of [...heldPads.keys()]) releasePad(source);
    selected = INSTRUMENTS[i];
    padBox.dataset.instrument = selected.id;
    padBox.setAttribute('aria-label', `Pads: ${selected.name}`);
    rows.forEach(({ row }, j) => press($('.pick', row), i === j));
    namePads();
  }
  pick(0);

  const volume = createKnob({
    label: 'Volumen',
    name: 'Volumen de la banda',
    min: 0,
    value: 0.65,
    onInput: mixer.setBand,
  });
  mixer.setBand(0.65);
  $('.looper-bar').append(volume.element);

  const rhythmButtons = RHYTHMS.map((rhythm) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = rhythm.name;
    button.addEventListener('click', () => {
      band.setRhythm(rhythm, { free: decks.every(({ playing }) => !playing) });
      afterTempo();
      learn('rhythm');
    });
    $('.rhythms').append(button);
    return button;
  });

  $('#record').addEventListener('click', () => {
    band.setRecording(!band.recording);
    learn('record');
  });
  $('#band-play').addEventListener('click', () => (band.playing ? band.stop() : band.start()));

  function paintBand() {
    press($('#record'), band.recording);
    press($('#band-play'), band.playing);
    $('#band-play').textContent = band.playing ? 'Parar' : 'Tocar';
    rhythmButtons.forEach((button, i) =>
      press(button, band.playing && band.rhythm === RHYTHMS[i].id),
    );
    for (const { id, row, cells } of rows) {
      const { notes, muted } = band.tracks[id];
      const lit = new Set();
      for (const note of notes) {
        for (let k = 0; k < note.length; k++) lit.add((note.step + k) % STEPS);
      }
      cells.forEach((cell, step) => cell.classList.toggle('on', lit.has(step)));
      row.classList.toggle('muted', muted);
      press($('.mute', row), muted);
      $('.clear', row).disabled = notes.length === 0;
    }
  }
  paintBand();

  // ----- Teclado -----
  const typing = (event) => event.ctrlKey || event.metaKey || event.altKey;
  addEventListener('keydown', (event) => {
    if (typing(event) || event.repeat || $('main').inert) return;
    const pad = PAD_KEYS.indexOf(event.code.replace('Key', ''));
    const digit = Number(event.code.replace('Digit', ''));
    if (pad >= 0) pressPad(pad, event.code);
    else if (event.code in PLAY_KEYS) togglePlay(PLAY_KEYS[event.code]);
    else if (digit >= 1 && digit <= INSTRUMENTS.length) pick(digit - 1);
  });
  addEventListener('keyup', ({ code }) => releasePad(code));
  addEventListener('blur', () => {
    for (const source of [...heldPads.keys()]) releasePad(source);
  });

  // ----- Marcha -----
  setInterval(() => {
    band.schedule(document.hidden);
    decks.forEach((deck) => deck.tick());
  }, 25);

  const waves = createWaves($('#waves'), decks, {
    decks: COLORS,
    beat: '#4b3d86',
    bar: '#8d7fc4',
    head: '#f7c23c',
  });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const shown = [0, 0];
  let lit = -1;
  function frame() {
    requestAnimationFrame(frame);
    waves();
    decks.forEach((deck, i) => {
      if (deck.track) deckViews[i].disc.style.transform = `rotate(${(deck.turns() % 1) * 360}deg)`;
      shown[i] = Math.max(mixer.channels[i].level(), shown[i] * 0.88);
      meters[i].style.setProperty('--level', Math.round(shown[i] * 12) / 12);
    });

    const step = band.playing ? band.step() : -1;
    if (step !== lit) {
      for (const { cells } of rows) {
        cells[lit]?.classList.remove('now');
        cells[step]?.classList.add('now');
      }
      lit = step;
    }

    const sounding = band.playing || decks.some(({ playing }) => playing);
    if (calm.matches) return;
    const beat = ((clock.beatAt(ctx.currentTime) % 1) + 1) % 1;
    const bounce = sounding ? (1 - beat) ** 2 : 0;
    head.style.transform = `translateY(${bounce * 9}px)`;
    for (const cone of cones) cone.style.transform = `scale(${1 + bounce * 0.13})`;
  }
  frame();
}

// En pantallas pequeñas se ve una parte cada vez.
for (const button of $$('.views button')) {
  button.addEventListener('click', () => {
    document.body.dataset.view = button.dataset.view;
    for (const other of $$('.views button')) press(other, other === button);
  });
}
