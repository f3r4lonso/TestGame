// Chalk figures for the board: Figures.for(questionId, lang) -> SVG string or null.
// White and yellow strokes, no text inside; the description lives in aria-label.
// The #chalk-line filter (dusty edges and grain) is defined in index.html.
(() => {
  const W = "#fffcee",
    Y = "#ffe27a";
  const n = (v) => Math.round(v * 10) / 10;
  const yellow = ` stroke="${Y}"`,
    dashed = ' stroke-dasharray="6 6"',
    thin = ' stroke-width="2"';
  const line = (x1, y1, x2, y2, attrs = "") =>
    `<path d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(y2)}"${attrs}/>`;
  const circle = (cx, cy, r, attrs = "") =>
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}"${attrs}/>`;
  // Arrowhead at (x2, y2), pointing away from (x1, y1).
  const head = (x1, y1, x2, y2, color) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      p = (d) => `${n(x2 - 9 * Math.cos(a + d))} ${n(y2 - 9 * Math.sin(a + d))}`;
    return `<path d="M${p(0.5)} L${n(x2)} ${n(y2)} L${p(-0.5)}"${color}/>`;
  };
  const arrow = (x1, y1, x2, y2, { color = yellow, dash = "", both = false } = {}) =>
    line(x1, y1, x2, y2, color + dash) +
    head(x1, y1, x2, y2, color) +
    (both ? head(x2, y2, x1, y1, color) : "");
  // Measurement: yellow line with small ticks at both ends.
  const dim = (x1, y1, x2, y2, dash = "") => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      dx = 6 * Math.sin(a),
      dy = -6 * Math.cos(a);
    return (
      line(x1, y1, x2, y2, yellow + dash) +
      line(x1 - dx, y1 - dy, x1 + dx, y1 + dy, yellow) +
      line(x2 - dx, y2 - dy, x2 + dx, y2 + dy, yellow)
    );
  };
  // Hand-bell centred at cx; `top` is the knob, `s` the scale.
  const bell = (cx, top, s = 1, ringing = true) =>
    `<g transform="translate(${cx} ${top}) scale(${s})">` +
    circle(0, 0, 4) +
    '<path d="M0 4 Q-18 8 -20 46 L20 46 Q18 8 0 4"/>' +
    line(-26, 46, 26, 46) +
    circle(0, 53, 5, yellow) +
    (ringing
      ? `<path d="M-32 14 Q-40 28 -32 42"${yellow}/><path d="M32 14 Q40 28 32 42"${yellow}/>`
      : "") +
    "</g>";
  const person = (x, ground, s = 1, attrs = "") =>
    `<g transform="translate(${x} ${ground}) scale(${s})"${attrs}>` +
    circle(0, -50, 8) +
    line(0, -42, 0, -18) +
    line(0, -18, -8, 0) +
    line(0, -18, 8, 0) +
    line(-11, -32, 11, -32) +
    "</g>";
  // Hand at angle a (degrees from 12, clockwise).
  const hand = (cx, cy, a, len, attrs) => {
    const r = (a * Math.PI) / 180;
    return line(cx, cy, cx + len * Math.sin(r), cy - len * Math.cos(r), attrs);
  };
  const clockFace = (cx, cy, r, h, m) => {
    let ticks = "";
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        k = i % 3 ? 0.88 : 0.8;
      ticks += line(
        cx + r * k * Math.sin(a),
        cy - r * k * Math.cos(a),
        cx + r * 0.97 * Math.sin(a),
        cy - r * 0.97 * Math.cos(a),
        i % 3 ? thin : "",
      );
    }
    return (
      circle(cx, cy, r) +
      ticks +
      hand(cx, cy, (h + m / 60) * 30, r * 0.5, ' stroke-width="5"') +
      hand(cx, cy, m * 6, r * 0.78, yellow) +
      circle(cx, cy, 3, ` fill="${W}"`)
    );
  };
  // Bulb in a wire, drawn as a circuit symbol (circle with a filament).
  const bulb = (cx, cy) =>
    circle(cx, cy, 13) +
    `<path d="M${cx - 8} ${cy + 3} l4 -7 l4 7 l4 -7 l4 7"${thin}/>`;
  const flake = (x, y) =>
    line(x - 4, y, x + 4, y, thin) +
    line(x - 2, y - 3.5, x + 2, y + 3.5, thin) +
    line(x - 2, y + 3.5, x + 2, y - 3.5, thin);

  const art = {
    // Pupitre visto desde arriba, con largo y ancho marcados.
    "M1-3": () =>
      '<rect x="40" y="38" width="150" height="84" rx="3"/>' +
      line(56, 50, 110, 50, thin) +
      circle(172, 52, 5, thin) +
      dim(40, 22, 190, 22) +
      dim(208, 38, 208, 122),
    // Cuadrado y rectángulo de igual perímetro; el ancho es la incógnita.
    "M3-3": () =>
      '<rect x="18" y="36" width="66" height="66"/>' +
      line(51, 31, 51, 41, yellow) +
      line(51, 97, 51, 107, yellow) +
      line(13, 69, 23, 69, yellow) +
      line(79, 69, 89, 69, yellow) +
      line(98, 63, 116, 63, yellow) +
      line(98, 73, 116, 73, yellow) +
      '<rect x="128" y="43" width="88" height="52"/>' +
      dim(128, 112, 216, 112) +
      dim(230, 43, 230, 95, ' stroke-dasharray="3 5"'),
    // Campana del recreo y reloj a las 10:48.
    "M1-4": () => bell(58, 30) + clockFace(158, 70, 52, 10, 48),
    // Campana y línea de tiempo: cuatro campanadas y lo que sigue.
    "M3-1": () => {
      let s = bell(36, 34, 0.8) + line(74, 88, 160, 88);
      // Cada campanada: punto en la línea y dos ondas encima.
      for (const x of [84, 106, 128, 150])
        s +=
          circle(x, 88, 4, yellow + ` fill="${Y}"`) +
          `<path d="M${x - 6} 77 Q${x} 71 ${x + 6} 77"${yellow + thin}/>` +
          `<path d="M${x - 9} 69 Q${x} 61 ${x + 9} 69"${yellow + thin}/>`;
      return (
        s +
        `<path d="M84 104 Q84 112 100 112 L110 112 Q117 112 117 119 Q117 112 124 112 L134 112 Q150 112 150 104"${thin}/>` +
        arrow(160, 88, 228, 88, { dash: ' stroke-dasharray="2 7"' })
      );
    },
    // Cinta sobre una regla, con tijeras y cortes de trozos iguales.
    "M2-4": () => {
      let ticks = "";
      for (let i = 0; i <= 20; i++) {
        const x = 15 + i * 10.5;
        ticks += line(x, 104, x, i % 5 ? 109 : 114, i % 5 ? ' stroke-width="1.5"' : thin);
      }
      return (
        '<path d="M15 58 Q68 52 120 58 T225 58"/>' +
        '<path d="M15 80 Q68 74 120 80 T225 80"/>' +
        line(15, 58, 15, 80) +
        line(225, 58, 225, 80) +
        line(15, 104, 225, 104) +
        ticks +
        [46.5, 78, 109.5].map((x) => line(x, 48, x, 90, yellow + dashed)).join("") +
        // Tijeras abiertas: hojas cruzadas en el eje, puntas a ambos lados de la cinta.
        line(169, 50, 128, 84, ' stroke-width="4"') +
        line(169, 92, 128, 54, ' stroke-width="4"') +
        circle(149, 69, 2.5, ` fill="${W}"`) +
        circle(175, 45, 7) +
        circle(175, 97, 7)
      );
    },
    // Circuito de un solo camino: pila, una bombilla y otra fuera del casquillo.
    "P2-3": () =>
      line(25, 34, 87, 34) +
      bulb(100, 34) +
      line(113, 34, 175, 34) +
      line(175, 34, 175, 62) +
      line(175, 94, 175, 122) +
      circle(175, 64, 2.5, yellow + ` fill="${Y}"`) +
      circle(175, 92, 2.5, yellow + ` fill="${Y}"`) +
      line(175, 122, 25, 122) +
      line(25, 122, 25, 84) +
      line(25, 74, 25, 34) +
      line(11, 74, 39, 74) +
      line(18, 84, 32, 84, ' stroke-width="5"') +
      arrow(184, 82, 204, 64) +
      circle(218, 46, 12) +
      `<path d="M212 57 L212 70 L224 70 L224 57"${thin}/>` +
      line(212, 64, 224, 64, thin) +
      `<path d="M213 49 l3 -6 l2 6 l2 -6 l3 6"${thin}/>`,
    // Dos péndulos de la misma barra: cuerda larga y cuerda corta.
    "P2-4": () => {
      // Arco de vaivén bajo la bola, con flecha en los dos extremos.
      const swing = (x, len) => {
        const r = len + 24,
          at = (a) => [x + r * Math.sin(a), 16 + r * Math.cos(a)],
          [x1, y1] = at(-0.42),
          [x2, y2] = at(0.42);
        return (
          `<path d="M${n(x1)} ${n(y1)} A${r} ${r} 0 0 0 ${n(x2)} ${n(y2)}"${yellow + ' stroke-dasharray="5 6"'}/>` +
          head(...at(-0.3), x1, y1, yellow) +
          head(...at(0.3), x2, y2, yellow) +
          line(x, 16, x, 16 + len) +
          circle(x, 16 + len + 9, 9, ` fill="${W}"`)
        );
      };
      let hatch = "";
      for (let x = 34; x <= 206; x += 12) hatch += line(x, 16, x + 7, 7, thin);
      return line(28, 16, 212, 16) + hatch + swing(78, 88) + swing(168, 44);
    },
    // Balancín: niño a distancia marcada; otro más grande, sin saber dónde.
    "P3-2": () =>
      line(8, 118, 232, 118) +
      '<path d="M106 118 L120 96 L134 118 Z"/>' +
      line(18, 93, 222, 93, ' stroke-width="5"') +
      person(34, 89, 0.85) +
      // El más grande flota sobre su lado: aún no se sabe dónde sentarlo.
      person(178, 78, 1.1) +
      dim(34, 131, 120, 131) +
      // Llave punteada sobre toda la mitad derecha: su longitud no mide nada.
      `<path d="M124 126 Q124 138 140 138 L176 138 Q184 138 184 144 Q184 138 192 138 L206 138 Q222 138 222 126"${thin} stroke-dasharray="3 6"/>`,
    // Pelota por una rampa y luego por el suelo, cada vez más lenta.
    "P1-4": () => {
      let hatch = "";
      for (let x = 20; x <= 228; x += 13) hatch += line(x, 112, x - 7, 121, thin);
      return (
        '<path d="M15 40 L15 110 L95 110 Z"/>' +
        line(15, 110, 230, 110) +
        hatch +
        circle(31, 41, 8, ` fill="${W}"`) +
        `<path d="M44 46 Q74 74 92 96 Q100 104 118 104 L196 104"${yellow + ' stroke-dasharray="3 7"'}/>` +
        [118, 152, 178, 196].map((x) => circle(x, 101, 8, thin + ' stroke-dasharray="4 4"')).join("") +
        circle(208, 101, 8)
      );
    },
    // Grito hacia la pared de roca: el sonido va y vuelve.
    "P3-1": () => {
      let hatch = "";
      for (let y = 34; y <= 112; y += 13) hatch += line(204, y, 216, y - 8, thin);
      return (
        line(6, 124, 190, 124) +
        '<path d="M190 124 L196 102 L188 82 L198 60 L192 40 L202 20 L236 20 L236 124 Z"/>' +
        hatch +
        person(30, 124) +
        `<path d="M44 64 Q50 74 44 84"${thin}/><path d="M52 58 Q61 74 52 90"${thin}/>` +
        arrow(66, 62, 178, 62) +
        arrow(178, 86, 66, 86, { dash: dashed })
      );
    },
    // Embudo con papel de filtro sobre un vaso; la mezcla cae desde arriba.
    "C1-4": () =>
      '<path d="M92 34 L168 34 L136 76 L136 94 L124 94 L124 76 Z"/>' +
      `<path d="M101 38 L159 38 L130 72 Z"${yellow}/>` +
      line(130, 38, 130, 72, yellow + thin) +
      '<path d="M98 100 L98 128 Q98 132 102 132 L158 132 Q162 132 162 128 L162 100"/>' +
      `<path d="M102 120 Q116 116 130 120 T158 120"${thin}/>` +
      `<path d="M130 99 q-3 5 0 7 q3 -2 0 -7"${yellow}/>` +
      `<path d="M130 109 q-2 4 0 5 q2 -1 0 -5"${yellow}/>` +
      // Vaso inclinado que vierte la mezcla.
      '<g transform="translate(50 42) rotate(48)">' +
      '<path d="M-14 -24 L-10 20 Q-10 24 -6 24 L6 24 Q10 24 10 20 L14 -24"/>' +
      line(-18, -24, -14, -24) +
      line(14, -24, 18, -24) +
      "</g>" +
      `<path d="M73 32 Q96 24 108 36 Q114 42 114 48"${thin}/>`,
    // Una molécula de CO2 entre paréntesis y cuatro marcas de conteo.
    "C3-3": () =>
      `<path d="M24 40 Q8 70 24 100"/><path d="M180 40 Q196 70 180 100"/>` +
      circle(54, 70, 19) +
      circle(150, 70, 19) +
      circle(102, 70, 14, yellow + ' stroke-width="4"') +
      circle(102, 70, 5, yellow + ` fill="${Y}"`) +
      line(73, 65, 87, 65) +
      line(73, 75, 87, 75) +
      line(117, 65, 131, 65) +
      line(117, 75, 131, 75) +
      [202, 211, 220, 229].map((x) => line(x, 52, x, 88, yellow)).join(""),
    // Montaña: una ladera al sol, la otra en sombra; nieva igual en ambas.
    "N3-3": () => {
      let shade = "";
      // Sombra: rayas dentro de la ladera derecha, bajo la nieve.
      for (let i = 0; i < 5; i++) {
        const y = 78 + i * 10;
        shade += line(126 + (y - 30) * 0.25, y, 116 + (y - 30) * 1.065, y, ' stroke-width="2.2" stroke-opacity="0.7"');
      }
      let rays = "";
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        rays += line(30 + 15 * Math.cos(a), 28 + 15 * Math.sin(a), 30 + 21 * Math.cos(a), 28 + 21 * Math.sin(a), yellow + thin);
      }
      return (
        line(10, 122, 230, 122) +
        '<path d="M22 122 L120 30 L218 122"/>' +
        '<path d="M88 60 L96 68 L104 60 L112 70 L120 62 L128 70 L136 60 L144 68 L152 60"/>' +
        shade +
        circle(30, 28, 10, yellow) +
        rays +
        arrow(46, 44, 70, 64) +
        arrow(42, 60, 58, 80) +
        flake(84, 22) +
        flake(160, 18) +
        flake(190, 44) +
        flake(64, 40)
      );
    },
  };
  const labels = {
    "M1-3": [
      "Chalk drawing of a rectangular desk seen from above, with its length and width marked.",
      "Dibujo a tiza de un pupitre rectangular visto desde arriba, con el largo y el ancho marcados.",
    ],
    "M3-3": [
      "A square and a rectangle with an equals sign between them; the rectangle's length is marked and its width is unknown.",
      "Un cuadrado y un rectángulo con un signo igual entre ellos; el largo del rectángulo está marcado y el ancho es desconocido.",
    ],
    "M1-4": [
      "A ringing school bell next to a clock showing 10:48.",
      "Una campana del colegio sonando junto a un reloj que marca las 10:48.",
    ],
    "M3-1": [
      "A bell and a timeline with four strikes; a brace spans from the first strike to the fourth, and the line goes on.",
      "Una campana y una línea de tiempo con cuatro campanadas; una llave abarca de la primera a la cuarta y la línea sigue.",
    ],
    "M2-4": [
      "A ribbon over a measuring tape, with scissors and dashed lines where equal pieces are cut.",
      "Una cinta sobre una regla, con unas tijeras y líneas discontinuas donde se cortan trozos iguales.",
    ],
    "P2-3": [
      "A single-loop circuit with a battery and two bulbs; one bulb has been taken out of its socket.",
      "Un circuito de un solo camino con una pila y dos bombillas; una bombilla está fuera de su casquillo.",
    ],
    "P2-4": [
      "Two pendulums swinging from the same bar, one with a long string and one with a short string.",
      "Dos péndulos que oscilan colgados de la misma barra, uno con cuerda larga y otro con cuerda corta.",
    ],
    "P3-2": [
      "A balanced seesaw: a child sits at a marked distance on one side; a bigger child waits over the other side, position unknown.",
      "Un balancín equilibrado: un niño sentado a una distancia marcada de un lado; otro más grande espera sobre el otro lado, sin saber dónde.",
    ],
    "P1-4": [
      "A ball rolls down a ramp and along a flat floor, its positions getting closer together.",
      "Una pelota baja por una rampa y rueda por el suelo plano, con posiciones cada vez más juntas.",
    ],
    "P3-1": [
      "A person shouts toward a rock wall; one arrow goes to the wall and a dashed arrow comes back as an echo.",
      "Una persona grita hacia una pared de roca; una flecha va hasta la pared y otra discontinua vuelve como eco.",
    ],
    "C1-4": [
      "A mixture is poured into a funnel lined with filter paper, dripping into a beaker.",
      "Una mezcla se vierte en un embudo con papel de filtro y gotea en un vaso.",
    ],
    "C3-3": [
      "One carbon dioxide molecule, a carbon atom between two oxygen atoms, in brackets next to four tally marks.",
      "Una molécula de dióxido de carbono, un átomo de carbono entre dos de oxígeno, entre paréntesis junto a cuatro marcas de conteo.",
    ],
    "N3-3": [
      "A snowy mountain with two slopes: the sun shines on one slope while the other is in shade; snow falls on both.",
      "Una montaña nevada con dos laderas: el sol da en una y la otra queda en sombra; nieva en ambas.",
    ],
  };
  globalThis.Figures = {
    for(id, lang = globalThis.document?.documentElement.lang) {
      if (!Object.hasOwn(art, id)) return null;
      const label = labels[id][lang === "es" ? 1 : 0];
      return (
        `<div class="figure"><svg viewBox="0 0 240 140" role="img" aria-label="${label}">` +
        `<g filter="url(#chalk-line)" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">` +
        art[id]() +
        "</g></svg></div>"
      );
    },
  };
})();
