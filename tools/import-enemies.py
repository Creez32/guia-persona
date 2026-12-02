"""
Importa con qué elementos ataca cada enemigo y genera src/games/p3r/data/enemyAttacks.ts

Fuente: aqiu384/megaten-fusion-tool (Unlicense): enemy-data.json (habilidades de cada enemigo)
y skill-data.json (elemento de cada habilidad). La clave del archivo generado es el nombre del
enemigo TAL CUAL en la planilla de Zirth (excel.ts), para que la guía lo encuentre directo.

Uso:
  python tools/import-enemies.py              (descarga los JSON de GitHub)
  python tools/import-enemies.py --src DIR    (usa enemy-data.json y skill-data.json de DIR)
"""
import argparse
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "games" / "p3r" / "data"
RAW = "https://raw.githubusercontent.com/aqiu384/megaten-fusion-tool/master/src/app/p3r/data/"
ATTACK_ORDER = ["sla", "str", "pie", "fir", "ice", "ele", "win", "lig", "dar", "alm"]

# Errores de tipeo de la planilla (se corrigen antes de comparar).
TYPOS = {"slaugther": "slaughter", "juton": "jotun", "sibbling": "sibling", "hanlf": "half"}
# Planilla -> nombres del repo, para lo que la comparación automática no encuentra.
ALIASES: dict[str, list[str]] = {
    "Reaper": ["The Reaper"],
    "Will O'Wisp Raven": ["Will O' Wisp Raven"],
    "Cultist of Storm": ["Cultist of the Storm"],
    "Tank Form Shadow": ["Tank-Form Shadow"],
    "Jin Shirato": ["Jin A"],          # pelea de luna llena (Jin B es la de Adamah)
    "Takaya Sakaki": ["Takaya A"],     # ídem
    "Chidori Yoshino": ["Chidori"],
}


def norm_enemy(name: str) -> str:
    s = name.lower()
    s = re.sub(r"\([^)]*\)", " ", s)        # "(changes weaknesses in combat)", "(2nd half)"
    s = re.sub(r"\bx\d+\b", " ", s)          # "Heat Overseer x2"
    for a, b in TYPOS.items():
        s = s.replace(a, b)
    s = s.replace("’", "'")
    return re.sub(r"\s+", " ", s).strip()


def match_enemy(name: str, repo_names: list[str]) -> list[str]:
    """Nombres del repo que corresponden a `name`: exacto, o todas sus variantes "<nombre> A/B/C…"."""
    if name in ALIASES:
        return [n for n in ALIASES[name] if n in repo_names]
    n = norm_enemy(name)
    exact = [r for r in repo_names if norm_enemy(r) == n]
    if exact:
        return exact
    return [r for r in repo_names if re.fullmatch(re.escape(n) + r" [a-z]", norm_enemy(r))]


def attack_elements(skills: list[str], elem_of: dict[str, str]) -> list[str]:
    """Elementos de ataque (los 9 + Todopoderoso) de esas habilidades, sin repetir, en orden fijo."""
    found = {elem_of.get(s) for s in skills}
    return [e for e in ATTACK_ORDER if e in found]


def load_json(src, name):
    if src:
        return json.loads((Path(src) / f"{name}.json").read_text(encoding="utf8"))
    with urllib.request.urlopen(RAW + f"{name}.json", timeout=30) as r:
        return json.loads(r.read().decode("utf8"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="carpeta con los JSON (si no, se descargan de GitHub)")
    args = ap.parse_args()

    enemies = load_json(args.src, "enemy-data")
    skill_data = load_json(args.src, "skill-data")
    elem_of = {v["a"][0]: v["a"][1] for v in skill_data.values()}
    ts = (DATA / "excel.ts").read_text(encoding="utf8")
    excel = json.loads(ts[ts.index("= {") + 2: ts.rindex("}") + 1])
    repo_names = list(enemies)

    out, missing, total = {}, [], 0
    for group in ("shadows", "guardians", "storyBosses", "monad"):
        for e in excel[group]:
            name = e["name"]
            if name in out:
                continue
            total += 1
            keys = match_enemy(name, repo_names)
            if not keys:
                missing.append(f"{group}: {name}")
                continue
            skills = []
            for k in keys:
                skills += [s for s in enemies[k].get("skills", []) if s not in skills]
            attacks = [s for s in skills if elem_of.get(s) in ATTACK_ORDER]
            out[name] = {"els": attack_elements(skills, elem_of), "skills": attacks}

    body = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    (DATA / "enemyAttacks.ts").write_text(
        "// Generado por tools/import-enemies.py. No editar a mano.\n"
        "// Fuente: aqiu384/megaten-fusion-tool (Unlicense). Clave = nombre del enemigo en la planilla de Zirth.\n"
        'import type { EnemyAttacks } from "./types";\n\n'
        f"export const enemyAttacks: Record<string, EnemyAttacks> = {body};\n", encoding="utf8")
    print(f"{len(out)}/{total} enemigos con ataques")
    if missing:
        print("Sin match:\n  " + "\n  ".join(missing))


if __name__ == "__main__":
    main()
