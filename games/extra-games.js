(() => {
  const game = document.body.dataset.game;
  const games = {
    minesweeper: [
      'Buscaminas',
      'Abre las casillas seguras. Marca las sospechosas con clic derecho o con el botón Marcar.',
      mine,
    ],
    2048: [
      '2048',
      'Desliza, usa las flechas o pulsa los botones para combinar fichas iguales.',
      puzzle,
    ],
    snake: [
      'La Serpiente',
      'Recoge la fruta. Usa las flechas, desliza o toca la cruceta. Los bordes se conectan.',
      snake,
    ],
    tictactoe: [
      'Tres en raya',
      'Alinea tres símbolos. Juega con otra persona o contra la CPU.',
      tic,
    ],
    connect4: [
      'Conecta 4',
      'Toca cualquier hueco de una columna para soltar una ficha. Alinea cuatro.',
      connect,
    ],
    battleship: [
      'Batalla naval',
      'Dos jugadores en el mismo dispositivo. Localiza y hunde la flota rival.',
      naval,
    ],
    solitaire: [
      'Solitario',
      'Alterna colores en las columnas. Completa los cuatro palos del As al Rey.',
      solitaire,
    ],
  };
  const [title, help, start] = games[game];
  document.querySelector('main').innerHTML = `
    <header class="game-head"><h1>${title}</h1><p>${help}</p></header>
    <div class="game-hud"><p id="status" role="status"></p><span id="score"></span></div>
    <div id="board" class="board"></div>
    <div class="dock">
      <div id="controls" class="controls"></div>
      <footer><button id="restart">Nueva partida</button></footer>
    </div>`;
  const $ = (id) => document.getElementById(id);
  const main = document.querySelector('main'),
    board = $('board'),
    controls = $('controls'),
    score = $('score');
  // Tamaño mínimo del tablero (px) al encajarlo en pantallas bajas: por debajo, mejor hacer scroll.
  const MIN_BOARD_PX = 240;
  // Limita el tablero al alto disponible (lo que dejan cabecera, HUD y controles) para que
  // tablero y botones quepan sin scroll en móvil. El CSS lo usa como --fit.
  function fit() {
    if (game === 'solitaire') return;
    const body = getComputedStyle(document.body);
    const pads = parseFloat(body.paddingTop) + parseFloat(body.paddingBottom);
    const split = getComputedStyle(main).getPropertyValue('--split').trim() === '1';
    const others = split
      ? 0
      : main.getBoundingClientRect().height - board.getBoundingClientRect().height;
    const room = Math.floor(innerHeight - pads - others);
    document.body.style.setProperty('--fit', `${Math.max(MIN_BOARD_PX, room)}px`);
  }
  addEventListener('resize', fit);
  if (window.ResizeObserver) {
    const watch = new ResizeObserver(fit);
    main.querySelectorAll('.game-head, .game-hud, .dock').forEach((el) => watch.observe(el));
  }
  const say = (text) => {
    $('status').textContent = text;
  };
  let round,
    ticCpu = false;
  function reset() {
    round?.abort();
    round = new AbortController();
    board.replaceChildren();
    controls.replaceChildren();
    board.removeAttribute('style');
    score.textContent = '';
    start(round.signal);
    fit();
  }
  $('restart').onclick = reset;

  // Consola estilo Game Boy (games/gameboy.js) para La Serpiente en pantallas táctiles o
  // pequeñas. Cada partida de snake() rellena consoleActions con sus funciones.
  const consoleActions = {};
  if (game === 'snake' && window.GameBoy) {
    const call =
      (name, ...args) =>
      () =>
        consoleActions[name]?.(...args);
    window.GameBoy.mount({
      aria: 'Consola de La Serpiente',
      dpad: {
        up: call('move', 0),
        right: call('move', 1),
        down: call('move', 2),
        left: call('move', 3),
      },
      a: { label: 'JUGAR', aria: 'Jugar o detener', action: call('play') },
      b: { label: 'NUEVA', aria: 'Reiniciar la serpiente', action: () => reset() },
      sys: { label: 'PAUSA', aria: 'Parar o seguir', action: call('hold') },
    });
  }

  function make(parent, text, action, className = '', label = '') {
    const el = document.createElement(action ? 'button' : 'div');
    if (action) {
      el.type = 'button';
      el.onclick = action;
    }
    el.textContent = text;
    el.className = className;
    if (label) el.setAttribute('aria-label', label);
    parent.append(el);
    return el;
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const grid = (n) => board.style.setProperty('--cols', n);
  const cell = (text, action, classes, label) =>
    make(board, text, action, `cell ${classes || ''}`, label);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function record(key, value = 0) {
    try {
      const id = `sma_extra_best_${key}`;
      const best = Math.max(Number(localStorage.getItem(id)) || 0, value);
      if (value) localStorage.setItem(id, best);
      return best;
    } catch {
      return value;
    }
  }
  const directions = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
  function steer(target, signal, move) {
    document.addEventListener(
      'keydown',
      (e) => {
        const dir = directions.indexOf(e.key);
        if (dir < 0 || e.altKey || e.ctrlKey || e.metaKey || e.target.matches?.('select, input'))
          return;
        e.preventDefault();
        move(dir);
      },
      { signal },
    );
    let touch;
    target.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch' && e.isPrimary) touch = [e.pointerId, e.clientX, e.clientY];
      },
      { signal },
    );
    target.addEventListener(
      'pointerup',
      (e) => {
        if (!touch || touch[0] !== e.pointerId) return;
        const x = e.clientX - touch[1],
          y = e.clientY - touch[2];
        touch = null;
        if (Math.max(Math.abs(x), Math.abs(y)) < 22) return;
        move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0);
      },
      { signal },
    );
    target.addEventListener(
      'pointercancel',
      () => {
        touch = null;
      },
      { signal },
    );
    // Cruceta: el orden del DOM (arriba, izquierda, derecha, abajo) sigue la lectura de la cruz.
    const pad = make(controls, '', null, 'pad');
    [0, 3, 1, 2].forEach((i) => {
      make(
        pad,
        ['↑', '→', '↓', '←'][i],
        () => move(i),
        `arrow arrow-${['up', 'right', 'down', 'left'][i]}`,
        ['Arriba', 'Derecha', 'Abajo', 'Izquierda'][i],
      );
    });
  }

  function mine() {
    const size = 10,
      count = 15,
      total = size * size;
    const indexes = range(total),
      mines = new Set(),
      flags = new Set(),
      opened = new Set();
    let state = 'ready',
      marking = false,
      exploded = -1;
    grid(size);
    const near = indexes.map((i) =>
      indexes.filter(
        (j) =>
          i !== j &&
          Math.abs((i % size) - (j % size)) <= 1 &&
          Math.abs(Math.floor(i / size) - Math.floor(j / size)) <= 1,
      ),
    );
    const number = (i) => near[i].filter((j) => mines.has(j)).length;
    const mark = make(controls, 'Marcar', () => {
      marking = !marking;
      mark.setAttribute('aria-pressed', marking);
      say(
        marking ? 'Modo marcar: toca una casilla para poner o quitar su bandera.' : 'Modo abrir.',
      );
    });
    mark.setAttribute('aria-pressed', 'false');
    const buttons = indexes.map((i) => {
      const b = cell('', () => (marking ? flag(i) : reveal(i)));
      b.oncontextmenu = (e) => {
        e.preventDefault();
        flag(i);
      };
      return b;
    });
    const active = () => state === 'ready' || state === 'playing';
    function flag(i) {
      if (!active() || opened.has(i)) return;
      if (!flags.delete(i)) {
        if (flags.size === count) {
          say('No quedan banderas. Quita una para reutilizarla.');
          return;
        }
        flags.add(i);
      }
      draw();
    }
    function reveal(i) {
      if (!active() || flags.has(i) || opened.has(i)) return;
      if (state === 'ready') {
        const safe = new Set([i, ...near[i]]);
        shuffle(indexes.filter((j) => !safe.has(j)))
          .slice(0, count)
          .forEach((j) => mines.add(j));
        state = 'playing';
      }
      if (mines.has(i)) {
        exploded = i;
        state = 'lost';
        say('Encontraste una mina. Puedes empezar otra partida.');
      } else {
        const pending = [i];
        while (pending.length) {
          const j = pending.pop();
          if (opened.has(j) || flags.has(j) || mines.has(j)) continue;
          opened.add(j);
          if (!number(j)) pending.push(...near[j]);
        }
        if (opened.size === total - count) {
          state = 'won';
          say('¡Campo despejado!');
        } else say('Sigue buscando casillas seguras.');
      }
      draw();
    }
    function draw() {
      mark.disabled = !active();
      score.textContent = `Banderas: ${flags.size}/${count}`;
      buttons.forEach((b, i) => {
        const open = opened.has(i),
          flagged = flags.has(i);
        const shownMine = !active() && mines.has(i),
          wrong = state === 'lost' && flagged && !shownMine;
        const n = open ? number(i) : 0;
        b.className = `cell ${open ? 'open' : ''} ${shownMine ? 'mine' : ''} ${i === exploded || wrong ? 'danger' : ''}`;
        b.dataset.number = n;
        b.textContent = shownMine ? '✹' : wrong ? '×' : flagged ? '⚑' : n || '';
        b.setAttribute(
          'aria-label',
          `Fila ${Math.floor(i / size) + 1}, columna ${(i % size) + 1}: ${shownMine ? 'mina' : wrong ? 'bandera incorrecta' : flagged ? 'marcada' : open ? `${n} minas cerca` : 'oculta'}`,
        );
        b.setAttribute('aria-disabled', String(!active() || open));
      });
    }
    say('La primera apertura es segura.');
    draw();
  }

  function puzzle(signal) {
    grid(4);
    const tiles = Array(16).fill(0),
      views = tiles.map(() => cell(''));
    let points = 0,
      best = record('2048'),
      reached = false,
      done = false;
    function spawn() {
      const i = pick(range(16).filter((i) => !tiles[i]));
      if (i !== undefined) tiles[i] = Math.random() < 0.9 ? 2 : 4;
    }
    function draw() {
      views.forEach((el, i) => {
        el.textContent = tiles[i] || '';
        el.dataset.value = Math.min(tiles[i], 2048);
      });
      score.textContent = `Puntos: ${points} · Récord: ${best}`;
    }
    function move(dir) {
      if (done) return;
      const before = tiles.slice();
      for (let line = 0; line < 4; line++) {
        const ids = range(4).map(
          (j) => [j * 4 + line, line * 4 + 3 - j, (3 - j) * 4 + line, line * 4 + j][dir],
        );
        const values = ids.map((i) => tiles[i]).filter(Boolean),
          out = [];
        for (let j = 0; j < values.length; j++) {
          if (values[j] === values[j + 1]) {
            const merged = values[j] * 2;
            points += merged;
            out.push(merged);
            j++;
          } else out.push(values[j]);
        }
        ids.forEach((id, i) => {
          tiles[id] = out[i] || 0;
        });
      }
      if (tiles.some((v, i) => v !== before[i])) spawn();
      best = Math.max(best, record('2048', points));
      done = tiles.every(
        (v, i) => v && (i % 4 === 3 || v !== tiles[i + 1]) && (i >= 12 || v !== tiles[i + 4]),
      );
      if (done) say('No quedan movimientos. Empieza una nueva partida.');
      else if (!reached && tiles.includes(2048)) {
        reached = true;
        say('¡Llegaste a 2048! Puedes seguir jugando.');
      }
      draw();
    }
    steer(board, signal, move);
    spawn();
    spawn();
    draw();
    say('Objetivo: consigue una ficha de 2048.');
  }

  function snake(signal) {
    const size = 20,
      unit = 20,
      indexes = range(size * size);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * unit;
    canvas.setAttribute('aria-label', 'Tablero de la serpiente');
    board.append(canvas);
    const ctx = canvas.getContext('2d');
    // Lienzo nítido: un número entero de píxeles físicos por casilla, según el tamaño en
    // pantalla y devicePixelRatio. Se dibuja siempre en unidades lógicas (unit por casilla).
    function sharpen() {
      const css = canvas.getBoundingClientRect().width;
      if (!css) return;
      const px = Math.max(4, Math.round((css * (window.devicePixelRatio || 1)) / size));
      if (canvas.width !== size * px) {
        canvas.width = canvas.height = size * px;
        ctx.setTransform(px / unit, 0, 0, px / unit, 0, 0);
        draw();
      }
    }
    let body = [208, 207, 206],
      fruit,
      direction = 1,
      next = 1,
      queued = false;
    let timer,
      state = 'ready',
      points = 0,
      best = record('snake');
    function feed() {
      fruit = pick(indexes.filter((i) => !body.includes(i)));
    }
    function draw() {
      for (const i of indexes) {
        const x = i % size,
          y = Math.floor(i / size);
        ctx.fillStyle = (x + y) % 2 ? '#232f27' : '#28372b';
        ctx.fillRect(x * unit, y * unit, unit, unit);
      }
      body.forEach((i, j) => {
        ctx.fillStyle = j ? '#a4ce65' : '#e5f6b6';
        ctx.fillRect((i % size) * unit + 1, Math.floor(i / size) * unit + 1, unit - 2, unit - 2);
      });
      if (fruit !== undefined) {
        ctx.fillStyle = '#ff9273';
        ctx.beginPath();
        ctx.arc(
          (fruit % size) * unit + 10,
          Math.floor(fruit / size) * unit + 10,
          7,
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
      score.textContent = `Frutas: ${points} · Récord: ${best}`;
    }
    function schedule() {
      timer = setTimeout(tick, Math.max(70, 160 - points * 4));
    }
    function tick() {
      if (state !== 'running') return;
      direction = next;
      queued = false;
      const [dx, dy] = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][direction];
      const x = ((body[0] % size) + dx + size) % size;
      const y = (Math.floor(body[0] / size) + dy + size) % size;
      const head = y * size + x,
        eating = head === fruit;
      if (body.includes(head) && (eating || head !== body.at(-1))) {
        state = 'done';
        play.disabled = true;
        say('Chocaste. Pulsa Nueva partida para volver a intentar.');
        return;
      }
      body.unshift(head);
      if (eating) {
        points++;
        best = Math.max(best, record('snake', points));
        feed();
        if (fruit === undefined) {
          state = 'done';
          play.disabled = true;
          say('¡Llenaste todo el tablero!');
        }
      } else body.pop();
      draw();
      if (state === 'running') schedule();
    }
    function pause() {
      clearTimeout(timer);
      state = 'paused';
      play.textContent = 'Continuar';
      say('Partida en pausa.');
    }
    function toggle() {
      if (state === 'done') return;
      if (state === 'running') {
        pause();
        return;
      }
      state = 'running';
      play.textContent = 'Pausa';
      say('Busca la fruta.');
      schedule();
    }
    const play = make(controls, 'Empezar', toggle);
    function turn(dir) {
      if (state === 'ready') toggle();
      if (state !== 'running' || queued || dir === direction || (dir + 2) % 4 === direction) return;
      next = dir;
      queued = true;
    }
    steer(board, signal, turn);
    // Consola: A empieza o detiene (tras chocar, nueva partida); PAUSA solo para o sigue.
    consoleActions.move = turn;
    consoleActions.play = () => (state === 'done' ? reset() : toggle());
    consoleActions.hold = () => {
      if (state === 'running' || state === 'paused') toggle();
    };
    window.addEventListener(
      'blur',
      () => {
        if (state === 'running') pause();
      },
      { signal },
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden && state === 'running') pause();
      },
      { signal },
    );
    const resized = window.ResizeObserver ? new ResizeObserver(sharpen) : null;
    resized?.observe(canvas);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resized?.disconnect();
      },
      { once: true },
    );
    feed();
    draw();
    sharpen();
    say('Pulsa Empezar o elige una dirección.');
  }

  function tic(signal) {
    grid(3);
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    let values, turn, winner, done, timer;
    const mode = make(controls, '', () => {
      ticCpu = !ticCpu;
      showMode();
      restart();
    });
    function showMode() {
      mode.textContent = ticCpu ? 'Rival: CPU' : 'Rival: otra persona';
      mode.setAttribute('aria-pressed', ticCpu);
    }
    showMode();
    const cells = range(9).map((i) =>
      cell('', () => {
        if (!(ticCpu && turn === 'O')) move(i);
      }),
    );
    function lineFor(p) {
      return lines.find((line) => line.every((i) => values[i] === p));
    }
    function restart() {
      clearTimeout(timer);
      values = Array(9).fill('');
      turn = 'X';
      winner = null;
      done = false;
      draw();
    }
    function draw() {
      say(
        winner
          ? `¡Gana ${turn}!`
          : done
            ? 'Empate.'
            : ticCpu && turn === 'O'
              ? 'La CPU está pensando…'
              : `Turno de ${turn}.`,
      );
      cells.forEach((b, i) => {
        b.textContent = values[i];
        b.className = `cell mark-${values[i]} ${winner?.includes(i) ? 'winning' : ''}`;
        b.setAttribute('aria-disabled', String(done || !!values[i] || (ticCpu && turn === 'O')));
        b.setAttribute('aria-label', `Casilla ${i + 1}: ${values[i] || 'vacía'}`);
      });
    }
    function move(i) {
      if (done || values[i] || i === undefined) return;
      values[i] = turn;
      winner = lineFor(turn);
      done = !!winner || values.every(Boolean);
      if (!done) turn = turn === 'X' ? 'O' : 'X';
      draw();
      if (!done && ticCpu && turn === 'O') timer = setTimeout(cpuMove, 300);
    }
    function cpuMove() {
      const free = range(9).filter((i) => !values[i]);
      const test = (i, p) => {
        values[i] = p;
        const win = lineFor(p);
        values[i] = '';
        return !!win;
      };
      move(
        free.find((i) => test(i, 'O')) ??
          free.find((i) => test(i, 'X')) ??
          (free.includes(4) ? 4 : pick(free)),
      );
    }
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    restart();
  }

  function connect() {
    const w = 7,
      h = 6,
      values = Array(w * h).fill(0);
    let player = 1,
      done = false,
      winning = [];
    grid(w);
    const names = ['', 'Rojo', 'Amarillo'];
    const columns = range(w).map((c) =>
      cell('↓', () => drop(c), 'column', `Soltar en columna ${c + 1}`),
    );
    const holes = values.map((_, i) => cell('', () => drop(i % w), 'hole'));
    function draw() {
      columns.forEach((b, c) => {
        b.setAttribute('aria-disabled', String(done || !!values[c]));
      });
      holes.forEach((b, i) => {
        b.dataset.player = values[i];
        b.classList.toggle('winning', winning.includes(i));
        b.tabIndex = -1;
        b.setAttribute(
          'aria-label',
          `Fila ${Math.floor(i / w) + 1}, columna ${(i % w) + 1}: ${names[values[i]] || 'vacío'}`,
        );
      });
      score.textContent = done ? '' : `Ficha: ${names[player]}`;
    }
    function drop(c) {
      if (done || values[c]) return;
      let r = h - 1;
      while (values[r * w + c]) r--;
      const i = r * w + c;
      values[i] = player;
      function run(dy, dx) {
        const found = [];
        let y = r + dy,
          x = c + dx;
        while (y >= 0 && y < h && x >= 0 && x < w && values[y * w + x] === player) {
          found.push(y * w + x);
          y += dy;
          x += dx;
        }
        return found;
      }
      for (const [dy, dx] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ]) {
        const line = [i, ...run(dy, dx), ...run(-dy, -dx)];
        if (line.length >= 4) winning.push(...line);
      }
      done = winning.length > 0 || values.every(Boolean);
      if (done) say(winning.length ? `¡Gana ${names[player]}!` : 'Empate: tablero lleno.');
      else {
        player = 3 - player;
        say(`Turno de ${names[player]}.`);
      }
      draw();
    }
    say('Turno de Rojo.');
    draw();
  }

  function naval() {
    const size = 8,
      indexes = range(64),
      lengths = [4, 3, 3, 2];
    let turn = 0,
      phase = 'ready',
      winner = false;
    const shots = [new Set(), new Set()];
    const fleets = range(2).map(() => {
      const fleet = [],
        used = new Set();
      for (const length of lengths) {
        const positions = indexes.flatMap((i) =>
          [1, size].flatMap((step) => {
            const end = i + step * (length - 1);
            if (end >= 64 || (step === 1 && Math.floor(i / size) !== Math.floor(end / size)))
              return [];
            const ship = range(length).map((j) => i + j * step);
            return ship.some((j) => used.has(j)) ? [] : [ship];
          }),
        );
        const ship = pick(positions);
        fleet.push(ship);
        ship.forEach((i) => used.add(i));
      }
      return fleet;
    });
    const next = make(controls, 'Estoy listo', () => {
      if (phase === 'result' && !winner) turn = 1 - turn;
      if (winner) return;
      phase = 'aim';
      say(`Jugador ${turn + 1}: elige una coordenada.`);
      draw();
      board.querySelector('button:not([disabled])')?.focus();
    });
    const cells = indexes.map((i) => cell('', () => fire(i)));
    function fire(i) {
      if (phase !== 'aim' || shots[turn].has(i)) return;
      shots[turn].add(i);
      const ship = fleets[1 - turn].find((s) => s.includes(i));
      const sunk = ship?.every((j) => shots[turn].has(j));
      winner = fleets[1 - turn].every((s) => s.every((j) => shots[turn].has(j)));
      phase = 'result';
      const result = winner
        ? `¡Gana el jugador ${turn + 1}!`
        : sunk
          ? `Hundiste un barco de ${ship.length} casillas.`
          : ship
            ? '¡Tocado!'
            : 'Agua.';
      say(winner ? result : `${result} Pasa el dispositivo al jugador ${2 - turn}.`);
      draw();
      if (!winner) next.focus();
    }
    function draw() {
      const fleet = fleets[1 - turn];
      next.hidden = phase === 'aim' || winner;
      next.textContent = phase === 'result' ? `Soy el jugador ${2 - turn}` : 'Soy el jugador 1';
      score.textContent =
        phase === 'ready'
          ? ''
          : `Hundidos: ${fleet.filter((s) => s.every((i) => shots[turn].has(i))).length}/${fleet.length}`;
      cells.forEach((b, i) => {
        const shot = shots[turn].has(i),
          ship = shot && fleet.find((s) => s.includes(i));
        const sunk = ship && ship.every((j) => shots[turn].has(j));
        b.className = `cell ${sunk ? 'sunk' : ship ? 'hit' : shot ? 'miss' : ''}`;
        const coordinate = `${'ABCDEFGH'[Math.floor(i / size)]}${(i % size) + 1}`;
        b.textContent = sunk ? '×' : ship ? '✳' : shot ? '·' : coordinate;
        b.disabled = phase !== 'aim' || shot;
        b.setAttribute(
          'aria-label',
          `${coordinate}: ${sunk ? 'hundido' : ship ? 'tocado' : shot ? 'agua' : 'sin disparar'}`,
        );
      });
    }
    grid(size);
    say('Jugador 1, confirma para comenzar.');
    draw();
  }

  function solitaire() {
    const suits = ['♠', '♥', '♦', '♣'],
      rank = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const deck = shuffle(
      suits.flatMap((suit) => range(13).map((i) => ({ suit, value: i + 1, up: false }))),
    );
    const columns = range(7).map((i) => {
      const pile = deck.splice(0, i + 1);
      pile.at(-1).up = true;
      return pile;
    });
    const foundations = suits.map(() => []);
    let stock = deck,
      waste = [],
      selected,
      won = false;
    const red = (card) => '♥♦'.includes(card.suit);
    const label = (card) => `${rank[card.value]}${card.suit}`;
    const source = (spot) =>
      spot.type === 'column'
        ? columns[spot.pile]
        : spot.type === 'foundation'
          ? foundations[spot.pile]
          : waste;
    const same = (a, b) => a && a.type === b.type && a.pile === b.pile && a.index === b.index;
    function choose(spot, canSelect) {
      if (won) return;
      if (same(selected, spot)) {
        selected = null;
        say('Selección cancelada.');
        draw();
        return;
      }
      if (selected) {
        const from = source(selected),
          to = source(spot);
        const moving = from.slice(selected.index),
          first = moving[0],
          top = to.at(-1);
        const valid =
          from !== to &&
          (spot.type === 'foundation'
            ? moving.length === 1 &&
              first.suit === suits[spot.pile] &&
              first.value === to.length + 1
            : spot.type === 'column' &&
              (top
                ? spot.index === to.length - 1 &&
                  top.value === first.value + 1 &&
                  red(top) !== red(first)
                : first.value === 13));
        if (valid) {
          from.splice(selected.index);
          to.push(...moving);
          if (selected.type === 'column' && from.length) from.at(-1).up = true;
          selected = null;
          won = foundations.every((f) => f.length === 13);
          say(won ? '¡Completaste los cuatro palos!' : 'Movimiento realizado.');
          draw();
          return;
        }
        say('Ese movimiento no es válido.');
      } else if (canSelect) {
        selected = spot;
        say(`${label(source(spot)[spot.index])} seleccionada. Elige un destino.`);
      }
      draw();
    }
    function cardButton(parent, text, card, action, className, name, key) {
      const b = make(
        parent,
        text,
        action || (() => {}),
        `card ${card && red(card) ? 'red' : ''} ${className || ''}`,
        name,
      );
      b.dataset.focus = key;
      b.disabled = won || !action;
      return b;
    }
    function draw() {
      const focus = board.contains(document.activeElement)
        ? document.activeElement.dataset.focus
        : null;
      board.replaceChildren();
      const bar = make(board, '', null, 'card-row stock-row');
      cardButton(
        bar,
        stock.length ? `${stock.length} ↻` : '↻',
        null,
        () => {
          selected = null;
          if (stock.length) {
            const c = stock.pop();
            c.up = true;
            waste.push(c);
            say(`Robaste ${label(c)}.`);
          } else if (waste.length) {
            stock = waste.reverse();
            waste = [];
            say('Mazo reciclado.');
          }
          draw();
        },
        'back',
        stock.length ? `Robar carta. Quedan ${stock.length}` : 'Reciclar mazo',
        'stock',
      ).disabled = won || (!stock.length && !waste.length);
      const topWaste = waste.at(-1),
        spot = { type: 'waste', index: waste.length - 1 };
      cardButton(
        bar,
        topWaste ? label(topWaste) : '−',
        topWaste,
        topWaste ? () => choose(spot, true) : null,
        same(selected, spot) ? 'selected' : topWaste ? '' : 'empty',
        topWaste ? `Descarte: ${label(topWaste)}` : 'Descarte vacío',
        'waste',
      );
      foundations.forEach((pile, i) => {
        const card = pile.at(-1),
          dest = { type: 'foundation', pile: i, index: pile.length - 1 };
        cardButton(
          bar,
          card ? label(card) : suits[i],
          card,
          () => choose(dest, !!card),
          same(selected, dest) ? 'selected' : card ? '' : 'empty',
          `Fundación ${suits[i]}: ${card ? label(card) : 'vacía'}`,
          `foundation-${i}`,
        );
      });
      const row = make(board, '', null, 'card-row tableau');
      columns.forEach((pile, i) => {
        const col = make(row, '', null, 'pile');
        if (!pile.length)
          cardButton(
            col,
            'K',
            null,
            () => choose({ type: 'column', pile: i, index: 0 }, false),
            'empty',
            `Columna ${i + 1} vacía: admite un rey`,
            `column-${i}-0`,
          );
        pile.forEach((card, j) => {
          const dest = { type: 'column', pile: i, index: j };
          cardButton(
            col,
            card.up ? label(card) : '◆',
            card.up ? card : null,
            card.up ? () => choose(dest, true) : null,
            card.up ? (same(selected, dest) ? 'selected' : '') : 'back',
            card.up ? label(card) : 'Carta tapada',
            `column-${i}-${j}`,
          );
        });
      });
      score.textContent = `Cartas ordenadas: ${foundations.flat().length}/52`;
      if (focus) board.querySelector(`[data-focus="${focus}"]:not(:disabled)`)?.focus();
    }
    say('Selecciona una carta y después su destino.');
    draw();
  }

  reset();
})();
