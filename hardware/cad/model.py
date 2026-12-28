"""The first prototype egg, as printable parts.

    python hardware/cad/model.py            check the fit, then write STL and STEP files
    python hardware/cad/model.py --check    only check the fit

Millimetres. Z is up and the lens looks along +X. The turning axis is X=0, Y=0.
The real egg is 84 mm wide. This one is SCALE times bigger so ordinary parts fit.
"""
import math
import sys
from pathlib import Path

import cadquery as cq

SCALE = 120 / 84
WALL = 2.4
PLAY = 0.3                      # gap between printed parts that must fit together
SEAM = 29 * SCALE               # the line where the top half turns
GAP = 1.0                       # daylight between the halves
LENS_Z = 58 * SCALE
TOP = 100 * SCALE

# Bought parts. Measure yours before printing.
BEARING = dict(inner=25.0, outer=37.0, height=7.0)          # 6805-2RS
MOTOR = dict(d=28.0, h=19.0, offset=8.0, ears=35.0, shaft=5.0, flats=3.0)   # 28BYJ-48
PI = dict(l=65.0, w=30.0, t=6.0, hx=58.0, hy=23.0)          # Raspberry Pi Zero 2 W
CAM = dict(w=25.0, h=24.0, hx=21.0, hy=12.5, depth=11.5)    # Camera Module 3
BATTERY = dict(w=34.0, l=50.0, t=6.5)
BOOST = dict(w=36.0, h=23.0, t=6.0)
DRIVER = dict(w=32.0, h=35.0, t=12.0)                       # ULN2003 board
GYRO = dict(w=21.0, h=16.0, t=4.0)

DECK_Z = SEAM + GAP             # underside of the turning floor
DECK_T = 3.2
SEAT_TOP = DECK_Z               # top of the bearing sits level with the deck's underside
SEAT = SEAT_TOP - BEARING["height"]
MOTOR_Z = DECK_Z + DECK_T
BORE = 17.0                     # hole in the post, the clutch grips its wall
PUPIL_X = 52.0                  # how far the lens sits from the axis


def radius(z, inset=0.0):
    """Outside of the egg at height z."""
    y = z / SCALE
    c = max(-1.0, min(1.0, (46 - y) / 54))
    return max(0.0, 41.5 * math.sqrt(1 - c * c) * (1 + 0.13 * c) * SCALE - inset)


def egg(z0, z1, inset=0.0, n=26):
    """Solid of revolution between two heights."""
    pts = [(radius(z0 + (z1 - z0) * i / n, inset), z0 + (z1 - z0) * i / n) for i in range(n + 1)]
    w = cq.Workplane("XZ").moveTo(0, z0).lineTo(*pts[0]).spline(pts[1:], includeCurrent=True)
    if pts[-1][0] > 1e-6:
        w = w.lineTo(0, z1)
    return w.close().revolve(360, (0, 0, 0), (0, 1, 0))


def rod(d, z0, z1, x=0.0, y=0.0):
    return cq.Workplane("XY", origin=(x, y, z0)).circle(d / 2).extrude(z1 - z0)


def block(x, y, z):
    """Box from (min, max) pairs."""
    return cq.Workplane("XY").box(x[1] - x[0], y[1] - y[0], z[1] - z[0], centered=False).translate((x[0], y[0], z[0]))


def pin(axis, d, at, length):
    plane = {"X": "YZ", "Y": "XZ"}[axis]
    return cq.Workplane(plane, origin=at).circle(d / 2).extrude(length if axis == "X" else -length)


# ---------- printed parts ----------

