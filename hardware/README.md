# Hardware

![Whole, open and in pieces](prototype.png)

**Nothing here has been printed yet.** The parts fit on the computer: `cad/model.py` checks that nothing collides, that the top can turn, and that nothing gets in front of the lens. The bought parts are modelled from their usual published sizes, and cheap boards vary. Measure yours first, and correct the constants at the top of the file.

- `cad/model.py` is the design. Change it there.
- `cad/aggklocka.step` opens in Fusion, FreeCAD or Onshape.
- `stl/` has the parts to print. `stl/reference/` has the bought parts, for looking only.
- [`parts.csv`](parts.csv) is the shopping list, [`electronics/wiring.md`](electronics/wiring.md) the wiring.

## How it goes together

The base stands still. Everything else sits on the deck and turns with it, battery included, so no cable ever twists.

The motor hangs its shaft down into the post in the middle of the base. Between them is a small **clutch** with an O-ring. The motor pushes against it to turn the top. Your hand is stronger, so when you wind, it slips. A gyro on the deck notices how far you wound.

## Printing

PLA or PETG, 0.2 mm layers, 3 walls. Print `base` and `clutch` first, and try them on the bearing and the motor before printing the big parts.

| Part | How it lies | Supports |
|---|---|---|
| `base` | on its foot | no |
| `clutch` | on its lower end | no |
| `deck` | flat side up, bearing ring down | yes, under the disc |
| `spine` | on its back, Pi posts up | under the foot |
| `camera_mount` | on its back | under the foot |
| `driver_mount` | on its back | under the foot |
| `shell` | open end down | inside, near the tip |
| `yolk` | on the side that touches the shell | yes |

## Assembly

1. Put the O-ring in the groove of the clutch and press the clutch onto the motor shaft.
2. Bolt the motor onto the deck, with the clutch through the hole.
3. Press the bearing into the ring under the deck.
4. Screw on the spine, the camera mount and the driver mount. Fit the boards. Strap the battery to the front of the spine.
5. Wire everything as in [the wiring](electronics/wiring.md), and test it on the table before you close anything.
6. Fill the bottom of the base with steel washers, glued down. The base must not turn when you wind the top. Add a rubber ring underneath.
7. Push the post of the base into the bearing, with the clutch inside the post. Nothing but friction holds the halves together, so lift the egg by its base.
8. Press the yolk into the shell. Slide the shell over the deck and fix it with three screws.

If the motor slips, use a slightly thicker O-ring. If you can't wind it without the base turning, use a thinner one or add weight.
