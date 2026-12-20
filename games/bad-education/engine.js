globalThis.Exam = (() => {
  const CLOCK = 120000;
  const scene = (name) =>
    Object.keys(Story).filter((id) => id.startsWith(name + "."));
  const bank = (version) =>
    version === 1 ? globalThis.LegacyQuestions : Questions;
  const subjects = (version) => (version === 1 ? "MPC" : "MPCN");
  function groupAt(version, start, i) {
    const cycle = subjects(version);
    return cycle[(start + i) % cycle.length] + "112233333"[i];
  }
  function validDeck(version, deck) {
    if (
      ![1, 2, 3].includes(version) ||
      !Array.isArray(deck) ||
      deck.length !== 9 ||
      new Set(deck).size !== 9
    )
      return false;
    const start = subjects(version).indexOf(deck[0]?.[0]);
    return (
      start >= 0 &&
      deck.every(
        (k, i) =>
          typeof k === "string" &&
          k.startsWith(groupAt(version, start, i)) &&
          Object.hasOwn(bank(version), k),
      )
    );
  }
  function newGame(random = Math.random) {
    const start = Math.floor(random() * 4);
    const deck = [];
    for (let i = 0; i < 9; i++) {
      const group = groupAt(2, start, i);
      const candidates = Object.keys(Questions).filter(
        (k) => k.startsWith(group) && !deck.includes(k),
      );
      deck.push(candidates[Math.floor(random() * candidates.length)]);
    }
    return advance({
      version: 3,
      left: CLOCK,
      deck,
      a: 0,
      f: 0,
      best: 0,
      streak: 0,
      bonus: 0,
      choice: null,
      queue: [...scene("01"), ...scene("02"), "RULES", "turn"],
    });
  }
  function advance(s) {
    const [id, ...queue] = s.queue;
    if (id === "turn") {
      const n = s.a + s.f;
      return advance({
        ...s,
        choice: null,
        queue:
          n < subjects(s.version).length
            ? ["Q." + s.deck[n][0], "question"]
            : ["question"],
      });
    }
    if (!Story[id] && !["question", "correction", "result"].includes(id))
      throw Error("Invalid scene");
    return {
      ...s,
      queue,
      phase: Story[id] ? "story" : id,
      line: Story[id] ? id : null,
    };
  }
  function step(s, action, elapsedMs = 0) {
    if (action === "skip" && /^0[12]\./.test(s.line))
      return advance({ ...s, queue: ["RULES", "turn"] });
    if (action === "next" && ["story", "correction"].includes(s.phase))
      return advance(s);
    if (s.phase !== "question") return s;
    // Reloj: solo en v3 y solo mientras la pregunta está a la vista.
    if (
      s.version === 3 &&
      (action === "expire" || [0, 1, 2, 3].includes(action))
    ) {
      const left = Math.max(0, s.left - Math.max(0, Number(elapsedMs) || 0));
      if (action === "expire" || left <= 0)
        return advance({
          ...s,
          left: 0,
          timedOut: true,
          choice: null,
          queue: [...scene("TO"), ...scene("D"), "result"],
        });
      s = { ...s, left };
    }
    if (![0, 1, 2, 3].includes(action)) return s;
    const ok = bank(s.version)[s.deck[s.a + s.f]].key === action;
    const a = s.a + Number(ok),
      f = s.f + Number(!ok),
      streak = ok ? s.streak + 1 : 0;
    const queue = ok
      ? ["Q.OK", ...scene("A" + a)]
      : ["Q.NO", ...scene("F" + f), "correction"];
    if (a === 5 || f === 5) queue.push(...scene(a === 5 ? "V" : "D"), "result");
    else queue.push("turn");
    return advance({
      ...s,
      choice: action,
      a,
      f,
      streak,
      best: Math.max(s.best, streak),
      bonus: s.bonus + (streak > 1 ? 10 : 0),
      queue,
    });
  }
  function score(s) {
    return 100 * s.a + s.bonus + (s.a === 5 ? 25 * (5 - s.f) : 0);
  }
  return { newGame, step, score, bank, validDeck, CLOCK };
})();