def base():
    """Stands still. The post in the middle carries the bearing and is gripped by the clutch."""
    b = egg(0, SEAM).cut(egg(3.0, SEAM + 1, WALL).intersect(rod(300, 3.0, SEAM + 1)))
    b = b.union(rod(BEARING["inner"] + 4, 0, SEAT)).union(rod(BEARING["inner"] - 0.1, 0, SEAT_TOP - 0.4))
    b = b.cut(rod(BORE, 8, SEAM + 5))
    # a degree scale: a notch every 10 degrees, longer every 30
    for d in range(0, 360, 10):
        deep = 5.0 if d % 30 == 0 else 2.6
        notch = block((radius(SEAM) - 0.8, radius(SEAM) + 3), (-0.5, 0.5), (SEAM - deep, SEAM + 1))
        b = b.cut(notch.rotate((0, 0, 0), (0, 0, 1), d))
    return b


def clutch():
    """Pressed on the motor shaft. An O-ring in the groove rubs inside the post.

    The motor can drive through it, and a hand can slip it. That slip is the winding.
    """
    top = MOTOR_Z - 2.2
    h = rod(BORE - 1.0, top - 9.5, top)
    groove = rod(BORE + 5, top - 7.2, top - 4.8).cut(rod(13.0, top - 7.2, top - 4.8))
    d = MOTOR["shaft"] + 0.15
    shaft = rod(d, top - 20, top + 1).intersect(block((-(MOTOR["flats"] + 0.15) / 2, (MOTOR["flats"] + 0.15) / 2), (-9, 9), (0, 200)))
    # the shaft is round near the motor and only flat further down
    return h.cut(groove).cut(shaft).cut(rod(d, top - 2.4, top + 1))


def deck():
    """The floor of the turning half: bearing below, motor and boards above."""
    d = rod(2 * (radius(DECK_Z, WALL) - PLAY), DECK_Z, MOTOR_Z)
    d = d.union(rod(BEARING["outer"] + 6, SEAT + 0.4, DECK_Z)).cut(rod(BEARING["outer"] + 0.1, 0, SEAT_TOP))
    d = d.cut(rod(BORE + 5, 0, MOTOR_Z + 1)).cut(rod(32.5, DECK_Z - 1, DECK_Z + 0.8))   # only the outer ring may touch
    m = MOTOR["offset"]
    for s in (-1, 1):
        d = d.cut(rod(3.4, 0, MOTOR_Z + 1, m, s * MOTOR["ears"] / 2))
        d = d.cut(rod(2.6, DECK_Z, MOTOR_Z + 1, -20, s * 11))            # spine foot
        d = d.cut(rod(2.6, DECK_Z, MOTOR_Z + 1, 45, s * 13))             # camera foot
        d = d.cut(rod(2.6, DECK_Z, MOTOR_Z + 1, s * 7.5 + 6, -40))       # gyro
        d = d.cut(rod(2.6, DECK_Z, MOTOR_Z + 1, s * 10 + 8, 40))         # driver foot
    # three lugs for the screws that hold the shell
    for a in (90, 210, 330):
        r = radius(DECK_Z + 6, WALL) - PLAY - 0.4
        lug = block((r - 7, r), (-5, 5), (MOTOR_Z - 0.1, MOTOR_Z + 9)).cut(pin("X", 2.6, (r - 8, 0, MOTOR_Z + 5), 10))
        d = d.union(lug.rotate((0, 0, 0), (0, 0, 1), a))
    return d


def spine():
    """Upright plate: computer on the back, battery and charger on the front."""
    z0 = MOTOR_Z
    p = block((-17.4, -15), (-16.5, 16.5), (z0, z0 + 73))
    p = p.union(block((-25, -15), (-16.5, 16.5), (z0, z0 + 3)))
    for s in (-1, 1):
        p = p.cut(rod(3.4, z0 - 1, z0 + 4, -20, s * 11))
        for z in (0, PI["hx"]):                                          # M2.5 posts for the Pi
            at = (-20.4, s * PI["hy"] / 2, z0 + 11 + z)
            p = p.union(pin("X", 5.5, at, 3.2)).cut(pin("X", 2.1, (-21, at[1], at[2]), 8))
    for z in (28, 56):                                                    # slots for the battery strap
        for s in (-1, 1):
            p = p.cut(block((-18, -14), (s * 9 - 5, s * 9 + 5), (z0 + z, z0 + z + 2.5)))
    return p


