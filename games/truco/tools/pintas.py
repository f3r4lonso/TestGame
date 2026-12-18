"""Repara y comprueba las pintas interiores de las 40 cartas de la mesa."""

import argparse
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parents[1] / "assets"
CARDS = ASSETS / "cards" / "cartas-espanolas"
ZIP = ASSETS / "baraja-espanola.zip"
CUTS = {"oros": 0, "copas": 1, "espadas": 2, "bastos": 3}
RANKS = (1, 2, 3, 4, 5, 6, 7, 10, 11, 12)


def frame(image, bottom):
    # El marco está a distinta altura en los ases y en las figuras. Localizar
    # el primer trazo negro por sus extremos, fuera de las posibles pintas.
    gray = image.convert("L")
    edge = range(30, 75)
    if bottom:
        edge = [image.height - y - 1 for y in edge]
    for y in edge:
        if all(gray.getpixel((x, y)) < 100 for x in (100, 110, 528, 538)):
            return y - 7 if bottom else y + 7
    raise ValueError("No se encontró el marco interior")


def repair(image, cuts):
    draw = ImageDraw.Draw(image)
    for bottom in (False, True):
        y = frame(image, bottom)
        # Mantener las uniones con los laterales y cubrir el antiguo hueco central.
        draw.rectangle((90, y - 7, 547, y + 7), fill="#080610")
        for i in range(1, cuts + 1):
            x = round(49 + 540 * i / (cuts + 1))
            draw.rectangle((x - 32, y - 9, x + 31, y + 9), fill="#fffdfb")


def check(image, expected):
    for bottom in (False, True):
        y = frame(image, bottom)
        for row in (y - 4, y, y + 4):
            line = image.crop((92, row, 546, row + 1)).convert("L")
            runs = re.findall(rb"\x01+", bytes(v > 150 for v in line.tobytes()))
            if len(runs) != expected or any(len(run) < 40 for run in runs):
                return False
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repair", action="store_true", help="Actualizar los PNG y el ZIP")
    args = parser.parse_args()
    files = []
    errors = []
    for suit, expected in CUTS.items():
        for rank in RANKS:
            path = CARDS / f"{suit}-{rank:02}.png"
            files.append(path)
            with Image.open(path) as source:
                image = source.convert("RGBA")
                if image.size != (638, 928):
                    raise ValueError(path.name)
                if args.repair:
                    repair(image, expected)
                if not check(image, expected):
                    errors.append(path.name)
                elif args.repair:
                    image.save(path)
    if errors:
        raise SystemExit(f"{len(errors)} cartas con pintas incorrectas: {', '.join(errors)}")
    if args.repair:
        with ZipFile(ZIP, "w", ZIP_DEFLATED) as archive:
            for path in files:
                archive.write(path, path.name)
    with ZipFile(ZIP) as archive:
        assert len(archive.namelist()) == len(files)
        for path in files:
            assert archive.read(path.name) == path.read_bytes(), path.name
    print("40 cartas verificadas por ambos extremos y cotejadas con el ZIP.")


if __name__ == "__main__":
    main()
