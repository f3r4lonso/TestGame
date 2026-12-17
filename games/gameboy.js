// Consola estilo Game Boy compartida: cruceta, botones A/B y botón de sistema (pausa).
// Script clásico, sin dependencias. Necesita games/gameboy.css. Uso:
//
//   const pad = GameBoy.mount({
//     dpad: { up, down, left, right },  // cada una: acción (ver abajo)
//     a: { label: 'BOMBA', aria: 'Poner bomba', action },
//     b: { label: 'MENÚ', aria: 'Volver al menú', action },
//     sys: { label: 'PAUSA', aria: 'Pausa', action },
//     repeat: { delay: 220, interval: 70 },  // opcional: repetición al mantener pulsado
//   });
//
// Una acción puede ser:
//   - una función: se llama al pulsar (y en cada repetición si `repeat` está activo);
//   - { press, release }: funciones al pulsar y al soltar (para "mantener pulsado");
//   - un nombre de tecla ('ArrowUp', ' ', 'Enter', 'p'...): se lanzan KeyboardEvent sintéticos,
//     keydown al pulsar y keyup al soltar, en `document` (también llegan a `window`).
// Cada botón admite además `repeat: true|false` para activar o no la repetición.
//
// La cruceta se puede deslizar sin levantar el dedo. Admite multitoque (cruceta y A a la vez),
// y suelta todo al cancelar el puntero, al perder el foco o al ocultar la pestaña.
(function () {
  'use strict';

  var DEFAULT_REPEAT_DELAY_MS = 220;
  var DEFAULT_REPEAT_INTERVAL_MS = 70;
  // Fracción del lado de la cruceta, alrededor del centro, que no marca dirección.
  var DPAD_DEADZONE = 0.17;
  var VIBRATE_MS = 8;
  var VISIBLE_QUERY = '(hover: none), (max-width: 700px), (max-height: 520px)';
  var LANDSCAPE_QUERY = '(max-height: 520px) and (min-width: 560px)';

  var DIRS = ['up', 'left', 'right', 'down'];
  var DIR_TEXT = { up: '▲', left: '◀', right: '▶', down: '▼' };
  var DIR_ARIA = { up: 'Arriba', left: 'Izquierda', right: 'Derecha', down: 'Abajo' };

  // Datos de las teclas habituales para los eventos sintéticos (algunos juegos leen keyCode).
  var KEYS = {
    ArrowUp: ['ArrowUp', 38],
    ArrowDown: ['ArrowDown', 40],
    ArrowLeft: ['ArrowLeft', 37],
    ArrowRight: ['ArrowRight', 39],
    ' ': ['Space', 32],
    Enter: ['Enter', 13],
    Escape: ['Escape', 27],
    Shift: ['ShiftLeft', 16],
    Alt: ['AltLeft', 18],
  };

  function keyEvent(type, key) {
    var info = KEYS[key];
    var code = info ? info[0] : key.length === 1 ? 'Key' + key.toUpperCase() : key;
    var keyCode = info ? info[1] : key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0;
    var ev = new KeyboardEvent(type, { key: key, code: code, bubbles: true, cancelable: true });
    try {
      Object.defineProperty(ev, 'keyCode', { get: function () { return keyCode; } });
      Object.defineProperty(ev, 'which', { get: function () { return keyCode; } });
    } catch (err) {}
    document.dispatchEvent(ev);
  }

  // Normaliza una acción a { press, release, key }.
  function normalize(action) {
    if (!action) return { press: null, release: null };
    if (typeof action === 'function') return { press: action, release: null };
    if (typeof action === 'string') {
      return {
        press: function () { keyEvent('keydown', action); },
        release: function () { keyEvent('keyup', action); },
        isKey: true,
      };
    }
    return { press: action.press || null, release: action.release || null };
  }

  function vibrate() {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(VIBRATE_MS);
      } catch (err) {}
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function mount(options) {
    options = options || {};
    var repeatOpts = options.repeat || {};
    var delay = repeatOpts.delay || DEFAULT_REPEAT_DELAY_MS;
    var interval = repeatOpts.interval || DEFAULT_REPEAT_INTERVAL_MS;
    var abort = new AbortController();
    var signal = abort.signal;
    var root = el('div', 'gb-console');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', options.aria || 'Consola de controles táctiles');

    // Estado de cada control pulsado: id -> { act, button, timer }
    var held = {};

    function start(id, act, button, repeat) {
      if (held[id]) return;
      var entry = { act: act, button: button, delay: null, repeat: null };
      held[id] = entry;
      if (button) button.classList.add('down');
      vibrate();
      if (act.press) act.press();
      if (repeat && act.press && !act.isKey) {
        entry.delay = setTimeout(function () {
          entry.repeat = setInterval(function () {
            if (held[id] === entry) act.press();
          }, interval);
        }, delay);
      }
    }

    function stop(id) {
      var entry = held[id];
      if (!entry) return;
      delete held[id];
      clearTimeout(entry.delay);
      clearInterval(entry.repeat);
      if (entry.button) entry.button.classList.remove('down');
      if (entry.act.release) entry.act.release();
    }

    // Dedo que maneja cada control (cruceta o botón): id del control -> pointerId.
    var pointers = {};

    function releaseAll() {
      pointers = {};
      dpadDir = null;
      Object.keys(held).forEach(stop);
    }

    // ---------- Cruceta ----------
    var dpadOpts = options.dpad || {};
    var dpad = el('div', 'gb-dpad');
    var dirButtons = {};
    var dirActs = {};
    DIRS.forEach(function (dir) {
      var btn = el('button', 'gb-' + dir, DIR_TEXT[dir]);
      btn.type = 'button';
      btn.setAttribute('aria-label', (dpadOpts.aria && dpadOpts.aria[dir]) || DIR_ARIA[dir]);
      dirButtons[dir] = btn;
      dirActs[dir] = normalize(dpadOpts[dir]);
      dpad.append(btn);
    });
    dpad.insertBefore(el('div', 'gb-mid'), dirButtons.right);
    var dpadRepeat = !!dpadOpts.repeat;

    // Un solo dedo maneja la cruceta; puede deslizarse de una dirección a otra.
    var dpadDir = null;
    function dirFromPoint(x, y) {
      var r = dpad.getBoundingClientRect();
      var dx = x - (r.left + r.width / 2);
      var dy = y - (r.top + r.height / 2);
      var dead = r.width * DPAD_DEADZONE;
      if (Math.abs(dx) < dead && Math.abs(dy) < dead) return dpadDir;
      if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
      return dy > 0 ? 'down' : 'up';
    }
    function setDir(dir) {
      if (dir === dpadDir) return;
      if (dpadDir) stop('dir');
      dpadDir = dir;
      if (dir) start('dir', dirActs[dir], dirButtons[dir], dpadRepeat);
    }
    function endDpad(e) {
      if (e.pointerId !== pointers.dpad) return;
      delete pointers.dpad;
      setDir(null);
    }
    dpad.addEventListener(
      'pointerdown',
      function (e) {
        e.preventDefault();
        if (pointers.dpad !== undefined) return;
        pointers.dpad = e.pointerId;
        try {
          dpad.setPointerCapture(e.pointerId);
        } catch (err) {}
        var target = e.target.closest ? e.target.closest('button') : null;
        var dir = null;
        DIRS.forEach(function (d) {
          if (dirButtons[d] === target) dir = d;
        });
        setDir(dir || dirFromPoint(e.clientX, e.clientY));
      },
      { signal: signal },
    );
    dpad.addEventListener(
      'pointermove',
      function (e) {
        if (e.pointerId !== pointers.dpad) return;
        e.preventDefault();
        setDir(dirFromPoint(e.clientX, e.clientY));
      },
      { signal: signal },
    );
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
      dpad.addEventListener(type, endDpad, { signal: signal });
    });
    root.append(dpad);

    // ---------- Botones sueltos (A, B, sistema) ----------
    var buttons = {};
    function makeButton(id, opts, className, defaultText) {
      var act = normalize(opts.action);
      var btn = el('button', className, opts.text || defaultText);
      btn.type = 'button';
      btn.setAttribute('aria-label', opts.aria || opts.label || defaultText);
      btn.addEventListener(
        'pointerdown',
        function (e) {
          e.preventDefault();
          if (pointers[id] !== undefined) return;
          pointers[id] = e.pointerId;
          try {
            btn.setPointerCapture(e.pointerId);
          } catch (err) {}
          start(id, act, btn, !!opts.repeat);
        },
        { signal: signal },
      );
      function end(e) {
        if (e.pointerId !== pointers[id]) return;
        delete pointers[id];
        stop(id);
      }
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
        btn.addEventListener(type, end, { signal: signal });
      });
      buttons[id] = btn;
      return btn;
    }

    // Teclado o lector de pantalla: un "click" sin puntero equivale a pulsar y soltar.
    function wireClicks(map) {
      Object.keys(map).forEach(function (id) {
        map[id].btn.addEventListener(
          'click',
          function (e) {
            if (e.detail !== 0) return;
            start(id, map[id].act, map[id].btn, false);
            stop(id);
          },
          { signal: signal },
        );
      });
    }
    var clickMap = {};
    DIRS.forEach(function (dir) {
      clickMap['key-' + dir] = { btn: dirButtons[dir], act: dirActs[dir] };
    });

    if (options.sys) {
      var sys = el('div', 'gb-sys');
      sys.append(makeButton('sys', options.sys, '', options.sys.label || 'PAUSA'));
      root.append(sys);
      clickMap.sys2 = { btn: buttons.sys, act: normalize(options.sys.action) };
    }

    var ab = el('div', 'gb-ab');
    var labels = {};
    ['b', 'a'].forEach(function (id) {
      var opts = options[id];
      if (!opts) return;
      ab.append(makeButton(id, Object.assign({}, opts, { text: id.toUpperCase() }), 'gb-' + id));
      clickMap[id + '2'] = { btn: buttons[id], act: normalize(opts.action) };
    });
    ['b', 'a'].forEach(function (id) {
      var opts = options[id];
      if (!opts || !opts.label) return;
      labels[id] = el('span', 'gb-lbl gb-lbl-' + id, opts.label);
      labels[id].setAttribute('aria-hidden', 'true');
      ab.append(labels[id]);
    });
    if (ab.childNodes.length) root.append(ab);
    wireClicks(clickMap);

    // ---------- Seguridad: nunca dejar una tecla "pegada" ----------
    root.addEventListener(
      'contextmenu',
      function (e) {
        e.preventDefault();
      },
      { signal: signal },
    );
    window.addEventListener('blur', releaseAll, { signal: signal });
    document.addEventListener(
      'visibilitychange',
      function () {
        if (document.hidden) releaseAll();
      },
      { signal: signal },
    );
    var visibleMq = window.matchMedia ? window.matchMedia(VISIBLE_QUERY) : null;
    if (visibleMq && visibleMq.addEventListener) {
      visibleMq.addEventListener(
        'change',
        function () {
          if (!visibleMq.matches) releaseAll();
        },
        { signal: signal },
      );
    }

    (options.parent || document.body).append(root);

    return {
      element: root,
      releaseAll: releaseAll,
      // Cambia el texto bajo A o B, o el del botón de sistema.
      setLabel: function (id, text, aria) {
        if (id === 'sys' && buttons.sys) buttons.sys.textContent = text;
        else if (labels[id]) labels[id].textContent = text;
        if (aria && buttons[id]) buttons[id].setAttribute('aria-label', aria);
      },
      isVisible: isVisible,
      destroy: function () {
        releaseAll();
        abort.abort();
        root.remove();
      },
    };
  }

  function isVisible() {
    return !!(window.matchMedia && window.matchMedia(VISIBLE_QUERY).matches);
  }

  function isLandscape() {
    return isVisible() && window.matchMedia(LANDSCAPE_QUERY).matches;
  }

  window.GameBoy = { mount: mount, isVisible: isVisible, isLandscape: isLandscape };
})();