def camera_mount():
    """Holds the camera on its side, so its long edge is the height of the picture."""
    z0, x = MOTOR_Z, PUPIL_X - CAM["depth"]
    m = block((x - 2.6, x), (-12.5, 16), (z0, LENS_Z + 14)).union(block((x - 2.6, x + 9.5), (-17, 17), (z0, z0 + 3)))
    m = m.cut(block((x - 3, x + 1), (-9.8, -3), (LENS_Z - 9.5, LENS_Z + 9.5)))      # room for the connector and cable
    for s in (-1, 1):
        m = m.cut(rod(3.4, z0 - 1, z0 + 4, 45, s * 13))
        for y in (0, CAM["hy"]):          # one pair of holes is level with the lens
            m = m.cut(pin("X", 1.7, (x - 4, y, LENS_Z + s * CAM["hx"] / 2), 8))
    return m


def driver_mount():
    z0 = MOTOR_Z
    m = block((-10, 26), (41.0, 43.0), (z0, z0 + 36)).union(block((-6, 22), (35.5, 43), (z0, z0 + 3)))
    for s in (-1, 1):
        m = m.cut(rod(3.4, z0 - 1, z0 + 4, s * 10 + 8, 40))
        for z in (5, 31.5):
            m = m.cut(pin("Y", 2.6, (8 + s * 14.0, 40, z0 + z), 5))
    return m


def shell():
    """The top you twist."""
    s = egg(DECK_Z, TOP).cut(egg(DECK_Z - 0.01, TOP - WALL * 1.3, WALL))
    s = s.cut(pin("X", 30.0, (30, 0, LENS_Z), 60))
    for a in (90, 210, 330):
        hole = pin("X", 3.4, (30, 0, MOTOR_Z + 5), 60).union(pin("X", 6.2, (radius(MOTOR_Z + 5) - 1.3, 0, MOTOR_Z + 5), 9))
        s = s.cut(hole.rotate((0, 0, 0), (0, 0, 1), a))
    return s


def yolk():
    """The ring around the lens. Print it in yellow. This is not optional."""
    r = cq.Workplane("XZ").polyline([(12.0, 0), (14.8, 0), (14.8, 6.2), (25, 6.2), (25, 8)]).threePointArc((21.5, 13.5), (17, 14.6)).lineTo((12.6), 13.2).close()
    ring = r.revolve(360, (0, 0, 0), (0, 1, 0))
    ring = ring.rotate((0, 0, 0), (0, 1, 0), 90).translate((radius(LENS_Z) - 11.0, 0, LENS_Z))
    # the back follows the curve of the shell
    return ring.cut(egg(SEAM, TOP).cut(pin("X", 30.0, (0, 0, LENS_Z), 90)))


# ---------- bought parts, as simple blocks to check against ----------

