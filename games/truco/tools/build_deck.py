#!/usr/bin/env python3
"""
Genera la baraja española pixel art para el juego de Truco.

Origen del arte:
  "Baraja española completa" de Basquetteur, a partir del trabajo de
  Germarquezm (Wikimedia Commons).
  Licencia: CC BY-SA 3.0
  https://commons.wikimedia.org/wiki/File:Baraja_espa%C3%B1ola_completa.png

Esta adaptación (recorte + pixelado) se distribuye bajo la misma
licencia CC BY-SA 3.0. Ver assets/CREDITS.md.

Uso:
  python tools/build_deck.py

Salida:
  assets/cards/pixel-wikimedia/      73x113 px (1x)
  assets/cards/pixel-wikimedia@4x/   292x452 px (4x, nearest)
  assets/cards/pixel-wikimedia/deck.png  spritesheet 12x4
  data/deck.json
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

# --- Configuración ---------------------------------------------------------

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "_src" / "baraja_completa.png"
OUT_1X = ROOT / "assets" / "cards" / "pixel-wikimedia"
OUT_4X = ROOT / "assets" / "cards" / "pixel-wikimedia@4x"
DATA = ROOT / "data" / "deck.json"

CELL_W, CELL_H = 208, 319
COLS, ROWS = 12, 5
TARGET = (73, 113)  # misma resolución que el pack de jcanabal
COLORS = 32
SCALE = 4

SUITS = ["oros", "copas", "espadas", "bastos"]
RANKS = list(range(1, 13))  # 1..12 (8 y 9 solo existen en la baraja de 48)

# En Truco la baraja es de 40: se excluyen 8 y 9.
TRUCO_RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]

# Fuerza relativa en Truco (14 = más fuerte). Las parejas comparten valor.
# 1 espadas > 1 bastos > 7 espadas > 7 oros > 3 > 2 >
# 1 oros = 1 copas > 12 > 11 > 10 > 7 copas = 7 bastos > 6 > 5 > 4
TRUCO_RANK = {
    ("espadas", 1): 14,
    ("bastos", 1): 13,
    ("espadas", 7): 12,
    ("oros", 7): 11,
    **{(s, 3): 10 for s in SUITS},
    **{(s, 2): 9 for s in SUITS},
    ("oros", 1): 8,
    ("copas", 1): 8,
    **{(s, 12): 7 for s in SUITS},
    **{(s, 11): 6 for s in SUITS},
    **{(s, 10): 5 for s in SUITS},
    ("copas", 7): 4,
    ("bastos", 7): 4,
    **{(s, 6): 3 for s in SUITS},
    **{(s, 5): 2 for s in SUITS},
    **{(s, 4): 1 for s in SUITS},
}

RANK_NAME = {1: "As", 10: "Sota", 11: "Caballo", 12: "Rey"}


def envido_value(rank: int) -> int:
    """Valor de la carta para el envido: 1-7 valen su número, figuras 0."""
    return rank if 1 <= rank <= 7 else 0


def pixelate(card: Image.Image) -> Image.Image:
    small = card.resize(TARGET, Image.LANCZOS)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 127 else 0)
    rgb = small.convert("RGB")
    quantized = rgb.quantize(
        colors=COLORS, method=Image.MEDIANCUT, dither=Image.NONE
    ).convert("RGB")
    out = quantized.convert("RGBA")
    out.putalpha(alpha)
    return out


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"No encuentro el origen: {SRC}")

    OUT_1X.mkdir(parents=True, exist_ok=True)
    OUT_4X.mkdir(parents=True, exist_ok=True)
    DATA.parent.mkdir(parents=True, exist_ok=True)

    src = Image.open(SRC).convert("RGBA")
    if src.size != (CELL_W * COLS, CELL_H * ROWS):
        raise SystemExit(
            f"Tamaño inesperado {src.size}; se esperaba "
            f"{(CELL_W * COLS, CELL_H * ROWS)}"
        )

    def crop(row: int, col: int) -> Image.Image:
        box = (col * CELL_W, row * CELL_H, (col + 1) * CELL_W, (row + 1) * CELL_H)
        return src.crop(box)

    cards = []
    sheet_1x = Image.new("RGBA", (TARGET[0] * COLS, TARGET[1] * 4), (0, 0, 0, 0))

    for row, suit in enumerate(SUITS):
        for col, rank in enumerate(RANKS):
            card_id = f"{suit}_{rank:02d}"
            art = pixelate(crop(row, col))
            art.save(OUT_1X / f"{card_id}.png", optimize=True)
            art.resize(
                (TARGET[0] * SCALE, TARGET[1] * SCALE), Image.NEAREST
            ).save(OUT_4X / f"{card_id}.png", optimize=True)
            sheet_1x.alpha_composite(art, (col * TARGET[0], row * TARGET[1]))

            cards.append(
                {
                    "id": card_id,
                    "suit": suit,
                    "rank": rank,
                    "rankName": RANK_NAME.get(rank, str(rank)),
                    "label": f"{RANK_NAME.get(rank, rank)} de {suit}",
                    "image": f"cards/pixel-wikimedia/{card_id}.png",
                    "image4x": f"cards/pixel-wikimedia@4x/{card_id}.png",
                    "inTrucoDeck": rank in TRUCO_RANKS,
                    "trucoRank": TRUCO_RANK.get((suit, rank), 0),
                    "envido": envido_value(rank),
                }
            )

    # Reverso (fila 5, columna 2 -> índice 1) y carta en blanco (columna 1).
    back = pixelate(crop(4, 1))
    back.save(OUT_1X / "back.png", optimize=True)
    back.resize(
        (TARGET[0] * SCALE, TARGET[1] * SCALE), Image.NEAREST
    ).save(OUT_4X / "back.png", optimize=True)

    blank = pixelate(crop(4, 0))
    blank.save(OUT_1X / "blank.png", optimize=True)
    blank.resize(
        (TARGET[0] * SCALE, TARGET[1] * SCALE), Image.NEAREST
    ).save(OUT_4X / "blank.png", optimize=True)

    sheet_1x.save(OUT_1X / "deck.png", optimize=True)

    deck = {
        "name": "Baraja española 40/48 — pixel art",
        "source": {
            "title": "Baraja española completa",
            "authors": ["Basquetteur", "Germarquezm"],
            "via": "Wikimedia Commons",
            "license": "CC BY-SA 3.0",
            "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
            "url": "https://commons.wikimedia.org/wiki/File:Baraja_espa%C3%B1ola_completa.png",
            "modifications": "Recorte de la hoja original y reducción a 73x113 px con paleta de 32 colores.",
        },
        "suits": SUITS,
        "ranks": RANKS,
        "trucoRanks": TRUCO_RANKS,
        "cardSize": list(TARGET),
        "spriteSheet": "cards/pixel-wikimedia/deck.png",
        "spriteSheetColumns": COLS,
        "back": "cards/pixel-wikimedia/back.png",
        "cards": cards,
    }
    DATA.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"OK: {len(cards)} cartas + reverso + blanca")
    print(f"1x -> {OUT_1X}")
    print(f"4x -> {OUT_4X}")
    print(f"datos -> {DATA}")


if __name__ == "__main__":
    main()
