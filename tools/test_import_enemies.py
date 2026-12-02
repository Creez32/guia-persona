"""Tests de tools/import-enemies.py.  Correr: python -m unittest discover -s tools -p "test_*.py" """
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("import_enemies", Path(__file__).with_name("import-enemies.py"))
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)


class EnemiesTest(unittest.TestCase):
    def test_norm(self):
        self.assertEqual(m.norm_enemy("Empress (changes weaknesses in combat)"), "empress")
        self.assertEqual(m.norm_enemy("Slaugther Twins"), "slaughter twins")

    def test_match_suffix_variants(self):
        repo = ["Empress A", "Empress B", "Priestess A", "Pixie"]
        self.assertEqual(m.match_enemy("Empress (changes weaknesses in combat)", repo), ["Empress A", "Empress B"])
        self.assertEqual(m.match_enemy("Pixie", repo), ["Pixie"])
        self.assertEqual(m.match_enemy("Nadie", repo), [])

    def test_attack_elements(self):
        elem = {"Bufula": "ice", "Strike Attack": "str", "Tarukaja": "sup", "Megido": "alm", "Ice Storm": "ice"}
        self.assertEqual(m.attack_elements(["Ice Storm", "Strike Attack", "Tarukaja", "Bufula", "Megido"], elem), ["str", "ice", "alm"])


if __name__ == "__main__":
    unittest.main()
