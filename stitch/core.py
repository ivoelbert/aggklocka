"""Turn a video of one smooth turn into an äggklocka picture.

Every output column is taken from the moment the lens pointed at it, so time runs
along the picture: that is what stretches a cat that walks with the lens.
"""
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

TRACK_HEIGHT = 480  # motion is measured on small frames, the picture uses full ones


class StitchError(Exception):
    """The video can't be used, with a reason a person can act on."""


@dataclass
class Turn:
    angle: np.ndarray   # radians the lens has turned at each frame, always growing
    lift: np.ndarray    # vertical wobble in full-size pixels
    focal: float        # full-size pixels
    direction: int      # +1 when the lens turns right, -1 when it turns left
    first: int
    last: int
    closed: bool        # the lens came back to where it started
    fps: float


def frames(path):
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise StitchError(f"Can't open {path}.")
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                return
            yield frame
    finally:
        cap.release()


def _small_gray(frame):
    scale = min(1.0, TRACK_HEIGHT / frame.shape[0])
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    return cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA), scale


def _track(a, b):
    """Matching points in two frames, kept only if they also track back."""
    pts = cv2.goodFeaturesToTrack(a, 400, 0.01, 7)
    if pts is None:
        return np.empty((0, 2)), np.empty((0, 2))
    opts = dict(winSize=(21, 21), maxLevel=4)
    fwd, ok1, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None, **opts)
    back, ok2, _ = cv2.calcOpticalFlowPyrLK(b, a, fwd, None, **opts)
    good = (ok1.ravel() == 1) & (ok2.ravel() == 1) & (np.abs(pts - back).max(axis=2).ravel() < 0.5)
    return pts[good, 0], fwd[good, 0]


def _step(match, cx, focal):
    """Angle between two frames. The median ignores people who move by themselves."""
    p, q = match
    if len(p) < 8:
        return np.nan
    return float(np.median(np.arctan((p[:, 0] - cx) / focal) - np.arctan((q[:, 0] - cx) / focal)))


def _fill(steps):
    bad = np.isnan(steps)
    if bad.mean() > 0.3:
        raise StitchError("Too little detail to follow the turn. Film in a brighter room with more in view.")
    idx = np.arange(len(steps))
    return np.interp(idx, idx[~bad], steps[~bad])


def _solve_focal(matches, cx, target, guess):
    """The focal length at which the measured steps add up to a known angle."""
    lo, hi = guess * 0.3, guess * 4
    for _ in range(40):
        mid = (lo + hi) / 2
        total = abs(_fill(np.array([_step(m, cx, mid) for m in matches])).sum())
        lo, hi = (mid, hi) if total > target else (lo, mid)
    return (lo + hi) / 2


def _find_return(small, first, angle):
    """The frame where the lens sees the starting view again, if it does."""
    thumb = [cv2.GaussianBlur(cv2.resize(g, (48, 84), interpolation=cv2.INTER_AREA), (0, 0), 1.2).astype(np.float32) for g in small]
    ref = thumb[first][:, 12:36]
    best, score = None, 0.0
    for i in range(first + 1, len(small)):
        # The focal length is still a guess here, so accept a wide range.
        if np.radians(200) < angle[i] - angle[first] < np.radians(560):
            s = float(cv2.minMaxLoc(cv2.matchTemplate(thumb[i], ref, cv2.TM_CCOEFF_NORMED)[:, 10:15])[1])
            if s > score:
                best, score = i, s
    return best if score > 0.75 else None


