"""
Importa las imágenes de Personas desde la carpeta "../../IMG personas!" (PNG de la wiki)
y las deja listas para la web:

  public/games/p3r/img/personas/<slug>.webp      grande (ficha)    ~420 px de alto
  public/games/p3r/img/personas/<slug>-t.webp    miniatura (tabla)  ~96 px
  src/games/p3r/data/personaImages.ts            qué Personas tienen imagen

Uso:  python tools/import-persona-images.py   (necesita Pillow: pip install pillow)

Cómo empareja los nombres: "600px-P3R_Baal_Zebul_Graphic.png" -> "baal zebul".
Se ignoran el prefijo de tamaño, "P3R_"/"P3_", el sufijo _Graphic/_Artwork/_Model, " (1)" y los acentos.
Si hay varias imágenes para la misma Persona, gana la "Graphic" (la del compendio de P3R).
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "IMG personas!"
OUT = ROOT / "public" / "games" / "p3r" / "img" / "personas"
DATA = ROOT / "src" / "games" / "p3r" / "data"

# Nombres de la planilla que no coinciden con el nombre del archivo.
ALIASES = {"loki a": "loki dlc"}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[\s_]+", " ", s).strip().lower()


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-")


def key_of(file: Path):
    m = re.match(r"^(?:\d+px-)?P3R?_(.+?)_(Graphic|Artwork|Model)(?: \(\d+\))?$", file.stem)
    return (norm(m.group(1)), m.group(2)) if m else (None, None)


def save(im: Image.Image, height: int, dest: Path, quality: int):
    s = min(1, height / im.height)
    im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).save(dest, "WEBP", quality=quality, method=4)


def main():
    excel = (DATA / "excel.ts").read_text(encoding="utf8")
    names = sorted(set(re.findall(r'"name":"([^"]+)","arcana"', excel)))

    files: dict[str, Path] = {}
    for f in sorted(SRC.glob("*.png")):
        k, kind = key_of(f)
        if k and (k not in files or kind == "Graphic"):
            files[k] = f

    OUT.mkdir(parents=True, exist_ok=True)
    found, missing = {}, []
    for name in names:
        f = files.get(ALIASES.get(norm(name), norm(name)))
        if not f:
            missing.append(name)
            continue
        im = Image.open(f).convert("RGBA")
        im = im.crop(im.getbbox())  # recorta el borde transparente sobrante
        s = slug(name)
        save(im, 420, OUT / f"{s}.webp", 82)
        save(im, 96, OUT / f"{s}-t.webp", 80)
        found[name] = s

    ts = ("// Generado por tools/import-persona-images.py. No editar a mano.\n"
          "// Nombre de la Persona -> nombre de archivo en public/games/p3r/img/personas/\n"
          f"export const personaImages: Record<string, string> = {json.dumps(found, ensure_ascii=False, indent=1)};\n")
    (DATA / "personaImages.ts").write_text(ts, encoding="utf8")

    print(f"{len(found)}/{len(names)} Personas con imagen.")
    if missing:
        print("Sin imagen:", ", ".join(missing))


if __name__ == "__main__":
    sys.exit(main())
