"""Films a known room with a pretend camera, then checks the picture against the room."""
import cv2
import numpy as np
import pytest
from pathlib import Path

from stitch.core import StitchError, measure, stitch

ROOM = Path(__file__).parents[1] / "simulator/pictures/full-circle.jpg"
W, H, FOCAL = 270, 480, 430.0


def room():
    img = cv2.imread(str(ROOM))
    return cv2.resize(img, (int(round(2 * np.pi * FOCAL)), 430), interpolation=cv2.INTER_AREA)


def film(path, degrees=380, seconds=12, fps=30, direction=1, wobble=0.0, noise=0.0, still=0.0, scene=None):
    scene = room() if scene is None else scene
    rng = np.random.default_rng(1)
    n = int(seconds * fps)
    k = np.linspace(0, 1, n)
    ang = np.radians(degrees) * (k + wobble * np.sin(k * 12) / 12)
    ang = np.concatenate([np.zeros(int(still * fps)), ang]) * direction + 1.0
    u = np.arange(W) - (W - 1) / 2
    v = (np.arange(H) - (H - 1) / 2)[:, None]
    phi = np.arctan(u / FOCAL)[None]
    out = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), fps, (W, H))
    out.set(cv2.VIDEOWRITER_PROP_QUALITY, 98)
    y = np.broadcast_to(v * np.cos(phi) + scene.shape[0] / 2, (H, W)).astype(np.float32)
    wrapped = np.hstack([scene, scene[:, :600]])
    for a in ang:
        x = np.broadcast_to(((phi + a) * FOCAL) % scene.shape[1], (H, W)).astype(np.float32)
        f = cv2.remap(wrapped, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        out.write(np.clip(f + rng.normal(0, noise, f.shape) if noise else f, 0, 255).astype(np.uint8))
    out.release()
    return path


def likeness(img, scene, direction=1):
    """Best match against the room at any starting point, 1 is identical."""
    mid = lambda a: cv2.cvtColor(a[a.shape[0] // 2 - 150:a.shape[0] // 2 + 150], cv2.COLOR_BGR2GRAY)
    a = cv2.resize(mid(img), (scene.shape[1], 300))
    s = mid(scene)
    return cv2.minMaxLoc(cv2.matchTemplate(np.hstack([s, s]), a, cv2.TM_CCOEFF_NORMED))[1]


@pytest.mark.parametrize("direction", [1, -1])
def test_full_circle(tmp_path, direction):
    img, t = stitch(film(tmp_path / "v.avi", direction=direction))
    assert t.closed and t.direction == direction
    assert t.focal == pytest.approx(FOCAL, rel=0.01)
    assert likeness(img, room()) > 0.95


def test_uneven_hand_and_a_slow_start(tmp_path):
    img, t = stitch(film(tmp_path / "v.avi", wobble=0.35, still=1.5))
    assert t.closed and t.first >= 40
    assert likeness(img, room()) > 0.95


def test_quarter_turn(tmp_path):
    img, t = stitch(film(tmp_path / "v.avi", degrees=90, seconds=3), turn=90)
    assert not t.closed
    assert img.shape[1] == pytest.approx(np.pi / 2 * FOCAL, rel=0.03)


def test_adding_frames_cuts_noise(tmp_path):
    clean, noisy = film(tmp_path / "a.avi"), film(tmp_path / "b.avi", noise=18)
    t = measure(clean)
    from stitch.core import picture
    err = {n: np.std(picture(noisy, t, n).astype(float) - picture(clean, t, n)) for n in (1, 4)}
    assert err[4] < 0.65 * err[1]


def test_a_cat_walking_with_the_lens_gets_longer(tmp_path):
    """The point of the whole camera: half the lens speed makes it twice as long."""
    path = tmp_path / "v.avi"
    scene, fps, secs, size = room(), 30, 12, 90
    out = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), fps, (W, H))
    wide = np.hstack([scene, scene, scene])
    u = np.arange(W) - (W - 1) / 2
    phi = np.arctan(u / FOCAL)[None]
    y = np.broadcast_to((np.arange(H) - (H - 1) / 2)[:, None] * np.cos(phi) + scene.shape[0] / 2, (H, W)).astype(np.float32)
    for i in range(fps * secs):
        a = np.radians(380) * i / (fps * secs) * FOCAL
        f = wide.copy()
        left = int(700 + a / 2)
        cv2.rectangle(f, (left, 235), (left + size, 275), (255, 0, 255), -1)
        x = np.broadcast_to(phi * FOCAL + a + 0.0, (H, W)).astype(np.float32) + 300
        out.write(cv2.remap(f, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
    out.release()
    img, _ = stitch(path)
    b, g, r = [img[H // 2 + 40].astype(int)[:, c] for c in range(3)]
    length = ((b > 180) & (r > 180) & (g < 90)).sum()
    assert length == pytest.approx(2 * size, rel=0.1)


def test_says_so_when_nothing_turns(tmp_path):
    with pytest.raises(StitchError):
        stitch(film(tmp_path / "v.avi", degrees=0, seconds=2))
