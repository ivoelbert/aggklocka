"""Reads the .npz file the egg saves: a thin strip per frame, and where the lens pointed."""
import cv2
import numpy as np

from .core import StitchError, Turn


def load(path):
    f = np.load(path)
    angle = np.radians(f["angle"].astype(float))        # signed: positive is turning right
    if len(angle) < 10 or np.ptp(angle) < np.radians(5):
        raise StitchError("The egg hardly turned.")
    direction = 1 if angle[-1] > angle[0] else -1
    travelled = np.maximum.accumulate((angle - angle[0]) * direction)
    closed = travelled[-1] >= np.radians(359.5)
    fps = (len(angle) - 1) / float(f["time"][-1] - f["time"][0])
    t = Turn(travelled, np.zeros(len(angle)), float(f["focal"]), direction, 0, len(angle) - 1, bool(closed), fps)
    return _decode(f["strips"], int(f["quarter_turns"])), t


def _decode(strips, quarter_turns):
    for s in strips:
        yield np.rot90(cv2.cvtColor(s, cv2.COLOR_YUV2BGR_I420), quarter_turns)
