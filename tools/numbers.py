"""The sums behind the design. Run it, change a number, run it again.

    python tools/numbers.py --height 1080 --shutter 500 --fps 120 --stack 4
"""
import argparse
import math


def numbers(height=1080, shutter=500, fps=120, stack=4, seconds=12, up=32, down=21, lux=300, stop=1.8):
    focal = height / (math.tan(math.radians(up)) + math.tan(math.radians(down)))
    speed = 2 * math.pi * focal / seconds                 # pixels per second past the middle of the sensor
    ev = math.log2(lux / 2.5)                             # brightness of the room, at ISO 100
    iso = 100 * 2 ** (math.log2(stop ** 2 * shutter) - ev)
    return {
        "picture width (px)": round(2 * math.pi * focal),
        "blur while exposing (px)": round(speed / shutter, 2),
        "turn between frames (px)": round(speed / fps, 1),
        "ISO of one frame": round(iso),
        "noise like ISO, after adding": round(iso / stack),
        "time per column (s)": round((stack - 1) / fps + 1 / shutter, 3),
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for name, value, text in [
        ("height", 1080, "picture height in pixels"), ("shutter", 500, "500 means 1/500 s"),
        ("fps", 120, "frames per second"), ("stack", 4, "frames added per column"),
        ("seconds", 12, "seconds for a full circle"), ("lux", 300, "room light: about 100 dim, 300 normal, 10000 outdoors"),
        ("stop", 1.8, "aperture of the lens"),
    ]:
        p.add_argument("--" + name, type=type(value), default=value, help=text)
    for key, value in numbers(**vars(p.parse_args())).items():
        print(f"{key:30} {value:>8}")
