"""
Importa las habilidades de cada Persona y genera src/games/p3r/data/skills.ts

Fuentes:
  - aqiu384/megaten-fusion-tool (Unlicense, dominio público): qué habilidades aprende cada
    Persona y a qué nivel, el elemento de cada habilidad y las reglas de herencia.
  - Planilla de Zirth (../Persona 3 Reload - By Zirth.xlsx, hoja "12 - Skills"): efecto, costo y si hay carta.

Uso:
  python tools/import-skills.py               (descarga los JSON de GitHub)
  python tools/import-skills.py --src DIR     (usa demon-data.json, skill-data.json y comp-config.json de DIR)

Los efectos se traducen con reglas por patrones (ver RULES). Si ninguna regla cubre el texto
COMPLETO, la traducción queda en None y la guía muestra el original en inglés.
"""
import argparse
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "games" / "p3r" / "data"
XLSX = ROOT.parent / "Persona 3 Reload - By Zirth.xlsx"
RAW = "https://raw.githubusercontent.com/aqiu384/megaten-fusion-tool/master/src/app/p3r/data/"
FILES = ("demon-data", "skill-data", "comp-config")
ALIASES = {"Seiten Taisei A": "Seiten Taisei"}  # nombre en el repo -> nombre en la guía

# ---------------------------------------------------------------- traducción
EL = {"fire": "Fuego", "ice": "Hielo", "electric": "Rayo", "electricity": "Rayo", "wind": "Viento",
      "light": "Luz", "dark": "Oscuridad", "slash": "Corte", "strike": "Golpe", "pierce": "Perforante",
      "almighty": "Todopoderoso", "physical": "físico"}
POW = {"weak": "leve", "medium": "medio", "heavy": "fuerte", "severe": "grave", "massive": "masivo", "colossal": "colosal"}
CHANCE = {"low": "Baja", "medium": "Media", "high": "Alta"}
AIL = {"charm": "Encanto", "confuse": "Confusión", "distress": "Angustia", "dizzy": "Mareo", "fear": "Miedo",
       "freeze": "Congelación", "poison": "Veneno", "rage": "Furia", "shock": "Electrocución", "down": "Derribo"}
STAT = {"attack": "el Ataque", "defense": "la Defensa", "accuracy/evasion": "la Precisión/Evasión", "critical rate": "la tasa de críticos"}
WHO = {"1 foe": "a 1 enemigo", "all foes": "a todos los enemigos", "1 ally": "a 1 aliado", "party": "al grupo",
       "user": "del usuario", "all allies": "a todos los aliados"}
E = r"(fire|ice|electricity|electric|wind|light|dark|slash|strike|pierce|almighty|physical)"
ELS = r"([a-z]+(?:/[a-z]+)+)"  # lista "Fire/Ice/Wind"


def _el(m, i=1):
    return EL[m.group(i).lower()]


def _hits(s):
    return f" ({s} golpes)" if s else ""


def _ails(s):
    return "/".join(AIL[a.lower()] for a in s.split("/"))


def _els(s):
    return "/".join(EL[a.lower()] for a in s.split("/"))


