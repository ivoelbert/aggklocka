# The plan

Each version answers one question. Don't start the next until the answer is yes.

## 0. A phone on something that spins

**Is it still fun with real people?** Needs no parts, only the software in this repo.

- [ ] Film one smooth turn with people around a table
- [ ] Make the picture
- [ ] Do people want to do it again?

## 1. The ugly egg

**Can we get sharp, clean pictures from one smooth turn?** 120 mm, printed, with a motor. This is what `hardware/` and `firmware/` describe.

- [ ] Before printing: check on a bare Pi Zero 2 W that the camera really gives 120 frames a second at 1536 × 864 while we copy strips, without dropping any
- [ ] Measure the parts, correct `model.py`, print
- [ ] Clutch: the motor turns the top, and a hand can still wind it
- [ ] Is the motor smooth enough, or do we see its steps?
- [ ] A picture at a real dinner, in the evening

## 2. The wind-up egg

**Can a spring do it?** Same pictures, no motor. See [the spring](spring.md).

- [ ] A bench model: spring, gears and fan, with a dead weight for the camera
- [ ] A full turn in 12 seconds, as even as the motor
- [ ] Ticking, and a real bell

## 3. The small egg

**Does it fit in 84 mm?** Needs its own circuit board and a smaller camera computer.

- [ ] 3,000 pixels tall: find a sensor and processor that can do it
- [ ] The picture gets to a phone without a fuss
- [ ] Twenty eggs for twenty tables

## After that

Making it a product means moulds, safety certification for the battery and radio, and a price people will pay. It is worth thinking about once twenty people refuse to give theirs back.
