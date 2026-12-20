(() => {
  const main = document.querySelector("main"),
    scene = document.querySelector("#scene");
  const nav = document.querySelector("nav"),
    section = document.querySelector("section");
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem("be." + key));
    } catch {
      return null;
    }
  }
  function store(key, value) {
    try {
      if (value) localStorage.setItem("be." + key, JSON.stringify(value));
      else localStorage.removeItem("be." + key);
    } catch {
      /* Storage can be disabled for local files. */
    }
  }
  const saved = read("options");
  const pref = {
    lang: saved?.lang === "es" ? "es" : "en",
    captions: saved?.captions !== false,
    sound: saved?.sound !== false,
    music: saved?.music !== false,
    motion: typeof saved?.motion === "boolean" ? saved.motion : systemMotion(),
  };
  // Sin preferencia elegida por el jugador, manda prefers-reduced-motion del sistema.
  let motionSet = typeof saved?.motion === "boolean";
  function systemMotion() {
    return !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  }
  function saveOptions() {
    const { motion, ...rest } = pref;
    store("options", motionSet ? { ...rest, motion } : rest);
  }
  // Golpes con cámara: línea de la historia -> clase de `main`.
  const shakes = {
    "F1.02": "shake-f1",
    "F2.03": "shake-f2",
    "F3.09": "shake-f3",
    "F4.04": "shake-f4",
    "F5.04": "shake-f5",
  };
  // Replay inputs instead of trusting a stored score, line or life count.
  let moves = [];
  // Reloj de la partida (v3): `spent` son los ms gastados en la pregunta abierta
  // y `mark` el último instante contado. Solo corre con la pregunta a la vista.
  let spent = 0,
    mark = globalThis.performance.now(),
    lastSave = mark;
  function loadGame() {
    const run = read("run");
    if (
      !Exam.validDeck(run?.version, run?.deck) ||
      !Array.isArray(run.moves) ||
      run.moves.length > 300
    )
      return null;
    const timed = run.version === 3;
    // v1 y v2 no tienen reloj.
    let s = {
      ...Exam.newGame(),
      version: run.version,
      deck: run.deck,
      left: timed ? Exam.CLOCK : null,
    };
    for (const entry of run.moves) {
      const [action, ms] = timed && Array.isArray(entry) ? entry : [entry, 0];
      if (!Number.isFinite(ms) || ms < 0 || ms > s.left) return null;
      const after = Exam.step(s, action, ms);
      if (after === s || after.phase === "result") return null;
      s = after;
    }
    let partial = 0;
    if (timed && run.partial !== undefined) {
      partial = run.partial;
      if (
        !Number.isFinite(partial) ||
        partial < 0 ||
        partial > s.left ||
        (s.phase !== "question" && partial > 0)
      )
        return null;
    }
    moves = run.moves.map((m) => (timed && !Array.isArray(m) ? [m, 0] : m));
    spent = partial;
    return s;
  }
  let state = loadGame(),
    screen = ["en", "es"].includes(saved?.lang) ? "menu" : "language",
    back = "menu";
  const t = (key, values = {}) =>
    Story[key][pref.lang].replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const button = (id, label, primary = false) =>
    `<button data-action="${id}" class="${primary ? "primary" : ""}">${label}</button>`;
  const next = () => button("next", t("NEXT") + " ▸", true);
  const img = (name) => `assets/${name}.webp`;
  const ref = (name) => `docs/art/reference/${name}.webp`;
  const title = "docs/art/reference/title-screen.jpeg";
  const reveals = {
    A1: [3, img("hit-prof-01-wig")],
    A2: [2, img("hit-prof-02-chair")],
    A3: [5, ref("hit-prof-03-pendulum")],
    A4: [6, ref("hit-prof-04-chemistry")],
    A5: [5, ref("hit-prof-05-reversal")],
    F1: [2, img("impact")],
    F2: [3, img("book")],
    F3: [6, ref("hit-player-03-wall")],
    F4: [3, "docs/art/reference/hit-player-04-shadow.jpeg"],
    F5: [3, img("hit-player-05-blackout")],
  };
  const shots = {
    "01.03": "notebook",
    "01.04": "pages",
    "01.05": "pages",
    "01.08": "door",
    "02.01": "lock",
    "02.08": "ruler",
    "Q.OK": "lock",
    "A2.01": "chair",
    "A3.02": "sphere",
    "A3.03": "sphere",
    "A3.04": "sphere",
    "A4.05": "goggles",
    "A4.12": "pencil",
    "A5.03": "pencil",
    "A5.04": "chair",
    "A5.15": "clock",
    "F1.01": "hands",
    "F1.03": "ruler",
    "F1.04": "ruler",
    "F1.05": "ruler",
    "F2.01": "hands",
    "F2.02": "pages",
    "F3.02": "bulb",
    "F3.05": "shadow",
    "F4.01": "loom",
    "F4.02": "loom",
    "F4.05": "last",
    "F4.06": "last",
    "F5.01": "bulb",
    "F5.02": "loom",
    "D.01": "paper",
    "D.02": "paper",
    "D.03": "paper",
    "D.04": "door",
    "D.05": "door",
    "D.06": "pages",
    "D.07": "pages",
    "D.08": "lock",
    "V.02": "clock",
    "V.03": "clock",
    "V.07": "notebook",
  };
  const attitude = () =>
    state.a >= 4 ? "steiner-cut5" : state.a >= 2 ? "steiner-cut2" : "watch0";
  function foreground(id, src) {
    if (id === "A1.02") return "point";
    if (["F1.04", "F2.05", "F3.07", "F4.02", "F5.02", "D.03"].includes(id))
      return (
        "andrin-cut" +
        { F1: 1, F2: 3, F3: 2, F4: 2, F5: 5, D: 5 }[id.split(".")[0]]
      );
    if (id === "01.09" || id === "D.09") return "watch0";
    if (id === "01.02" || id === "01.07") return "andrin-cut0";
    if (src !== ref("bg-classroom") || !id) return "";
    if (Story[id].voice === "A") return "andrin-cut3";
    if (id === "Q.NO") return "steiner-cut1";
    if (id === "F3.01" || id === "F3.04") return "watch1";
    return attitude();
  }
  function background(id) {
    if (shots[id]) return img(shots[id]);
    const [group, num] = id.split(".");
    if (group === "01" || (group === "D" && +num >= 7))
      return ref("bg-corridor");
    if (group === "V") return ref("end-win");
    if (reveals[group] && +num >= reveals[group][0]) return reveals[group][1];
    return ref("bg-classroom");
  }
  function hud(name, n, lost = false) {
    return (
      `<div class="hud" aria-label="${t("LIFE", { name, n })}">${name}<div class="hearts">` +
      Array.from(
        { length: 5 },
        (_, i) =>
          `<img class="${lost && i === n ? "lost" : ""}" alt="" src="${img(i < n ? "full" : "empty")}">`,
      ).join("") +
      "</div></div>"
    );
  }
  function portrait(id, voice) {
    const group = id.split(".")[0];
    const teacher = voice === "S";
    const mood = teacher
      ? ({ A1: 4, A2: 4, A3: 2, A4: 5, A5: 3, F3: 1, F4: 3, "02": 1 }[group] ??
        0)
      : ({
          A1: 4,
          A2: 4,
          A3: 3,
          A4: 4,
          A5: 4,
          F1: 1,
          F2: 1,
          F3: 2,
          F4: 3,
          F5: 5,
          D: 5,
          V: 4,
        }[group] ?? 0);
    return `<img class="portrait" alt="" src="${img((teacher ? "steiner" : "andrin") + mood)}">`;
  }
  function dialogue(id) {
    if (id === "D.02")
      return `<div class="note">${t(id)}</div><div class="bar">${next()}</div>`;
    const voice = Story[id].voice;
    const speaker =
      voice === "S" ? "Rudolf Steiner" : voice === "A" ? "Andrin" : "";
    const mark =
      id === "Q.OK" ? t("CORRECT") : id === "Q.NO" ? t("INCORRECT") : "";
    return `<div class="dialogue">${speaker ? portrait(id, voice) : ""}<div class="copy">
      ${speaker || mark ? `<strong>${speaker || mark}</strong>` : ""}<p>${t(id)}</p></div>${next()}</div>`;
  }
  const secondsLeft = () => Math.ceil(Math.max(0, state.left - spent) / 1000);
  const clockText = (n) =>
    `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  const clock = () => {
    const n = secondsLeft();
    return `<span class="clock${n < 30 ? " low" : ""}" role="timer" aria-label="${t("CLOCK", { n })}">${clockText(n)}</span>`;
  };
  const option = (value) => {
    const v = value.split(" / ").at(pref.lang === "en" ? 0 : -1);
    return pref.lang === "es"
      ? v.replace(/(\d)\.(\d)/g, "$1,$2").replace("%", " %")
      : v;
  };
  function exam(s) {
    const reviewing = s.phase === "correction";
    const n = s.a + s.f - Number(reviewing),
      id = s.deck[n],
      q = Exam.bank(s.version)[id];
    const top = `<div class="bar" data-id="${id}"><strong>${t("SUBJECT." + id[0])}</strong>${t("ROUND", { n: n + 1 })}${s.left != null && !reviewing ? clock() : ""}</div>`;
    const board = `<div class="board"><img class="examiner ${attitude()}" src="${img(attitude())}" alt="Steiner">${top}<div class="prompt"><p>${q[pref.lang]}</p>${s.version === 1 ? "" : (Figures.for(id, pref.lang) ?? "")}</div></div>`;
    if (reviewing)
      return `${board}<div class="review"><div class="bar"><span>✗ ${option(q.options[s.choice])}</span><strong>✓ ${t("ANSWER", { answer: option(q.options[q.key]) })}</strong></div>
       <div class="bar"><p>${q.why[pref.lang]}</p>${next()}</div></div>`;
    return `${board}<div class="answers">${q.options
      .map(
        (v, i) =>
          `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${option(v)}</button>`,
      )
      .join("")}</div>`;
  }
  function menu() {
    const languages = button("en", "English") + button("es", "Español");
    switch (screen) {
      case "language":
        return `<h2>English / Español</h2>${languages}`;
      case "menu":
        return (
          `<i>${t("MOTTO")}</i>` +
          button("new", t("NEW"), true) +
          (state ? button("resume", t("RESUME")) : "") +
          button("options", t("OPTIONS")) +
          button("credits", t("CREDITS"))
        );
      case "notice":
        return (
          `<p>${t("CONTENT")}</p><small>${t("NOTICE")}</small>` +
          button("start", t("START"), true) +
          button("menu", t("BACK"))
        );
      case "replace":
        return (
          `<p>${t("REPLACE")}</p>` +
          button("confirm", t("CONFIRM")) +
          button("menu", t("CANCEL"))
        );
      case "credits":
        return (
          [1, 2, 3, 4, 5].map((i) => `<p>${t("CR.0" + i)}</p>`).join("") +
          button("menu", t("BACK"))
        );
      case "pause":
        return (
          button("resume", t("RETURN"), true) +
          button("options", t("OPTIONS")) +
          button("menu", t("MENU"))
        );
      case "options":
        return (
          `<h2>${t("LANGUAGE")}</h2>` +
          languages +
          ["sound", "music", "captions", "motion"]
            .map((k) =>
              button(k, t(k.toUpperCase()) + ": " + t(pref[k] ? "ON" : "OFF")),
            )
            .join("") +
          button("back", t("BACK"))
        );
      case "result":
        return (
          `<h2>${t(state.a === 5 ? "WIN" : "LOSS")}</h2>${portrait(state.a === 5 ? "V" : "D", "A")}
        <p>${t("SCORE", { score: Exam.score(state) })}</p><p>${t("TOTAL", { correct: state.a, total: state.a + state.f })}</p>
        <p>${t("STREAK", { streak: state.best })}</p>` +
          button("again", t("AGAIN"), true) +
          button("menu", t("MENU"))
        );
    }
  }
  let autoAdvance;
  function render() {
    globalThis.clearTimeout(autoAdvance);
    const prevShot = main.dataset.shot;
    const shaking = [...main.classList].find((c) => c.startsWith("shake-"));
    document.documentElement.lang = pref.lang;
    tune();
    const playing = screen === "play";
    const id = state?.line || "";
    const intro = /^0[12]\./.test(id);
    main.dataset.phase = playing ? state.phase : screen;
    main.dataset.shot = playing ? id : "";
    if (playing && state.left != null) main.dataset.left = secondsLeft();
    else delete main.dataset.left;
    main.className =
      id === "A5.08" && playing
        ? "detail"
        : screen === "result" ||
            ["F5.04", "A5.04", "V.10", "F3.09", "F4.05", "F4.06"].includes(id)
          ? "dark"
          : "";
    // La cámara solo tiembla al entrar en el golpe; la clase se quita en
    // `animationend`, así que un render que no cambia de línea la conserva.
    const shake = playing && pref.motion ? shakes[id] : undefined;
    if (shake) {
      if (shaking === shake && prevShot === id) main.classList.add(shake);
      else {
        // Reentrar en la misma línea reinicia la animación desde cero.
        void main.offsetWidth;
        main.classList.add(shake);
      }
    }
    const src = playing
      ? background(id)
      : screen === "result" ||
          screen === "pause" ||
          (screen === "options" && back === "pause")
        ? background(id)
        : title;
    if (scene.getAttribute("src") !== src) scene.src = src;
    const actor = playing ? foreground(id, src) : "";
    scene.parentElement.querySelectorAll(".actor").forEach((el) => el.remove());
    if (actor)
      scene.insertAdjacentHTML(
        "afterend",
        `<img class="actor ${actor}" src="${img(actor)}" alt="">`,
      );
    if (playing && ["RULES", "02.05", "02.06"].includes(id))
      scene.insertAdjacentHTML(
        "afterend",
        '<div class="actor tally">♥ ♥ ♥ ♥ ♥<br>♥ ♥ ♥ ♥ ♥</div>',
      );
    section.className = playing ? "" : "menu";
    nav.innerHTML = "";
    if (playing) {
      const pause = button("pause", t("PAUSE"));
      nav.innerHTML = intro
        ? pause + button("skip", t("SKIP"))
        : /^[VD]\./.test(id)
          ? pause
          : hud("Andrin", 5 - state.f, id === "Q.NO") +
            pause +
            hud("Steiner", 5 - state.a, id === "Q.OK");
    }
    if (playing && !pref.captions && Story[id]?.voice === "FX") {
      const mark =
        id === "Q.OK" ? t("CORRECT") : id === "Q.NO" ? t("INCORRECT") : "";
      section.innerHTML = mark
        ? `<div class="panel"><strong>${mark}</strong></div>`
        : "";
      autoAdvance = setTimeout(() => act("next"), id === "F5.04" ? 1700 : 1100);
      return;
    }
    const content = playing ? (id ? dialogue(id) : exam(state)) : menu();
    section.innerHTML = `<div class="panel">${content}</div>`;
  }
  const ticking = (ignoreHidden = false) =>
    screen === "play" &&
    state?.left != null &&
    state.phase === "question" &&
    (ignoreHidden || !document.hidden);
  // Suma al reloj el tiempo transcurrido desde `mark` si la pregunta está a la vista.
  function lap(ignoreHidden = false) {
    const now = globalThis.performance.now();
    if (ticking(ignoreHidden)) spent += now - mark;
    mark = now;
  }
  function persist() {
    lap();
    lastSave = mark;
    if (!state || screen === "result" || state.phase === "result") return;
    const run = { version: state.version, deck: state.deck, moves };
    if (state.version === 3)
      run.partial = Math.round(Math.min(spent, state.left));
    store("run", run);
  }
  // Tensión musical: solo con reloj y pregunta a la vista; cualquier diálogo la baja a 0.
  function tune() {
    const live =
      screen === "play" && state?.left != null && state.phase === "question";
    Sound.setTension(
      live && !state.line ? 1 - (state.left - spent) / Exam.CLOCK : 0,
    );
  }
  function showClock() {
    tune();
    const el = section.querySelector(".clock");
    if (!el || state?.left == null) return;
    const n = secondsLeft();
    main.dataset.left = n;
    el.textContent = clockText(n);
    el.setAttribute("aria-label", t("CLOCK", { n }));
    el.classList.toggle("low", n < 30);
  }
  function act(action) {
    lap();
    switch (action) {
      case "es":
      case "en":
        pref.lang = action;
        if (screen === "language") screen = "menu";
        break;
      case "new":
        screen = state ? "replace" : "notice";
        break;
      case "confirm":
        screen = "notice";
        break;
      case "start":
      case "again":
        state = Exam.newGame();
        moves = [];
        spent = 0;
        screen = "play";
        break;
      case "sound":
      case "music":
      case "captions":
      case "motion":
        pref[action] = !pref[action];
        if (action === "motion") motionSet = true;
        break;
      case "resume":
        screen = "play";
        break;
      case "options":
        back = screen;
        screen = "options";
        break;
      case "back":
        screen = back;
        break;
      case "menu":
        if (state?.phase === "result") state = null;
        screen = "menu";
        break;
      case "credits":
      case "pause":
        screen = action;
        break;
      default:
        if (screen !== "play") return;
        if (!move(action)) return;
        if (state.phase === "result") screen = "result";
    }
    Sound.configure(pref.music, pref.sound);
    if (pref.sound && action === "start") Sound.playCue("start");
    if (!motionSet) pref.motion = systemMotion();
    if (screen !== "language") saveOptions();
    if (screen === "result") store("run", null);
    if (screen === "play" || screen === "pause") persist();
    render();
  }
  function move(action) {
    // `act` ya sumó el tiempo; una respuesta que llega antes que "expire" gana.
    const ms = Math.round(Math.min(spent, state.left));
    const after = Exam.step(state, action, ms);
    if (after === state) return false;
    state = after;
    moves.push(state.version === 3 ? [action, ms] : action);
    spent = 0;
    if (pref.sound) Sound.playCue(state.line || state.phase);
    return true;
  }
  main.addEventListener("animationend", (e) => {
    if (e.target === scene && e.animationName.startsWith("shake-"))
      main.classList.remove(...Object.values(shakes));
  });
  main.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) act(b.dataset.action ?? Number(b.dataset.choice));
  });
  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape") {
      const exit = {
        play: "pause",
        pause: "resume",
        options: "back",
        credits: "menu",
        notice: "menu",
        replace: "menu",
      };
      if (exit[screen]) act(exit[screen]);
    } else if (screen === "play" && /^[1-4]$/.test(e.key))
      act(Number(e.key) - 1);
    else if (
      ["Enter", " "].includes(e.key) &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      section.querySelector(".primary")?.click();
    }
  });
  render();
  // Un solo intervalo: cuenta, actualiza el reloj, caduca y guarda cada 1000 ms.
  setInterval(() => {
    lap();
    if (!ticking()) return;
    if (spent >= state.left) return act("expire");
    showClock();
    if (mark - lastSave >= 1000) persist();
  }, 250);
  globalThis.addEventListener("pagehide", persist);
  // Restaurar desde bfcache no debe sumar el tiempo congelado.
  globalThis.addEventListener("pageshow", () => {
    mark = globalThis.performance.now();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      lap(true);
      persist();
    } else mark = globalThis.performance.now();
  });
})();