RULES = [
    (rf"deals? ({'|'.join(POW)}) {E} damage to (1 foe|all foes)(?: \((\d+(?:-\d+)?) hits\))?",
     lambda m: f"Daño {POW[m[1].lower()]} de {_el(m, 2)} {WHO[m[3].lower()]}{_hits(m[4])}"),
    (rf"automatically strengthens? {E} skills? by (\d+)%(\. can stack)?",
     lambda m: f"Potencia automáticamente las habilidades de {_el(m)} un {m[2]}%." + (" Se acumula." if m[3] else "")),
    (r"automatically strengthens non-almighty magic skills by (\d+)%\. can stack",
     lambda m: f"Potencia automáticamente la magia (salvo Todopoderoso) un {m[1]}%. Se acumula."),
    (rf"absorb incoming {E} damage so that it heals instead of harms", lambda m: f"Absorbe el daño de {_el(m)}: lo cura en vez de dañarlo"),
    (rf"nullify {E} damage and instakills", lambda m: f"Anula el daño de {_el(m)} y la muerte instantánea"),
    (rf"nullify {E} damage", lambda m: f"Anula el daño de {_el(m)}"),
    (rf"reflect {E} damage and instakills back to the foe", lambda m: f"Refleja el daño de {_el(m)} y la muerte instantánea"),
    (rf"reflect {E} damage back to the foe", lambda m: f"Refleja el daño de {_el(m)}"),
    (rf"increase resistance to {E} damage\. negates {E} weakness", lambda m: f"Resiste el daño de {_el(m)} y anula la debilidad a {_el(m, 2)}"),
    (rf"(greatly )?increases? evasion against (non-instakill )?{E} skills(\. does not stack)?",
     lambda m: f"{'Aumenta mucho' if m[1] else 'Aumenta'} la evasión contra {_el(m, 3)}" + (" (salvo muerte instantánea)" if m[2] else "") + (". No se acumula." if m[4] else "")),
    (rf"increases evasion against {ELS} skills", lambda m: f"Aumenta la evasión contra {_els(m[1])}"),
    (rf"resists {E} for (\d+) turns at the start of battle", lambda m: f"Resiste {_el(m)} durante {m[2]} turnos al empezar la batalla"),
    (rf"negate {E} resistance of all foes for (\d+) turns", lambda m: f"Anula la resistencia a {_el(m)} de todos los enemigos durante {m[2]} turnos"),
    (rf"(low|medium|high) chance of {E} instakill(?: to (1 foe|all foes))?",
     lambda m: f"{CHANCE[m[1].lower()]} probabilidad de muerte instantánea de {_el(m, 2)}" + (f" {WHO[m[3]]}" if m[3] else "")),
    (r"(low|medium|high) chance of (?:inflicting )?([a-z]+)(?: to (1 foe|all foes))?",
     lambda m: f"{CHANCE[m[1].lower()]} probabilidad de {AIL[m[2].lower()]}" + (f" {WHO[m[3]]}" if m[3] else "") if m[2].lower() in AIL else None),
    (r"medium chance to inflict ([a-z]+) or ([a-z]+)", lambda m: f"Probabilidad media de {AIL[m[1].lower()]} o {AIL[m[2].lower()]}"),
    (r"increases chances of inflicting ([a-z]+)", lambda m: f"Aumenta la probabilidad de causar {AIL[m[1].lower()]}"),
    (r"decrease chances of being af+licted with ([a-z]+)", lambda m: f"Reduce la probabilidad de sufrir {AIL[m[1].lower()]}"),
    (r"protects completely from being afflicted with ([a-z]+)", lambda m: f"Inmune a {AIL[m[1].lower()]}"),
    (r"protects completely from ([a-z]+(?:/[a-z]+)+)", lambda m: f"Inmune a {_ails(m[1])}"),
    (r"cures ([a-z]+(?:/[a-z]+)+) for (1 ally|all allies)", lambda m: f"Cura {_ails(m[1])} {WHO[m[2]]}"),
    (r"cures all ailments besides ko for (1 ally|all allies)", lambda m: f"Cura todos los estados (salvo KO) {WHO[m[1]]}"),
    (r"(slightly|moderately|fully) restores (1 ally's|party's) hp\.?",
     lambda m: f"{ {'slightly': 'Cura un poco', 'moderately': 'Cura bastante', 'fully': 'Cura por completo'}[m[1].lower()] } los PV {'de 1 aliado' if m[2].startswith('1') else 'del grupo'}"),
    (r"fully restores party's hp and cures all ailments besides ko", lambda m: "Cura por completo los PV del grupo y todos los estados (salvo KO)"),
    (r"revives 1 fallen ally with (50%|full) hp", lambda m: f"Revive a 1 aliado caído con {'la mitad de' if m[1].lower() == '50%' else 'todos'} los PV"),
    (r"automatically recover (\d+)% of max hp each turn in battle\. can stack", lambda m: f"Recupera {m[1]}% de los PV máximos cada turno. Se acumula."),
    (r"automatically recover (\d+) sp each turn in battle\. can stack", lambda m: f"Recupera {m[1]} PE cada turno. Se acumula."),
    (r"earn (\d+)% exp, even when not participating in battle", lambda m: f"Gana {m[1]}% de EXP aunque no participe en la batalla"),
    (r"(increases|decreases) (1 foe's|all foes'|1 ally's|party's) (attack|defense|accuracy/evasion|critical rate) for (\d+) turns",
     lambda m: f"{'Aumenta' if m[1].lower() == 'increases' else 'Reduce'} {STAT[m[3].lower()]} " +
               {"1 foe's": "de 1 enemigo", "all foes'": "de todos los enemigos", "1 ally's": "de 1 aliado", "party's": "del grupo"}[m[2].lower()] + f" durante {m[4]} turnos"),
    (r"temporarily increases (party's|user's) (attack|defense|accuracy/evasion|critical rate) at the start of battle",
     lambda m: f"Al empezar la batalla, aumenta {STAT[m[2].lower()]} {'del grupo' if m[1].lower() == "party's" else 'del usuario'}"),
    (r"survive a fatal blow with 1 hp remaining", lambda m: "Sobrevive a un golpe mortal con 1 PV"),
    (r"survive a fatal blow with hp fully recovered", lambda m: "Sobrevive a un golpe mortal y recupera todos los PV"),
    (rf"automatically survive 1 {E} instakill attack with 1 hp remaining", lambda m: f"Sobrevive una vez a la muerte instantánea de {_el(m)} con 1 PV"),
    (r"automatically survive 1 magic instakill attack with 1 hp remaining", lambda m: "Sobrevive una vez a una muerte instantánea mágica con 1 PV"),
    (rf"medium chance to survive 1 {E} instakill attack with 1 hp remaining", lambda m: f"Probabilidad media de sobrevivir a la muerte instantánea de {_el(m)} con 1 PV"),
    (r"(\d+)% chance of reflecting physical attacks(\. does not stack)?", lambda m: f"{m[1]}% de probabilidad de reflejar ataques físicos." + (" No se acumula." if m[2] else "")),
    (r"next (physical|physcial|magical) attack will deal more than double the damage", lambda m: f"El próximo ataque {'mágico' if m[1].lower() == 'magical' else 'físico'} hace más del doble de daño"),
    (r"drain some (hp|sp) from 1 foe, restoring the user's (hp|sp)", lambda m: f"Absorbe {'PV' if m[1].lower() == 'hp' else 'PE'} de 1 enemigo y se los queda"),
    (r"(greatly )?increases critical hit rate", lambda m: f"{'Aumenta mucho' if m[1] else 'Aumenta'} la probabilidad de crítico"),
    (r"more damage to downed foe", lambda m: "Más daño a enemigos derribados"),
    (r"deals more damage when closer to a (full|new) moon", lambda m: f"Hace más daño cuanto más cerca está la luna {'llena' if m[1].lower() == 'full' else 'nueva'}"),
    (r"fully recover hp and sp after winning a battle", lambda m: "Recupera todos los PV y PE al ganar una batalla"),
    (r"recover (\d+)% of max hp and sp after winning a battle", lambda m: f"Recupera {m[1]}% de los PV y PE máximos al ganar una batalla"),
    (r"halves the chance of taking a critical hit", lambda m: "Reduce a la mitad la probabilidad de recibir un crítico"),
    (r"doubles the chance of dealing a critical hit", lambda m: "Duplica la probabilidad de hacer un crítico"),
    (r"reduce the sp cost of magic skills by half", lambda m: "Reduce a la mitad el costo en PE de la magia"),
    (r"reduces the hp cost of physical skills by half", lambda m: "Reduce a la mitad el costo en PV de las habilidades físicas"),
    (r"nullify stat buffs for all foes", lambda m: "Anula las mejoras de estadísticas de todos los enemigos"),
    (r"nullify stat debuffs for all allies", lambda m: "Anula las reducciones de estadísticas de todos los aliados"),
    (r"instakill all foes afflicted with fear", lambda m: "Mata al instante a los enemigos con Miedo"),
    (r"erect a barrier for 1 ally that repels 1 (physical|\(non-almighty\) magic) attack",
     lambda m: f"Barrera en 1 aliado que refleja 1 ataque {'físico' if m[1].lower() == 'physical' else 'mágico (salvo Todopoderoso)'}"),
]
_COMPILED = [(re.compile(rf"^{p}\.?$", re.I), f) for p, f in RULES]
_TYPOS = [("alymighty", "almighty"), ("medum", "medium")]


def translate(en):
    """Devuelve el efecto en español, o None si ninguna regla cubre el texto completo."""
    if not en:
        return None
    lines = [x for x in en.strip().splitlines() if x.strip()]
    if len(lines) > 1:  # efecto de varias líneas: se traduce cada una, y solo si todas tienen regla
        parts = [translate(x) for x in lines]
        return "\n".join(parts) if all(parts) else None
    s = en.strip()
    for a, b in _TYPOS:
        s = re.sub(a, b, s, flags=re.I)
    for rx, fn in _COMPILED:
        m = rx.match(s)
        if m:
            try:
                out = fn(m)
            except KeyError:  # palabra que el diccionario no conoce: mejor dejarlo en inglés
                out = None
            if out:
                return out
    return None


def clean_effect(en):
    """Descarta textos basura de la planilla (p. ej. 'fdggggg…'): sin espacios = no es un efecto."""
    if not en or " " not in str(en).strip():
        return None
    return str(en).strip()


# ---------------------------------------------------------------- datos
def level_of(raw):
    """0.1, 0.2… = inicial (0); >= 100 = fusión especial (-1); si no, el nivel."""
    if raw < 1:
        return 0
    if raw >= 100:
        return -1
    return int(raw)


def unique_skills(personas):
    """Habilidades que aprende de forma natural exactamente una Persona."""
    count = {}
    for skills in personas.values():
        for name, _lvl in skills:
            count[name] = count.get(name, 0) + 1
    return {n for n, c in count.items() if c == 1}


def fusion_spells(personas):
    """Ataques de fusión: habilidades que solo aparecen con nivel -1 (en el repo, nivel >= 100)."""
    lv = {}
    for skills in personas.values():
        for name, l in skills:
            lv.setdefault(name, set()).add(l)
    return {n for n, ls in lv.items() if ls == {-1}}


def skill_el(name, raw_el, fusion):
    """Elemento para la guía: los ataques de fusión pasan a 'spe' aunque el repo les dé un elemento."""
    return "spe" if name in fusion else raw_el


def load_json(src, name):
    if src:
        return json.loads((Path(src) / f"{name}.json").read_text(encoding="utf8"))
    with urllib.request.urlopen(RAW + f"{name}.json", timeout=30) as r:
        return json.loads(r.read().decode("utf8"))


def load_sheet():
    import openpyxl
    wb = openpyxl.load_workbook(XLSX, read_only=True)
    rows = list(wb["12 - Skills"].iter_rows(values_only=True))
    h = {name: i for i, name in enumerate(rows[0]) if name}
    out = {}
    for r in rows[1:]:
        if r[h["Name"]]:
            out[r[h["Name"]]] = {"effect": clean_effect(r[h["Effect"]]), "cost": str(r[h["Cost"]] or "-"), "card": r[h["Card"]] == "✔️"}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="carpeta con los JSON (si no, se descargan de GitHub)")
    args = ap.parse_args()

    demons, skill_data, config = (load_json(args.src, f) for f in FILES)
    sheet = load_sheet()
    excel = (DATA / "excel.ts").read_text(encoding="utf8")
    guide_names = set(re.findall(r'"name":"([^"]+)","arcana"', excel))
    elem_of = {v["a"][0]: v["a"][1] for v in skill_data.values()}
    target_of = {v["a"][0]: v["a"][2] for v in skill_data.values()}

    personas, inherits = {}, {}
    for raw_name, d in demons.items():
        name = ALIASES.get(raw_name, raw_name)
        if name not in guide_names:
            continue
        ordered = sorted(d["skills"].items(), key=lambda kv: kv[1])
        personas[name] = [[s, level_of(lv)] for s, lv in ordered]
        inherits[name] = d["inherits"]

    uniq = unique_skills(personas)
    fusion = fusion_spells(personas)
    used = sorted({s for sk in personas.values() for s, _ in sk})
    skills = {}
    for s in used:
        z = sheet.get(s, {})
        en = z.get("effect")
        skills[s] = {"el": skill_el(s, elem_of.get(s, "pas"), fusion), "target": target_of.get(s, ""), "cost": z.get("cost", "-"),
                     "card": z.get("card", False), "es": translate(en), "en": en, "unique": s in uniq}

    data = {"skills": skills, "personas": dict(sorted(personas.items())), "inherits": dict(sorted(inherits.items())),
            "inheritTypes": config["inheritTypes"], "inheritElems": config["inheritElems"]}
    ts = ("// Generado por tools/import-skills.py. No editar a mano.\n"
          "// Fuentes: aqiu384/megaten-fusion-tool (Unlicense) + planilla de Zirth (efectos).\n"
          'import type { SkillData } from "./types";\n\n'
          f"export const skillData: SkillData = {json.dumps(data, ensure_ascii=False, separators=(',', ':'))};\n")
    (DATA / "skills.ts").write_text(ts, encoding="utf8")

    with_en = [s for s in used if skills[s]["en"]]
    with_es = [s for s in used if skills[s]["es"]]
    print(f"{len(personas)}/{len(guide_names)} Personas con habilidades · {len(used)} habilidades · {len(uniq)} únicas")
    print(f"Efectos traducidos: {len(with_es)}/{len(with_en)} ({100 * len(with_es) // max(1, len(with_en))}%) · sin efecto: {len(used) - len(with_en)}")
    faltan = [skills[s]["en"] for s in with_en if not skills[s]["es"]]
    if faltan:
        print("Quedan en inglés (primeros 15):\n  " + "\n  ".join(faltan[:15]))
    missing = sorted(guide_names - set(personas))
    if missing:
        print("Personas sin datos:", ", ".join(missing))


if __name__ == "__main__":
    main()
