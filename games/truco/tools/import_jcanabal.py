#!/usr/bin/env python3
"""
Importa el pack "Spanish Deck - Pixel Art" de jcanabal.

El pack es gratis, pero hay que descargarlo manualmente desde itch.io:
  https://jcanabal.itch.io/spanish-deck-pixel-art

Uso:
  python tools/import_jcanabal.py [ruta/al/zip]

Por defecto busca assets/_src/jcanabal_free.zip.
Descomprime en assets/cards/jcanabal/_raw y renombra las cartas a
{palo}_{rango:02d}.png. Los archivos que no pueda identificar los reporta.
"""

from __future__ import annotations

import argparse
import re
import shutil
import unicodedata
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ZIP = ROOT / "assets" / "_src" / "jcanabal_free.zip"
OUT = ROOT / "assets" / "cards" / "jcanabal"
RAW = OUT / "_raw"

SUIT_WORDS = {
    "oros": ("oro", "oros", "coin", "coins"),
    "copas": ("copa", "copas", "cup", "cups"),
    "espadas": ("espada", "espadas", "sword", "swords"),
    "bastos": ("basto", "bastos", "club", "clubs"),
}
RANK_WORDS = {
    "as": 1,
    "ace": 1,
    "sota": 10,
    "jack": 10,
    "caballo": 11,
    "knight": 11,
    "rey": 12,
    "king": 12,
}
BACK_WORDS = ("back", "reverso", "dorso", "reverse")


def normalize(name: str) -> str:
    name = unicodedata.normalize("NFKD", name)
    name = name.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", " ", name.lower()).strip()


def identify(path: Path) -> tuple[str | None, int | None]:
    text = normalize(path.stem)
    tokens = text.split()

    suit = None
    for candidate, words in SUIT_WORDS.items():
        if any(w in tokens or w in text for w in words):
            suit = candidate
            break

    rank = None
    for word, value in RANK_WORDS.items():
        if word in tokens:
            rank = value
            break
    if rank is None:
        for token in tokens:
            if token.isdigit():
                n = int(token)
                if 1 <= n <= 12:
                    rank = n
                    break

    return suit, rank


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", nargs="?", type=Path, default=DEFAULT_ZIP)
    parser.add_argument("--list", action="store_true", help="solo listar, sin copiar")
    args = parser.parse_args()

    zip_path: Path = args.zip
    if not zip_path.is_absolute():
        zip_path = (Path.cwd() / zip_path).resolve()
    if not zip_path.exists():
        raise SystemExit(
            f"No encuentro {zip_path}.\n"
            "Descarga el pack en https://jcanabal.itch.io/spanish-deck-pixel-art\n"
            "y guárdalo como assets/_src/jcanabal_free.zip"
        )

    if RAW.exists():
        shutil.rmtree(RAW)
    RAW.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as zf:
        zf.extractall(RAW)

    OUT.mkdir(parents=True, exist_ok=True)
    images = sorted(
        p for p in RAW.rglob("*") if p.suffix.lower() in (".png", ".webp")
    )
    if not images:
        raise SystemExit("El ZIP no contiene PNG/WebP.")

    mapped, unknown, backs = [], [], []
    for img in images:
        text = normalize(img.stem)
        if any(w in text for w in BACK_WORDS):
            backs.append(img)
            continue
        suit, rank = identify(img)
        if suit and rank:
            dest = OUT / f"{suit}_{rank:02d}.png"
            mapped.append((img, dest))
        else:
            unknown.append(img)

    if args.list:
        print("Detectadas:")
        for src, dest in mapped:
            print(f"  {src.name}  ->  {dest.name}")
        for b in backs:
            print(f"  {b.name}  ->  back.png")
        for u in unknown:
            print(f"  ? {u.name}")
        return

    for src, dest in mapped:
        shutil.copy2(src, dest)
    for i, b in enumerate(backs):
        dest = OUT / ("back.png" if i == 0 else f"back_{i}.png")
        shutil.copy2(b, dest)

    print(f"Importadas: {len(mapped)} cartas, {len(backs)} reverso(s)")
    if unknown:
        print("Sin identificar (revísalas a mano):")
        for u in unknown:
            print(f"  - {u.relative_to(RAW)}")

    sizes = sorted({Image.open(d).size for _, d in mapped})
    if sizes:
        print(f"Tamaños encontrados: {sizes}")


if __name__ == "__main__":
    main()
