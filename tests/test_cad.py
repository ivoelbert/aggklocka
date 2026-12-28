import sys
from pathlib import Path

import pytest

pytest.importorskip("cadquery")
sys.path.insert(0, str(Path(__file__).parents[1] / "hardware/cad"))
import model


@pytest.fixture(scope="module")
def parts():
    return {k: f() for k, f in model.PRINTED.items()}


def test_everything_fits(parts):
    assert model.check(parts, model.bought()) == []


def test_the_check_notices_a_collision(parts):
    stuff = model.bought()
    stuff["battery"] = stuff["battery"].translate((20, 0, -30))
    assert any("battery" in p and "motor" in p for p in model.check(parts, stuff))
