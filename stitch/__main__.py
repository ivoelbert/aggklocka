import argparse
import sys

import cv2
import numpy as np

from .core import StitchError, stitch


def main():
    p = argparse.ArgumentParser(prog="python -m stitch", description="Turn a video of one smooth turn into a panorama.")
    p.add_argument("video", help="a video, or the .npz file the egg saves")
    p.add_argument("picture", nargs="?", default="panorama.jpg")
    p.add_argument("--turn", type=float, help="degrees turned, if it wasn't a full circle")
    p.add_argument("--stack", type=int, help="frames added up per column: more is cleaner, but blurs people who move (default: what fits in 1/30 s)")
    a = p.parse_args()
    try:
        img, t = stitch(a.video, a.turn, a.stack)
    except StitchError as e:
        sys.exit(str(e))
    if not cv2.imwrite(a.picture, img, [cv2.IMWRITE_JPEG_QUALITY, 93]):
        sys.exit(f"Couldn't write {a.picture}.")
    deg = np.degrees(t.angle[t.last]) if not t.closed else 360
    sec = (np.searchsorted(t.angle, np.radians(deg)) - t.first) / t.fps
    print(f"{a.picture}: {img.shape[1]} x {img.shape[0]}, {deg:.0f} degrees in {sec:.1f} s, turning {'right' if t.direction > 0 else 'left'}")
    if not t.closed and a.turn is None:
        print("No full circle found, so the width is a guess. If you know the angle, pass --turn.")


if __name__ == "__main__":
    main()
