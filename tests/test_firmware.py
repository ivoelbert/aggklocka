import sys
from pathlib import Path

import cv2
import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parents[1] / "firmware"))
from egg import config as c
from egg.logic import Winder, cut_strip, step_times
from stitch.core import stitch

ROOM = Path(__file__).parents[1] / "simulator/pictures/full-circle.jpg"


def feed(winder, speeds, dt=0.004, standing=True, start=0.0):
    """speeds: list of (seconds, degrees per second)"""
    t, out = start, []
    for seconds, rate in speeds:
        for _ in range(round(seconds / dt)):
            t += dt
            r = winder.update(t, rate, standing)
            if r is not None:
                out.append(r)
    return out


def test_winding_and_letting_go():
    assert feed(Winder(), [(1, 0), (1, 180), (1, 0)]) == [pytest.approx(180, abs=2)]
    assert feed(Winder(), [(1, 0), (0.5, -180), (1, 0)]) == [pytest.approx(-90, abs=2)]


def test_winding_in_two_goes_is_one_picture():
    assert feed(Winder(), [(0.5, 200), (0.2, 0), (0.5, 200), (1, 0)]) == [pytest.approx(200, abs=3)]


def test_more_than_a_circle_is_a_circle():
    assert feed(Winder(), [(2, 300), (1, 0)]) == [360]


def test_a_nudge_or_a_walk_to_the_kitchen_is_not_a_picture():
    assert feed(Winder(), [(0.1, 60), (1, 0)]) == []
    assert feed(Winder(), [(2, 180), (1, 0)], standing=False) == []


def test_it_forgets_gyro_drift():
    w = Winder()
    assert feed(w, [(20, 3), (1, 183), (1, 3)]) == [pytest.approx(180, abs=3)]


def test_the_turn_is_smooth():
    t = np.array(list(step_times(360, c.SPEED, c.SPEED_UP, c.STEPS)))
    gaps = np.diff(t[t > c.SPEED_UP])
    assert np.ptp(gaps) < 1e-9 and (np.diff(t) > 0).all()
    assert t[-1] == pytest.approx(360 / c.SPEED + c.SPEED_UP / 2, abs=0.01)


def test_a_saved_turn_becomes_a_picture(tmp_path):
    """Pretend to be the egg from the sensor to the file, then stitch the file."""
    w, h, keep, focal = 384, 216, 32, 1183 / 4
    room = cv2.resize(cv2.imread(str(ROOM)), (round(2 * np.pi * focal), 296), interpolation=cv2.INTER_AREA)
    wide = np.hstack([room, room[:, :600]])
    angle = np.linspace(0, -361, 481)                   # turns left, like after winding right
    u, v = np.arange(h) - (h - 1) / 2, (np.arange(w) - (w - 1) / 2)[:, None]
    phi = np.arctan(u / focal)[None]
    y = np.broadcast_to(v * np.cos(phi) + 148, (w, h)).astype(np.float32)
    strips = []
    for a in np.radians(angle):
        x = np.broadcast_to((phi + a + 1) * focal % room.shape[1], (w, h)).astype(np.float32)
        upright = cv2.remap(wide, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        sensor = np.ascontiguousarray(np.rot90(upright, -1))        # the camera lies on its side
        strips.append(cut_strip(cv2.cvtColor(sensor, cv2.COLOR_BGR2YUV_I420), w, h, keep))
    file = tmp_path / "turn.npz"
    np.savez(file, strips=np.array(strips), time=np.arange(481) / 40, angle=angle, focal=focal, quarter_turns=1)
    img, t = stitch(file)
    assert t.closed and t.direction == -1
    small = cv2.resize(img, (room.shape[1], w))
    a, b = small[w // 2 - 100:w // 2 + 100], room[48:248]
    assert cv2.minMaxLoc(cv2.matchTemplate(np.hstack([b, b]), a, cv2.TM_CCOEFF_NORMED))[1] > 0.93
