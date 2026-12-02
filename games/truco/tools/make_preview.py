#!/usr/bin/env python3
"""Genera preview.html a partir de data/deck.json (sin dependencias web)."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "deck.json"
OUT = ROOT / "preview.html"

TEMPLATE = r"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Baraja española — Truco</title>
<style>
  :root{
    --bg:#0d1117; --panel:#161b22; --ink:#e6edf3; --muted:#8b949e;
    --gold:#e3b341; --red:#c9443a; --green:#2e7d32; --line:#30363d;
  }
  *{box-sizing:border-box}
  body{margin:0;background:radial-gradient(1200px 600px at 50% -10%,#1b2431 0%,var(--bg) 55%);
       color:var(--ink);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  header{padding:32px 24px 12px;text-align:center}
  h1{margin:0;font-size:clamp(22px,4vw,38px);letter-spacing:.5px}
  h1 span{color:var(--gold)}
  .sub{color:var(--muted);margin:8px 0 0;font-size:14px}
  .stats{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;margin-top:18px;font-size:13px;color:var(--muted)}
  .stats b{color:var(--ink)}
  .controls{position:sticky;top:0;z-index:5;background:rgba(13,17,23,.92);
            backdrop-filter:blur(8px);border-bottom:1px solid var(--line);
            display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:12px}
  button{background:var(--panel);color:var(--ink);border:1px solid var(--line);
         border-radius:8px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}
  button:hover{border-color:var(--gold)}
  button.on{background:var(--gold);color:#111;border-color:var(--gold);font-weight:700}
  main{max-width:1180px;margin:0 auto;padding:24px}
  section{margin:28px 0 40px}
  h2{font-size:16px;text-transform:uppercase;letter-spacing:2px;color:var(--gold);
     border-bottom:1px solid var(--line);padding-bottom:8px;margin:0 0 16px}
  .grid{display:flex;flex-wrap:wrap;gap:14px}
  figure{margin:0;width:92px;text-align:center}
  figure img{width:100%;image-rendering:pixelated;border-radius:6px;
             box-shadow:0 6px 18px rgba(0,0,0,.45);transition:transform .12s ease}
  figure:hover img{transform:translateY(-4px) scale(1.06)}
  figcaption{font-size:11px;color:var(--muted);margin-top:6px;line-height:1.2}
  .tag{display:inline-block;margin-top:3px;font-size:10px;padding:1px 5px;border-radius:4px;
       background:#21262d;color:var(--gold)}
  .rank-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}
  .rank{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 12px;
        font-size:13px;display:flex;justify-content:space-between;gap:8px}
  .rank b{color:var(--gold)}
  footer{max-width:1180px;margin:0 auto;padding:24px;border-top:1px solid var(--line);
         color:var(--muted);font-size:12px;line-height:1.7}
  footer a{color:var(--gold)}
  .note{background:var(--panel);border:1px solid var(--line);border-left:3px solid var(--gold);
        border-radius:8px;padding:12px 16px;color:var(--muted);font-size:13px;line-height:1.6}
</style>
</head>
<body>
<header>
  <h1>Baraja española <span>· Truco</span></h1>
  <p class="sub">Pixel art generado desde los originales de Wikimedia · CC BY-SA 3.0</p>
  <div class="stats">
    <div><b id="n-all">0</b> cartas</div>
    <div><b>73×113</b> px</div>
    <div><b>32</b> colores</div>
    <div><b id="n-truco">0</b> en la baraja de Truco</div>
  </div>
</header>

<div class="controls">
  <button data-suit="all" class="on">Todos</button>
  <button data-suit="oros">Oros</button>
  <button data-suit="copas">Copas</button>
  <button data-suit="espadas">Espadas</button>
  <button data-suit="bastos">Bastos</button>
  <button id="only-truco">Solo 40 de Truco</button>
</div>

<main>
  <section>
    <h2>Cartas</h2>
    <div class="grid" id="grid"></div>
  </section>

  <section>
    <h2>Orden de fuerza en Truco</h2>
    <div class="rank-list" id="ranks"></div>
  </section>

  <section>
    <h2>Nota</h2>
    <p class="note">
      Esta es la baraja <b>pixel-wikimedia</b> (CC BY-SA 3.0). La baraja de
      <b>jcanabal</b> se importa aparte con <code>tools/import_jcanabal.py</code>
      cuando descargues su ZIP desde itch.io.
    </p>
  </section>
</main>

<footer>
  <p><b>Arte:</b> «Baraja española completa» de Basquetteur, a partir del trabajo de
  Germarquezm (Wikimedia Commons). Licencia
  <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.
  Modificaciones: recorte y pixelado a 73×113 px, paleta de 32 colores.</p>
  <p><b>Baraja jcanabal:</b> «Spanish Deck - Pixel Art» de
  <a href="https://jcanabal.itch.io/spanish-deck-pixel-art">jcanabal</a>.
  Crédito obligatorio en proyectos comerciales.</p>
</footer>

<script>
const DECK = __DATA__;
const SUITS = ["oros","copas","espadas","bastos"];
const SUIT_LABEL = {oros:"Oros", copas:"Copas", espadas:"Espadas", bastos:"Bastos"};
const RANK_LABEL = {1:"As",10:"Sota",11:"Caballo",12:"Rey"};

const grid = document.getElementById("grid");
const ranksEl = document.getElementById("ranks");
let suitFilter = "all";
let onlyTruco = false;

function labelFor(c){
  const r = RANK_LABEL[c.rank] || c.rank;
  return `${r} de ${c.suit}`;
}

function render(){
  grid.innerHTML = "";
  const visible = DECK.cards.filter(c =>
    (suitFilter === "all" || c.suit === suitFilter) &&
    (!onlyTruco || c.inTrucoDeck)
  );
  for(const c of visible){
    const fig = document.createElement("figure");
    fig.innerHTML = `<img loading="lazy" src="assets/${c.image}" alt="${labelFor(c)}">
      <figcaption>${labelFor(c)}<br><span class="tag">Truco: ${c.trucoRank || "—"}</span></figcaption>`;
    grid.appendChild(fig);
  }
  document.getElementById("n-all").textContent = DECK.cards.length;
  document.getElementById("n-truco").textContent = DECK.cards.filter(c=>c.inTrucoDeck).length;
}

function renderRanks(){
  const groups = {};
  for(const c of DECK.cards){
    if(!c.inTrucoDeck || !c.trucoRank) continue;
    (groups[c.trucoRank] ||= []).push(labelFor(c));
  }
  const keys = Object.keys(groups).map(Number).sort((a,b)=>b-a);
  ranksEl.innerHTML = keys.map(k =>
    `<div class="rank"><span>${groups[k].join(" / ")}</span><b>${k}</b></div>`
  ).join("");
}

document.querySelectorAll("[data-suit]").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll("[data-suit]").forEach(b=>b.classList.remove("on"));
    btn.classList.add("on");
    suitFilter = btn.dataset.suit;
    render();
  });
});
document.getElementById("only-truco").addEventListener("click",e=>{
  onlyTruco = !onlyTruco;
  e.currentTarget.classList.toggle("on", onlyTruco);
  render();
});

render();
renderRanks();
</script>
</body>
</html>
"""


def main() -> None:
    deck = json.loads(DATA.read_text(encoding="utf-8"))
    html = TEMPLATE.replace("__DATA__", json.dumps(deck, ensure_ascii=False))
    OUT.write_text(html, encoding="utf-8")
    print(f"OK -> {OUT}")


if __name__ == "__main__":
    main()
