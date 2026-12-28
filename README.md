# äggklocka

**A panorama camera you wind up like an egg timer.** Put it on the table, twist the top, let go. It ticks back past everyone in one smooth turn and takes the picture on the way. Then it goes *ding*.

[![The egg on a breakfast table](docs/images/page.png)](https://tiny-harness.ivo-elbert1.workers.dev/pub/53OBUi2TSFOR4wwMMX0MAh1IzW6PY0a6vV1-uBY2fMMnS5WbJdxKBEtjojioKtZo)

### [▶ Try it in the browser](https://tiny-harness.ivo-elbert1.workers.dev/pub/53OBUi2TSFOR4wwMMX0MAh1IzW6PY0a6vV1-uBY2fMMnS5WbJdxKBEtjojioKtZo)

(You can also [build the page yourself](simulator/).)

## Why it's fun

![One picture with Ove in it three times](simulator/pictures/ove-three-times.jpg)

The picture is twelve seconds long. The left edge is older than the right one, so:

- **You can be in it twice.** Once the lens has passed you, run around behind it.
- **Things that walk along with the lens get longer.** The cat is not that long.
- **Nobody has to be the photographer.** It starts itself, and you hear when it's done.

This picture comes from the simulator. Making the first one with a real egg is what this repo is for.

## Where we are

| | What | Status |
|---|---|---|
| [`simulator/`](simulator/) | The page, and a virtual breakfast to film | Works |
| [`stitch/`](stitch/) | Turns a video of one smooth turn into a picture | Works on simulated video. Needs a real one |
| [`hardware/`](hardware/) | 3D-printable parts, parts list, wiring, assembly | Fits on the computer. **Nothing printed yet** |
| [`firmware/`](firmware/) | Winding, turning, filming, on a Raspberry Pi | Logic is tested. **Never run on a real Pi** |
| [`docs/`](docs/) | What the product is, the sums, the plan | |

![The first prototype, whole, open and in pieces](hardware/prototype.png)

The first prototype is 120 mm wide instead of 84, so that ordinary parts fit, and it has a motor where the spring will go. You still wind it by hand.

## Start here: no hardware needed

1. Stand a phone upright on something that spins, in a bright room with friends around it.
2. Film while someone turns it once, smoothly, in about 12 seconds. Go a little past the full circle. Make somebody run.
3. Make the picture:

```sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m stitch turn.mp4 breakfast.jpg
```

It finds the full circle and works out the lens by itself. If you turned less, say how much: `--turn 90`. If the picture is grainy, try `--stack 4`. It gets cleaner, but people who move get blurry.

## Then build one

1. Read the [plan](docs/plan.md). It says what each version has to prove.
2. Buy the [parts](hardware/parts.csv), measure them, and correct the sizes at the top of [`model.py`](hardware/cad/model.py).
3. [Print and assemble](hardware/), [wire it up](hardware/electronics/wiring.md), [start the firmware](firmware/).

## Checks

```sh
.venv/bin/python -m pytest              # stitching, firmware logic, and whether the parts fit
.venv/bin/python hardware/cad/model.py    # check the fit and write new STL files
.venv/bin/python tools/numbers.py       # blur, noise and picture size for other settings
```

*Äggklocka* is Swedish for egg timer.

## License

[MIT](LICENSE), for everything in here: software, 3D models and documents. Build your own egg, sell it if you like, and keep the copyright notice.
