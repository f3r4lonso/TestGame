/* global gGameEngine, gInputEngine, Scores */
// Capa de interfaz propia del portal (Baker Woman) alrededor del motor de HTML5 Bombergirl:
// consola tactil compartida (../gameboy.js), botones de sonido/menu, pausa, puntuacion y arranque.
(function () {
  'use strict';

  // --- Balance de la puntuacion (solo se puntua ganar en modo 1 jugador) ---
  var SCORE_KEY = 'baker-woman';
  var SCORE_BASE = 1000; // puntos por ganar
  var SCORE_PER_SECOND = 4; // lo que se pierde por cada segundo de partida
  var SCORE_MIN = 100; // minimo por ganar, sea cual sea la duracion
  var BAKERY_URL = 'https://furter-aarau.ch/';
  var RESULT_DELAY_MS = 900; // pausa antes de abrir el panel de resultado

  var DIRECTIONS = ['up', 'down', 'left', 'right'];
  // user: pausa pedida con el boton PAUSA de la consola
  // rotate: movil en vertical (solo se juega en horizontal)
  var pauseReasons = { hidden: false, ranking: false, user: false, rotate: false };
  var PORTRAIT_TOUCH = '(hover: none) and (pointer: coarse) and (orientation: portrait)';
  var resultToken = 0;
  var overlay = null;
  var gameboy = null; // consola tactil (../gameboy.js)
  var stickPointer = null;
  var stickDirection = null;

  function $(id) {
    return document.getElementById(id);
  }

  function applyPause() {
    gGameEngine.paused =
      pauseReasons.hidden || pauseReasons.ranking || pauseReasons.user || pauseReasons.rotate;
    var stage = document.querySelector('.bg-stage');
    if (stage) stage.classList.toggle('is-paused', pauseReasons.user);
    document.body.classList.toggle('bw-paused', pauseReasons.user);
    $('bw-pause').textContent = pauseReasons.user ? 'Seguir' : 'Ⅱ';
    $('bw-pause').setAttribute('aria-label', pauseReasons.user ? 'Seguir' : 'Pausar');
    if (gameboy) gameboy.setLabel('sys', pauseReasons.user ? 'SEGUIR' : 'PAUSA');
    syncSoundtrack();
  }

  function setUserPause(on) {
    if (pauseReasons.user === on) return;
    pauseReasons.user = on;
    if (on) releaseAllControls();
    applyPause();
  }

  // La musica sigue a la pausa del juego, pero sin romper el silencio del jugador.
  function syncSoundtrack() {
    var track = gGameEngine.soundtrack;
    if (track) track.paused = !!(gGameEngine.paused || gGameEngine.mute);
  }

  function releaseAllControls() {
    resetStick();
    DIRECTIONS.forEach(function (d) {
      gInputEngine.actions[d] = false;
    });
    gInputEngine.actions.bomb = false;
    if (gameboy) gameboy.releaseAll();
  }

  function pulse(action) {
    gInputEngine.setAction(action, true);
    gInputEngine.setAction(action, false);
  }

  // ---------- Consola tactil (jugador 1) ----------
  function inMenu() {
    return !gGameEngine.menu || gGameEngine.menu.visible;
  }

  // A: en el menu empieza una partida de 1 jugador; jugando, deja un pastelito explosivo.
  function pressA() {
    if (inMenu()) {
      // Antes de cargar los graficos el motor aun no esta listo para empezar.
      if (!gInputEngine.isSetup) return;
      hideOverlay();
      gGameEngine.menu.setMode('single');
      return;
    }
    if (gGameEngine.paused) return;
    // Pulsar y soltar: el motor planta el pastelito (accion 'bomb') al soltar la accion.
    pulse('bomb');
  }

  function setupConsole() {
    if (!window.GameBoy) return;
    var dpad = {};
    DIRECTIONS.forEach(function (d) {
      dpad[d] = {
        press: function () {
          gInputEngine.setAction(d, true);
        },
        release: function () {
          gInputEngine.setAction(d, false);
        },
      };
    });
    gameboy = window.GameBoy.mount({
      aria: 'Consola del jugador 1',
      dpad: dpad,
      a: { label: 'PASTEL', aria: 'Dejar pastelito explosivo', action: pressA },
      b: {
        label: 'MENÚ',
        aria: 'Volver al menú',
        action: function () {
          if (!inMenu()) pulse('escape');
        },
      },
      sys: {
        label: 'PAUSA',
        aria: 'Pausar o seguir',
        action: function () {
          if (!inMenu()) setUserPause(!pauseReasons.user);
        },
      },
    });
  }

  function resetStick() {
    if (stickPointer === null) return;
    stickPointer = null;
    if (stickDirection) gInputEngine.setAction(stickDirection, false);
    stickDirection = null;
    $('bw-stick').firstElementChild.style.transform = '';
  }

  function setupLandscapeControls() {
    var stick = $('bw-stick');
    var cake = $('bw-cake');

    function moveStick(e) {
      if (e.pointerId !== stickPointer) return;
      var rect = stick.getBoundingClientRect();
      var x = e.clientX - rect.left - rect.width / 2;
      var y = e.clientY - rect.top - rect.height / 2;
      var distance = Math.hypot(x, y);
      var scale = Math.min(1, (rect.width * 0.28) / (distance || 1));
      stick.firstElementChild.style.transform = `translate(${x * scale}px, ${y * scale}px)`;

      // Zona neutra en el centro; el motor admite una direccion por turno.
      var direction = null;
      if (distance > rect.width * 0.1) {
        if (Math.abs(x) > Math.abs(y)) direction = x < 0 ? 'left' : 'right';
        else direction = y < 0 ? 'up' : 'down';
      }
      if (direction === stickDirection) return;
      if (stickDirection) gInputEngine.setAction(stickDirection, false);
      stickDirection = direction;
      if (direction) gInputEngine.setAction(direction, true);
    }

    stick.addEventListener('pointerdown', function (e) {
      if (stickPointer !== null || gGameEngine.paused || e.button !== 0) return;
      stickPointer = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      moveStick(e);
    });
    stick.addEventListener('pointermove', moveStick);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (event) {
      stick.addEventListener(event, function (e) {
        if (e.pointerId === stickPointer) resetStick();
      });
    });
    cake.addEventListener('pointerdown', function (e) {
      if (e.button === 0) pressA();
    });
    cake.addEventListener('click', function (e) {
      if (e.detail === 0) pressA(); // teclado y tecnologias de asistencia
    });
    $('bw-pause').addEventListener('click', function () {
      setUserPause(!pauseReasons.user);
    });
    // En vertical la partida se congela; al volver a horizontal queda en pausa hasta «Seguir».
    var portrait = window.matchMedia(PORTRAIT_TOUCH);
    function onOrientation() {
      releaseAllControls();
      pauseReasons.rotate = portrait.matches;
      if (portrait.matches && !inMenu()) pauseReasons.user = true;
      applyPause();
    }
    portrait.addEventListener('change', onOrientation);
    onOrientation();
  }

  function setupToolbar() {
    $('btn-mute').addEventListener('click', function () {
      gGameEngine.toggleSound();
    });
    $('btn-restart').addEventListener('click', function () {
      pulse('restart');
    });
    $('btn-menu').addEventListener('click', function () {
      pulse('escape');
    });
  }

  // ---------- Resultado y puntuacion ----------
  function formatTime(seconds) {
    var s = Math.round(seconds);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function computeScore(seconds) {
    return Math.max(SCORE_MIN, Math.round(SCORE_BASE - seconds * SCORE_PER_SECOND));
  }

  function hideOverlay() {
    resultToken++;
    if (overlay) overlay.classList.remove('show');
  }

  function showResult(seconds) {
    document.body.classList.remove('bw-result-pending');
    var score = computeScore(seconds);
    overlay.innerHTML = '';
    var title = document.createElement('h2');
    title.textContent = '¡Ganaste!';
    var photo = document.createElement('img');
    photo.className = 'bw-photo';
    photo.src = 'img/victory-photo.jpg';
    photo.alt = 'Nadine, la panadera, con los pulgares arriba';
    var info = document.createElement('p');
    info.textContent = 'Tiempo: ' + formatTime(seconds);
    var again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Jugar de nuevo';
    again.addEventListener('click', function () {
      hideOverlay();
      gGameEngine.menu.setMode('single');
    });
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'secondary';
    close.textContent = 'Cerrar';
    close.addEventListener('click', hideOverlay);
    // Los botones van como hijos directos: Scores.showResult inserta su panel antes del primero.
    overlay.append(photo, title, info, again, close);
    if (window.Scores) {
      Scores.showResult(SCORE_KEY, score, formatTime(seconds));
    }
    overlay.classList.add('show');
    overlay.scrollTop = 0;
    again.focus({ preventScroll: true });
  }

  function showLoss() {
    document.body.classList.remove('bw-result-pending');
    overlay.innerHTML = '';
    var photo = document.createElement('img');
    photo.className = 'bw-photo bw-defeat';
    photo.src = 'img/defeat.png';
    photo.alt = 'Nadine, la panadera, mareada y cubierta de harina';
    var title = document.createElement('h2');
    title.lang = 'de';
    title.textContent = 'Kauf ihr lieber Brot';
    var info = document.createElement('p');
    info.lang = 'de';
    info.textContent = 'Besuche ihre Bäckerei:';
    var shop = document.createElement('a');
    shop.className = 'bw-shop';
    shop.href = BAKERY_URL;
    shop.target = '_blank';
    shop.rel = 'noopener noreferrer';
    shop.textContent = 'furter-aarau.ch';
    var again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Jugar de nuevo';
    again.addEventListener('click', function () {
      hideOverlay();
      gGameEngine.menu.setMode('single');
    });
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'secondary';
    close.textContent = 'Cerrar';
    close.addEventListener('click', hideOverlay);
    overlay.append(photo, title, info, shop, again, close);
    overlay.classList.add('show');
    overlay.scrollTop = 0;
    again.focus({ preventScroll: true });
  }

  // ---------- Enlaces con el motor original ----------
  window.BakerWomanUI = {
    onMenuShown: function () {
      document.body.classList.remove('bw-playing');
      document.body.classList.add('bw-menu');
      releaseAllControls();
      setUserPause(false);
      hideOverlay();
    },
    onRestart: function () {
      document.body.classList.remove('bw-menu', 'bw-result-pending');
      resetStick();
      document.body.classList.toggle('bw-playing', !inMenu());
      setUserPause(false);
      hideOverlay();
    },
    onMuteChanged: function (muted) {
      syncSoundtrack();
      var btn = $('btn-mute');
      if (btn) {
        btn.textContent = muted ? 'Sonido: no' : 'Sonido: sí';
        btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      }
    },
    onGameOver: function (status, single, seconds) {
      if (!single) return;
      document.body.classList.add('bw-result-pending');
      var token = ++resultToken;
      setTimeout(function () {
        if (token !== resultToken) return;
        if (status === 'win') showResult(seconds);
        else showLoss();
      }, RESULT_DELAY_MS);
    },
  };

  window.addEventListener('load', function () {
    overlay = $('overlay');
    setupConsole();
    $('bw-start').addEventListener('click', pressA);
    setupLandscapeControls();
    setupToolbar();
    window.BakerWomanUI.onMuteChanged(false);

    document.addEventListener('visibilitychange', function () {
      pauseReasons.hidden = document.hidden;
      if (document.hidden) releaseAllControls();
      applyPause();
    });
    window.addEventListener('blur', releaseAllControls);
    // Escape cierra el panel de resultado (como su boton «Cerrar»), salvo que el ranking
    // este abierto encima: entonces solo se cierra el ranking (lo hace ../scores.js).
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !overlay || !overlay.classList.contains('show')) return;
      if (document.querySelector('.sc-modal.show')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      hideOverlay();
    });
    // Un boton pulsado con el raton o el dedo no se queda con el foco: si no, Espacio,
    // flechas y WASD irian al boton (ver InputEngine.shouldIgnore) y no al juego.
    document.addEventListener('click', function (e) {
      if (e.detail === 0) return; // teclado: el foco se queda donde esta
      var btn = e.target.closest && e.target.closest('button');
      if (btn && !btn.closest('#overlay, .sc-modal')) btn.blur();
    });
    window.addEventListener('scores:modal', function (e) {
      pauseReasons.ranking = !!(e.detail && e.detail.open);
      if (pauseReasons.ranking) resetStick();
      applyPause();
    });
    // Evita el menu contextual (pulsacion larga) sobre el juego (la consola ya lo evita).
    document.querySelectorAll('#canvas, .bw-controls').forEach(function (el) {
      el.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    });

    if (window.Scores) Scores.mountButton(SCORE_KEY, 'Baker Woman');
    gGameEngine.load();
  });
})();
