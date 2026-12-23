// Mandos de plástico: ruedas y reguladores. Con ratón, dedo o teclado; doble clic los deja en su sitio.
const TURN_PIXELS = 130; // arrastre de punta a punta de una rueda

function bindSlider(element, { label, min, max, value, home, step, text, onInput, paint }) {
  let current = value;
  element.tabIndex = 0;
  element.setAttribute('role', 'slider');
  element.setAttribute('aria-label', label);
  element.setAttribute('aria-valuemin', min);
  element.setAttribute('aria-valuemax', max);

  function set(next, notify = true) {
    current = Math.min(max, Math.max(min, next));
    if (Math.abs(current - home) < step / 4) current = home;
    element.setAttribute('aria-valuenow', String(Math.round(current * 1000) / 1000));
    element.setAttribute('aria-valuetext', text(current));
    paint((current - min) / (max - min));
    if (notify) onInput(current);
  }

  element.addEventListener('keydown', (event) => {
    const moves = {
      ArrowUp: step,
      ArrowRight: step,
      ArrowDown: -step,
      ArrowLeft: -step,
      PageUp: step * 4,
      PageDown: -step * 4,
    };
    if (event.key in moves) set(current + moves[event.key]);
    else if (event.key === 'Home') set(min);
    else if (event.key === 'End') set(max);
    else if (event.key === 'Delete' || event.key === 'Backspace') set(home);
    else return;
    event.preventDefault();
  });
  element.addEventListener('dblclick', () => set(home));
  set(value, false);
  return { get: () => current, set };
}

function bindDrag(element, { start, move }) {
  let pointer = null;
  element.addEventListener('pointerdown', (event) => {
    if (pointer !== null || event.button > 0) return;
    pointer = event.pointerId;
    element.setPointerCapture(pointer);
    element.classList.add('held');
    start(event);
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    element.addEventListener(type, (event) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      element.classList.remove('held');
    });
  }
}

const percent = (value) => `${Math.round(value * 100)} %`;

// Rueda de -1 a 1 con el centro marcado, o de 0 a 1 con `min: 0`.
export function createKnob({ label, name = label, min = -1, value = 0, onInput }) {
  const element = document.createElement('div');
  element.className = 'knob';
  const cap = document.createElement('span');
  cap.className = 'knob-cap';
  const caption = document.createElement('span');
  caption.className = 'knob-name';
  caption.textContent = label;
  element.append(cap, caption);
  const slider = bindSlider(element, {
    label: name,
    min,
    max: 1,
    value,
    home: value,
    step: 0.1,
    text: percent,
    onInput,
    paint(ratio) {
      element.style.setProperty('--turn', `${-135 + ratio * 270}deg`);
    },
  });
  let y = 0;
  let x = 0;
  bindDrag(element, {
    start(event) {
      ({ clientX: x, clientY: y } = event);
    },
    move(event) {
      const pixels = y - event.clientY + (event.clientX - x);
      ({ clientX: x, clientY: y } = event);
      slider.set(slider.get() + (pixels / TURN_PIXELS) * (1 - min));
    },
  });
  return { element, ...slider };
}

// Regulador recto. El mango salta a donde se toca.
export function createFader({
  label,
  vertical,
  min = 0,
  max = 1,
  value,
  home = value,
  text,
  onInput,
}) {
  const element = document.createElement('div');
  element.className = `fader ${vertical ? 'fader-vertical' : 'fader-horizontal'}`;
  const cap = document.createElement('span');
  cap.className = 'fader-cap';
  element.append(cap);
  const slider = bindSlider(element, {
    label,
    min,
    max,
    value,
    home,
    step: (max - min) / 20,
    text: text ?? percent,
    onInput,
    paint(ratio) {
      element.style.setProperty('--at', ratio);
    },
  });
  if (vertical) element.setAttribute('aria-orientation', 'vertical');
  function follow(event) {
    const box = element.getBoundingClientRect();
    const capSize = vertical ? cap.offsetHeight : cap.offsetWidth;
    const ratio = vertical
      ? 1 - (event.clientY - box.top - capSize / 2) / (box.height - capSize)
      : (event.clientX - box.left - capSize / 2) / (box.width - capSize);
    slider.set(min + Math.min(1, Math.max(0, ratio)) * (max - min));
  }
  bindDrag(element, { start: follow, move: follow });
  return { element, ...slider };
}
