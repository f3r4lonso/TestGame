/* ============================================================
   Motor de Go: Monte Carlo Tree Search (UCT) con simulaciones heuristicas.
   Script clasico: se carga con <script> (hilo principal) o importScripts (Worker).

   Tablero plano: array de n*n con 0 = vacio, 1 = negra, 2 = blanca (fila a fila).
   Reglas: area (Tromp-Taylor), ko simple, suicidio ilegal. Komi configurable.
   ============================================================ */
(function (root) {
  'use strict';

  const EMPTY = 0,
    BLACK = 1,
    WHITE = 2,
    WALL = 3;
  const PASS = -1;

  // Niveles. playouts/ms limitan la busqueda; pickTemp > 0 => jugada elegida al azar
  // ponderada por visitas (mas error humano), 0 => la mas visitada.
  const LEVELS = {
    novice: { playouts: 60, ms: 400, pickTemp: 1.6 },
    intermediate: { playouts: 1500, ms: 1500, pickTemp: 0 },
    advanced: { playouts: 12000, ms: 4000, pickTemp: 0 },
    pro: { playouts: 120000, ms: 9000, pickTemp: 0 },
  };

  function makeRng(seed) {
    let s = seed | 0 || 123456789;
    return function () {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return s >>> 0;
    };
  }

  const cores = {};
  function getCore(n) {
    return cores[n] || (cores[n] = createCore(n));
  }

  function createCore(n) {
    const w = n + 2,
      size = w * w;
    const dirs = [1, -1, w, -w];
    const diags = [w + 1, w - 1, -w + 1, -w - 1];
    const mark = new Int32Array(size);
    const lmark = new Int32Array(size);
    let stamp = 0,
      lstamp = 0;
    const gs = new Int32Array(size); // piedras del ultimo grupo explorado
    let glen = 0;
    let libPoint = -1; // una libertad del ultimo grupo explorado
    const stack = new Int32Array(size);
    const emptiesBuf = new Int32Array(n * n);
    const points = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) points.push((r + 1) * w + (c + 1));

    const idx = (i) => points[i];
    function toFlat(p) {
      return (((p / w) | 0) - 1) * n + (p % w) - 1;
    }

    function newBoard() {
      const b = new Int8Array(size).fill(WALL);
      for (let i = 0; i < points.length; i++) b[points[i]] = EMPTY;
      return b;
    }
    function fromFlat(flat) {
      const b = newBoard();
      for (let i = 0; i < flat.length; i++) b[points[i]] = flat[i];
      return b;
    }
    function toFlatBoard(b) {
      const out = new Array(n * n);
      for (let i = 0; i < points.length; i++) out[i] = b[points[i]];
      return out;
    }

    // Explora el grupo de p. Devuelve sus libertades; piedras en gs[0..glen).
    function flood(b, p) {
      if (stamp > 2000000000) {
        mark.fill(0);
        lmark.fill(0);
        stamp = 0;
        lstamp = 0;
      }
      const color = b[p];
      stamp++;
      lstamp++;
      glen = 0;
      let libs = 0,
        sp = 0;
      stack[sp++] = p;
      mark[p] = stamp;
      while (sp > 0) {
        const s = stack[--sp];
        gs[glen++] = s;
        for (let d = 0; d < 4; d++) {
          const q = s + dirs[d];
          const v = b[q];
          if (v === EMPTY) {
            if (lmark[q] !== lstamp) {
              lmark[q] = lstamp;
              libs++;
              libPoint = q;
            }
          } else if (v === color && mark[q] !== stamp) {
            mark[q] = stamp;
            stack[sp++] = q;
          }
        }
      }
      return libs;
    }

    // Juega p con 'color' sobre pos={b,ko}. Devuelve -1 si es ilegal (sin cambios).
    function play(pos, p, color) {
      const b = pos.b;
      if (b[p] !== EMPTY || p === pos.ko) return -1;
      const opp = 3 - color;
      b[p] = color;
      let captured = 0,
        koPoint = -1;
      for (let d = 0; d < 4; d++) {
        const q = p + dirs[d];
        if (b[q] === opp && flood(b, q) === 0) {
          if (glen === 1) koPoint = q;
          captured += glen;
          for (let i = 0; i < glen; i++) b[gs[i]] = EMPTY;
        }
      }
      if (captured === 0) {
        if (flood(b, p) === 0) {
          b[p] = EMPTY;
          return -1;
        }
        pos.ko = -1;
        return 0;
      }
      const ownLibs = flood(b, p);
      pos.ko = captured === 1 && glen === 1 && ownLibs === 1 ? koPoint : -1;
      return captured;
    }

    // Ojo propio verdadero (aproximado): no se rellena en las simulaciones.
    function isEye(b, p, color) {
      let edge = false;
      for (let d = 0; d < 4; d++) {
        const v = b[p + dirs[d]];
        if (v === WALL) edge = true;
        else if (v !== color) return false;
      }
      const opp = 3 - color;
      let bad = 0;
      for (let d = 0; d < 4; d++) if (b[p + diags[d]] === opp) bad++;
      return edge ? bad === 0 : bad < 2;
    }

    // Jugada tactica cerca de la ultima: capturar un grupo en atari o salvar uno propio.
    function tactical(b, last, color) {
      const opp = 3 - color;
      if (b[last] === opp && flood(b, last) === 1) return libPoint; // capturar
      for (let d = 0; d < 4; d++) {
        const q = last + dirs[d];
        const v = b[q];
        if (v === opp && flood(b, q) === 1) return libPoint; // capturar vecino
      }
      for (let d = 0; d < 4; d++) {
        const q = last + dirs[d];
        if (b[q] === color && flood(b, q) === 1) return libPoint; // salvar propio
      }
      return -1;
    }

    function randomPlay(pos, color, rng) {
      const b = pos.b;
      let cnt = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (b[p] === EMPTY && !isEye(b, p, color)) emptiesBuf[cnt++] = p;
      }
      while (cnt > 0) {
        const i = rng() % cnt;
        const p = emptiesBuf[i];
        emptiesBuf[i] = emptiesBuf[--cnt];
        if (play(pos, p, color) >= 0) return p;
      }
      return -1;
    }

    // Juega hasta que ambos pasan. Muta pos.
    function playout(pos, toPlay, last, rng) {
      let color = toPlay,
        passes = 0,
        moves = 0;
      const maxMoves = n * n * 2 + 20;
      while (passes < 2 && moves < maxMoves) {
        let played = -1;
        if (last >= 0) {
          const t = tactical(pos.b, last, color);
          if (t >= 0 && play(pos, t, color) >= 0) played = t;
        }
        if (played < 0) played = randomPlay(pos, color, rng);
        if (played < 0) {
          passes++;
          last = -1;
          pos.ko = -1;
        } else {
          passes = 0;
          last = played;
        }
        color = 3 - color;
        moves++;
      }
    }

    // Duenos por area: out[p] = 0 nadie, 1 negro, 2 blanco. Devuelve negro - blanco.
    function areaOwners(b, out) {
      stamp++;
      let score = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const v = b[p];
        if (v === BLACK) {
          score++;
          if (out) out[p] = 1;
        } else if (v === WHITE) {
          score--;
          if (out) out[p] = 2;
        } else if (mark[p] !== stamp) {
          let sp = 0,
            cnt = 0,
            tb = false,
            tw = false;
          stack[sp++] = p;
          mark[p] = stamp;
          while (sp > 0) {
            const s = stack[--sp];
            gs[cnt++] = s;
            for (let d = 0; d < 4; d++) {
              const q = s + dirs[d];
              const u = b[q];
              if (u === EMPTY) {
                if (mark[q] !== stamp) {
                  mark[q] = stamp;
                  stack[sp++] = q;
                }
              } else if (u === BLACK) tb = true;
              else if (u === WHITE) tw = true;
            }
          }
          const owner = tb && !tw ? 1 : tw && !tb ? 2 : 0;
          if (owner === 1) score += cnt;
          else if (owner === 2) score -= cnt;
          if (out) for (let k = 0; k < cnt; k++) out[gs[k]] = owner;
        }
      }
      return score;
    }

    return {
      n,
      w,
      size,
      points,
      newBoard,
      fromFlat,
      toFlatBoard,
      play,
      isEye,
      playout,
      areaOwners,
      toFlat,
      idx,
    };
  }

  // ---------------- Arbol MCTS ----------------
  function Node(move, color, parent) {
    this.move = move; // casilla (indice relleno) o PASS
    this.color = color; // quien jugo para llegar aqui
    this.parent = parent;
    this.children = [];
    this.untried = null; // se calcula la primera vez que se visita
    this.n = 0;
    this.w = 0; // victorias del jugador 'color'
  }

  function createSearch(state, level, seed) {
    const n = state.size;
    const core = getCore(n);
    const cfg = typeof level === 'string' ? LEVELS[level] : level;
    const komi = state.komi;
    const rng = makeRng(seed || (Math.random() * 2147483647) | 0);
    const toPlay = state.toPlay; // 1 | 2
    const rootBoard = core.fromFlat(state.board);
    const prevBoard = state.prev ? core.fromFlat(state.prev) : null;
    const lastIdx = state.lastMove >= 0 ? core.idx(state.lastMove) : -1;
    const lastWasPass = !!state.lastWasPass;
    const rootPos = { b: rootBoard, ko: -1 };
    const C = 0.55;
    const root = new Node(null, 3 - toPlay, null);
    let playouts = 0;
    const startedAt = Date.now();

    function sameBoard(a, b) {
      for (let i = 0; i < core.points.length; i++) {
        const p = core.points[i];
        if (a[p] !== b[p]) return false;
      }
      return true;
    }

    function genMoves(pos, color, prevWasPass, isRoot) {
      const b = pos.b;
      const list = [];
      for (let i = 0; i < core.points.length; i++) {
        const p = core.points[i];
        if (b[p] !== EMPTY || core.isEye(b, p, color)) continue;
        if (isRoot && prevBoard) {
          // misma regla de ko que usa la partida
          const t = { b: new Int8Array(b), ko: pos.ko };
          if (core.play(t, p, color) < 0) continue;
          if (sameBoard(t.b, prevBoard)) continue;
        }
        list.push(p);
      }
      // barajar
      for (let i = list.length - 1; i > 0; i--) {
        const j = rng() % (i + 1);
        const t = list[i];
        list[i] = list[j];
        list[j] = t;
      }
      if (prevWasPass || list.length === 0) list.push(PASS); // pasar solo si el rival paso o no hay nada util
      return list;
    }

    function iterate() {
      const pos = { b: new Int8Array(rootBoard), ko: rootPos.ko };
      let node = root,
        color = toPlay,
        last = lastIdx;
      let passes = lastWasPass ? 1 : 0; // pases consecutivos hasta aqui
      const path = [root];
      let blackWin = -1;

      for (;;) {
        // dos pases seguidos: fin de la partida
        if (passes >= 2) {
          blackWin = core.areaOwners(pos.b, null) > komi ? 1 : 0;
          break;
        }

        if (node.untried === null) node.untried = genMoves(pos, color, passes > 0, node === root);

        if (node.untried.length > 0) {
          let m = -2;
          while (node.untried.length > 0) {
            const cand = node.untried.pop();
            if (cand === PASS) {
              pos.ko = -1;
              m = PASS;
              break;
            }
            if (core.play(pos, cand, color) >= 0) {
              m = cand;
              break;
            }
          }
          if (m === -2) continue; // nada legal: volver a evaluar este nodo (children/pasar)
          const child = new Node(m, color, node);
          node.children.push(child);
          node = child;
          path.push(node);
          passes = m === PASS ? passes + 1 : 0;
          last = m === PASS ? -1 : m;
          color = 3 - color;
          break;
        }

        if (node.children.length === 0) {
          // sin jugadas y sin pase disponible: contar
          blackWin = core.areaOwners(pos.b, null) > komi ? 1 : 0;
          break;
        }

        // seleccion UCT
        const lnN = Math.log(node.n + 1);
        let best = null,
          bestV = -Infinity;
        for (let i = 0; i < node.children.length; i++) {
          const ch = node.children[i];
          const v = ch.w / ch.n + C * Math.sqrt(lnN / ch.n);
          if (v > bestV) {
            bestV = v;
            best = ch;
          }
        }
        node = best;
        path.push(node);
        if (node.move === PASS) {
          pos.ko = -1;
          passes++;
          last = -1;
        } else {
          core.play(pos, node.move, color);
          passes = 0;
          last = node.move;
        }
        color = 3 - color;
      }

      if (blackWin < 0) {
        // simulacion desde el nodo hoja (o conteo directo si acabo con dos pases)
        if (passes < 2) core.playout(pos, color, last, rng);
        blackWin = core.areaOwners(pos.b, null) > komi ? 1 : 0;
      }
      for (let i = 1; i < path.length; i++) {
        const nd = path[i];
        nd.n++;
        nd.w += nd.color === BLACK ? blackWin : 1 - blackWin;
      }
      root.n++;
      playouts++;
    }

    function done() {
      return playouts >= cfg.playouts || Date.now() - startedAt >= cfg.ms;
    }

    function result() {
      if (root.children.length === 0) return { move: PASS, winrate: 0.5, playouts };
      let pick = root.children[0];
      if (cfg.pickTemp > 0) {
        const weights = root.children.map((c) => Math.pow(c.n + 1e-9, 1 / cfg.pickTemp));
        let tot = 0;
        weights.forEach((x) => (tot += x));
        let r = (rng() / 4294967296) * tot;
        for (let i = 0; i < weights.length; i++) {
          r -= weights[i];
          if (r <= 0) {
            pick = root.children[i];
            break;
          }
        }
      } else {
        for (const c of root.children) if (c.n > pick.n) pick = c;
      }
      let mv = pick.move;
      return {
        move: mv === PASS ? PASS : core.toFlat(mv),
        winrate: pick.n ? pick.w / pick.n : 0.5,
        playouts,
      };
    }

    return {
      // Avanza hasta 'ms' milisegundos (o hasta terminar). Devuelve true si ya acabo.
      step(ms) {
        const t0 = Date.now();
        do {
          for (let i = 0; i < 32 && !done(); i++) iterate();
        } while (!done() && Date.now() - t0 < ms);
        return done();
      },
      result,
      get playouts() {
        return playouts;
      },
    };
  }

  function search(state, level, seed) {
    const s = createSearch(state, level, seed);
    while (!s.step(1000)) {
      /* hasta terminar */
    }
    return s.result();
  }

  // Estima piedras muertas con simulaciones: una piedra es muerta si en pocas
  // simulaciones su color acaba siendo duenio de su punto.
  function estimateDead(state, simulations) {
    const n = state.size;
    const core = getCore(n);
    const rng = makeRng((Math.random() * 2147483647) | 0);
    const sims = simulations || 400;
    const base = core.fromFlat(state.board);
    const owned = new Int32Array(core.size * 3);
    const out = new Int8Array(core.size);
    for (let s = 0; s < sims; s++) {
      const pos = { b: new Int8Array(base), ko: -1 };
      core.playout(pos, state.toPlay || BLACK, -1, rng);
      out.fill(0);
      core.areaOwners(pos.b, out);
      for (let i = 0; i < core.points.length; i++) {
        const p = core.points[i];
        owned[p * 3 + out[p]]++;
      }
    }
    const dead = [];
    for (let i = 0; i < core.points.length; i++) {
      const p = core.points[i];
      const color = base[p];
      if (color !== BLACK && color !== WHITE) continue;
      if (owned[p * 3 + color] / sims < 0.35) dead.push(i);
    }
    return dead;
  }

  // Puntuacion final por area con piedras muertas retiradas (para la partida)
  function finalScore(state, dead, komi) {
    const n = state.size;
    const core = getCore(n);
    const b = core.fromFlat(state.board);
    (dead || []).forEach((i) => {
      b[core.points[i]] = EMPTY;
    });
    const raw = core.areaOwners(b, null);
    return { black: null, diff: raw - komi, raw };
  }

  root.GoEngine = { LEVELS, PASS, createSearch, search, estimateDead, finalScore, getCore };
})(typeof self !== 'undefined' ? self : this);