def bought():
    m, z = MOTOR["offset"], MOTOR_Z
    motor = rod(MOTOR["d"], z, z + MOTOR["h"], m).union(block((m, m + 17), (-8.8, 8.8), (z, z + MOTOR["h"])))
    motor = motor.union(block((m - 3.5, m + 3.5), (-21, 21), (z, z + 0.9))).union(rod(9, z - 1.5, z)).union(rod(4.9, z - 9.5, z).intersect(block((-1.45, 1.45), (-9, 9), (0, 200))))
    x = PUPIL_X - CAM["depth"]
    cam = block((x, x + 1.1), (-9.5, CAM["h"] - 9.5), (LENS_Z - CAM["w"] / 2, LENS_Z + CAM["w"] / 2)).union(pin("X", 10.5, (x, 0, LENS_Z), CAM["depth"]))
    return {
        "bearing": rod(BEARING["outer"], SEAT, SEAT_TOP).cut(rod(BEARING["inner"], SEAT, SEAT_TOP)),
        "motor": motor,
        "pi": block((-20.4 - PI["t"], -20.4), (-PI["w"] / 2, PI["w"] / 2), (z + 7.5, z + 7.5 + PI["l"])),
        "battery": block((-15, -15 + BATTERY["t"]), (-17, 17), (z + 24, z + 24 + BATTERY["l"])),
        "boost": block((-15, -15 + BOOST["t"]), (-18, 18), (z + 0.5, z + 0.5 + BOOST["h"])),
        "camera": cam,
        "driver": block((8 - DRIVER["w"] / 2, 8 + DRIVER["w"] / 2), (41 - DRIVER["t"], 41), (z + 3.2, z + 3.2 + 31.5)),
        "gyro": block((6 - 10.5, 6 + 10.5), (-45, -45 + 16), (z, z + GYRO["t"])),
    }


PRINTED = dict(base=base, clutch=clutch, deck=deck, spine=spine, camera_mount=camera_mount, driver_mount=driver_mount, shell=shell, yolk=yolk)
STILL = {"base"}


def overlap(a, b):
    common = a.intersect(b)
    return common.val().Volume() if common.vals() else 0.0


def view_cone():
    """What the lens must see: 33 degrees up and down, 4 to each side."""
    n, far = 0.5, 60.0
    def face(d):
        z, y = 2.5 + d * math.tan(math.radians(33)), 2.5 + d * math.tan(math.radians(4))
        return 2 * y, 2 * z
    a, b = face(n), face(far)
    return cq.Workplane("YZ", origin=(PUPIL_X + n, 0, LENS_Z)).rect(*a).workplane(offset=far - n).rect(*b).loft()


def check(parts, stuff):
    problems = []
    everything = {**parts, **stuff}
    names = list(everything)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            v = overlap(everything[a], everything[b])
            if v > 1.0:
                problems.append(f"{a} and {b} overlap by {v:.0f} mm3")
    cone = view_cone()
    for name, part in everything.items():
        if name != "camera" and (v := overlap(part, cone)) > 0.5:
            problems.append(f"{name} is in the picture ({v:.0f} mm3)")
    for name, part in parts.items():
        if len(part.solids().vals()) != 1 or not part.val().isValid():
            problems.append(f"{name} is not one clean solid ({len(part.solids().vals())} pieces)")
    # turn the top half and make sure nothing hits the base
    for name, part in everything.items():
        if name in STILL or name == "bearing":
            continue
        for a in (45, 90, 180):
            v = overlap(part.rotate((0, 0, 0), (0, 0, 1), a), parts["base"])
            if v > 1.0:
                problems.append(f"{name} hits the base at {a} degrees ({v:.0f} mm3)")
                break
    return problems


def main():
    parts = {k: f() for k, f in PRINTED.items()}
    problems = check(parts, bought())
    for k, p in parts.items():
        bb = p.val().BoundingBox()
        print(f"{k:14} {bb.xlen:6.1f} x {bb.ylen:5.1f} x {bb.zlen:5.1f} mm  {p.val().Volume() / 1000:6.1f} cm3")
    print("\n".join(problems) or "Everything fits, and the lens has a clear view.")
    if "--check" not in sys.argv:
        out = Path(__file__).parents[1]
        asm = cq.Assembly(name="aggklocka")
        for k, p in parts.items():
            cq.exporters.export(p, str(out / "stl" / f"{k}.stl"), tolerance=0.06, angularTolerance=0.12)
            asm.add(p, name=k)
        for k, p in bought().items():
            cq.exporters.export(p, str(out / "stl" / "reference" / f"{k}.stl"), tolerance=0.1, angularTolerance=0.2)
            asm.add(p, name=k, color=cq.Color(0.3, 0.5, 0.45))
        asm.export(str(out / "cad" / "aggklocka.step"))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
