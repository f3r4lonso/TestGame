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
  var RESULT_DELAY_MS = 900; // pausa antes de abrir el panel de resultado

  var DIRECTIONS = ['up', 'down', 'left', 'right'];
  // user: pausa pedida con el boton PAUSA de la consola
  var pauseReasons = { hidden: false, ranking: false, user: false };
  var resultToken = 0;
  var overlay = null;
  var gameboy = null; // consola tactil (../gameboy.js)

  function $(id) {
    return document.getElementById(id);
  }

  function applyPause() {
    gGameEngine.paused = pauseReasons.hidden || pauseReasons.ranking || pauseReasons.user;
    var stage = document.querySelector('.bg-stage');
    if (stage) stage.classList.toggle('is-paused', pauseReasons.user);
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
    var score = computeScore(seconds);
    overlay.innerHTML = '';
    var title = document.createElement('h2');
    title.textContent = '¡Ganaste!';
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
    overlay.append(title, info, again, close);
    if (window.Scores) {
      Scores.showResult(SCORE_KEY, score, formatTime(seconds));
    }
    overlay.classList.add('show');
    again.focus();
  }

  // ---------- Enlaces con el motor original ----------
  window.BakerWomanUI = {
    onMenuShown: function () {
      releaseAllControls();
      setUserPause(false);
      hideOverlay();
    },
    onRestart: function () {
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
      if (status !== 'win' || !single) return;
      var token = ++resultToken;
      setTimeout(function () {
        if (token === resultToken) showResult(seconds);
      }, RESULT_DELAY_MS);
    },
  };

  window.addEventListener('load', function () {
    overlay = $('overlay');
    setupConsole();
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
      applyPause();
    });
    // Evita el menu contextual (pulsacion larga) sobre el juego (la consola ya lo evita).
    document.querySelectorAll('#canvas').forEach(function (el) {
      el.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    });

    if (window.Scores) Scores.mountButton(SCORE_KEY, 'Baker Woman');
    gGameEngine.load();
  });
})();