def measure(path, turn=None):
    """Follow the lens through the video. `turn` is degrees, or None to find a full circle."""
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    cap.release()
    small, scale = [], 1.0
    for f in frames(path):
        g, scale = _small_gray(f)
        small.append(g)
    if len(small) < 10:
        raise StitchError("The video is too short.")
    h, w = small[0].shape
    cx = (w - 1) / 2
    matches = [_track(a, b) for a, b in zip(small, small[1:])]
    guess = 0.85 * max(h, w)
    steps = _fill(np.array([_step(m, cx, guess) for m in matches]))
    direction = 1 if np.median(steps) > 0 else -1
    steps = steps * direction
    speed = np.median(steps[steps > np.percentile(steps, 40)])
    if speed < np.radians(0.02):
        raise StitchError("The camera doesn't seem to turn.")
    moving = np.flatnonzero(cv2.blur(steps.reshape(-1, 1), (1, 5)).ravel() > 0.35 * speed)
    first, last = int(moving[0]), int(moving[-1]) + 1
    angle = np.concatenate([[0], np.cumsum(steps)])

    closed, target, end, extra = False, None, last, (np.empty((0, 2)),) * 2
    if turn is None:
        back = _find_return(small, first, angle)
        if back is not None:
            # The match is only good to a frame, so measure what is left over.
            extra = _track(small[back], small[first])
            if len(extra[0]) >= 8:
                closed, target, end = True, 2 * np.pi, back
    else:
        target = np.radians(turn)
    focal = guess
    if target:
        span = matches[first:end] + ([extra] if closed else [])
        focal = _solve_focal(span, cx, target, guess)
    steps = _fill(np.array([_step(m, cx, focal) for m in matches])) * direction
    angle = np.concatenate([[0], np.cumsum(np.maximum(steps, 0))])
    angle -= angle[first]
    if closed:
        last = min(len(small) - 1, int(np.searchsorted(angle, 2 * np.pi + np.radians(4))))
    dy = np.array([np.median(q[:, 1] - p[:, 1]) if len(p) >= 8 else 0 for p, q in matches])
    lift = np.concatenate([[0], np.cumsum(dy)])
    n = np.arange(len(lift))
    lift = lift - np.polyval(np.polyfit(n[first:last + 1], lift[first:last + 1], 1), n)
    return Turn(angle, lift / scale, focal / scale, direction, first, last, closed, fps)


def picture(source, t, stack=None):
    """Build the picture from a video file or any series of frames.

    `stack` is how many frames share each column, to cut noise. Left alone, it is as
    many as pass in 1/30 s, so people who move don't turn into ghosts.
    """
    if stack is None:
        stack = round(t.fps / 30)
    source = frames(source) if isinstance(source, (str, Path)) else source
    width = int(round((2 * np.pi if t.closed else t.angle[t.last]) * t.focal))
    # A hand is never quite even, so each frame covers as far as the lens moved around it.
    move = np.diff(t.angle, prepend=t.angle[0], append=t.angle[-1]) * t.focal
    halves = max(stack, 1) * np.maximum(move[:-1], move[1:]) / 2
    total = weight = None
    for i, frame in enumerate(source):
        if i < t.first:
            continue
        if i > t.last:
            break
        h, w = frame.shape[:2]
        if total is None:
            total, weight = np.zeros((h, width, 3), np.float32), np.zeros(width, np.float32)
        pos, half = t.angle[i] * t.focal, halves[i]
        cols = np.arange(int(np.ceil(pos - half - 1)), int(np.floor(pos + half + 1)) + 1)
        # One pixel of slope at the edges hides the joins between frames.
        wt = np.clip(half + 1 - np.abs(cols - pos), 0, 1).astype(np.float32)
        out = cols % width if t.closed else cols
        keep = (out >= 0) & (out < width) & (wt > 0)
        # A frame past the full circle would mix the end of the turn into its start.
        if t.closed:
            keep &= (cols >= 0) & (cols < width)
        cols, wt, out = cols[keep], wt[keep], out[keep]
        if not len(cols):
            continue
        phi = (cols - pos) / t.focal * t.direction
        x = (w - 1) / 2 + t.focal * np.tan(phi)
        y = (h - 1) / 2 + (np.arange(h)[:, None] - (h - 1) / 2) / np.cos(phi)[None] + t.lift[i]
        x = np.broadcast_to(x[None], y.shape)
        part = cv2.remap(frame, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # Light adds up in linear values, not in the ones stored in a video.
        total[:, out] += (part.astype(np.float32) / 255) ** 2.2 * wt[None, :, None]
        weight[out] += wt
    seen = weight > 0
    if seen.mean() < 0.98:
        raise StitchError("The camera turned too fast to cover every column. Turn slower.")
    total[:, seen] /= weight[seen][None, :, None]
    img = (np.clip(total, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)
    img = img[:, seen]
    return img if t.direction > 0 else img[:, ::-1]


def stitch(path, turn=None, stack=None):
    if str(path).endswith(".npz"):
        from .strips import load
        strips, t = load(path)
        return picture(strips, t, stack), t
    t = measure(path, turn)
    return picture(path, t, stack), t
