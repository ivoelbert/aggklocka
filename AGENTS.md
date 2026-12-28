# Working on äggklocka

- Read `docs/product.md` first. What it lists as fixed is not up for change, however convenient that would be.
- Say what was really tried. Simulated, printed and "ran on a Pi" are three different things. Keep the status table in `README.md` true.
- Run `pytest` before you commit. After changing `hardware/cad/model.py`, run it to rewrite the STL and STEP files, then `node hardware/render.mjs`.
- When a real part turns out to have another size, correct the constant in `model.py` and say in the commit that it was measured.
