"""Tests de tools/import-skills.py.  Correr: python -m unittest discover -s tools -p "test_*.py" """
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("import_skills", Path(__file__).with_name("import-skills.py"))
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)
NL = chr(10)  # salto de línea (algunos efectos de la planilla ocupan dos líneas)


class TranslateTest(unittest.TestCase):
    def test_translate_damage(self):
        self.assertEqual(m.translate("Deals heavy Fire damage to 1 foe"), "Daño fuerte de Fuego a 1 enemigo")
        self.assertEqual(m.translate("Deals weak Light damage to all foes (4-8 hits)"), "Daño leve de Luz a todos los enemigos (4-8 golpes)")

    def test_translate_passive(self):
        self.assertEqual(m.translate("Automatically strengthen Ice skills by 25%. Can stack."), "Potencia automáticamente las habilidades de Hielo un 25%. Se acumula.")
        self.assertEqual(m.translate("Nullify Dark damage"), "Anula el daño de Oscuridad")

    def test_translate_multiline(self):
        self.assertEqual(m.translate("Deals weak Ice damage to 1 foe" + NL + "Low chance of inflicting Freeze"),
                         "Daño leve de Hielo a 1 enemigo" + NL + "Baja probabilidad de Congelación")
        self.assertIsNone(m.translate("Deals weak Ice damage to 1 foe" + NL + "Something unknown"))

    def test_translate_drain_keeps_resource(self):
        self.assertEqual(m.translate("Drain some HP from 1 foe, restoring the user's HP"), "Absorbe PV de 1 enemigo y se los queda")
        self.assertEqual(m.translate("Drain some SP from 1 foe, restoring the user's SP"), "Absorbe PE de 1 enemigo y se los queda")

    def test_translate_evasion_keeps_non_instakill(self):
        self.assertEqual(m.translate("Increase Evasion against non-instakill Dark skills"),
                         "Aumenta la evasión contra Oscuridad (salvo muerte instantánea)")
        self.assertEqual(m.translate("Greatly increase Evasion against Fire skills. Does not stack"),
                         "Aumenta mucho la evasión contra Fuego. No se acumula.")

    def test_translate_unknown_stays_none(self):
        self.assertIsNone(m.translate("Some brand new effect nobody wrote a rule for"))


class DataTest(unittest.TestCase):
    def test_level_of(self):
        self.assertEqual([m.level_of(x) for x in (0.1, 0.3, 10, 5217)], [0, 0, 10, -1])

    def test_fusion_spells_become_spe(self):
        # En el repo, "Jack Brothers" figura como Todopoderoso; para la guía es un ataque de fusión (no se hereda).
        p = {"Jack Frost": [["Bufu", 0], ["Jack Brothers", -1]], "Pixie": [["Bufu", 0]]}
        self.assertEqual(m.fusion_spells(p), {"Jack Brothers"})
        self.assertEqual(m.skill_el("Jack Brothers", "alm", {"Jack Brothers"}), "spe")
        self.assertEqual(m.skill_el("Bufu", "ice", {"Jack Brothers"}), "ice")

    def test_unique(self):
        p = {"A": [["Bufu", 0], ["Odd", 5]], "B": [["Bufu", 0]]}
        self.assertEqual(m.unique_skills(p), {"Odd"})


if __name__ == "__main__":
    unittest.main()
