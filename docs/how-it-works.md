# How it works

## Slices of time

Every column of the picture is taken at the moment the lens points at it. Something that stands still comes out normal. Something that walks along with the lens stays in front of it longer and gets wider: at half the speed of the lens, twice as wide. `tests/test_stitch.py` checks exactly that.

## Sharp without stopping

The lens turns 30° a second, so the room slides across the sensor while it looks. Two things keep the picture sharp and clean.

- **Short exposures.** At 1/500 s, a picture 1,080 pixels tall smears by about one pixel.
- **Adding frames.** One frame that short is noisy indoors. At 120 frames a second, neighbouring frames see nearly the same columns, so we shift them into place and add four of them. In a normally lit room (300 lux, f/1.8) that takes the noise from about ISO 1,350 to about ISO 340.

Adding more frames cuts noise further, but blurs people who move. Four frames span about 1/40 s.

`tools/numbers.py` does these sums for any setting. For the 3,000 pixels we want in the end, it takes about 1/1500 s, 240 frames a second and eight frames per column.

## The camera lies on its side

Camera sensors are read row by row, which normally bends things that move sideways. Mounted on its side, each row is a column of the picture, so a column is read at one instant and stays straight.

It also lets us keep only 32 rows of each frame, about 100 MB for a full circle. Whole frames would need gigabytes.

## The lens is not on the axis

It sits just behind the yolk, 52 mm out in the prototype. As it turns it also moves a little, so near and far things don't line up perfectly from one frame to the next. Because we only use a thin slice of each frame, the error stays small. This picture was stitched from a simulated video with the lens 52 mm out:

![Stitched from an off-centre video](images/off-centre.jpg)

The simulator can film with the lens at any distance, to see what it does:

```sh
cd simulator && npm install && npx playwright install chromium && npm run build
node film.mjs dist/breakfast.mp4 52
cd .. && .venv/bin/python -m stitch simulator/dist/breakfast.mp4
```

## Finding the full circle

The stitcher follows details in the room from frame to frame and takes the median, so one person walking about doesn't confuse it. When it sees the starting view again, it knows the lens has turned exactly 360°, which also tells it the focal length. No calibration needed.

On the egg itself, a gyro follows the turn.
