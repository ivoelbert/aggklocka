# Simulator

The page people can play with, and a virtual breakfast to film.

```sh
npm install
npm run build                       # writes dist/aggklocka.html, one file that works anywhere
npx playwright install chromium     # once, only for filming
node film.mjs dist/breakfast.mp4 52 # films it with the lens 52 mm off the axis (needs ffmpeg)
```

`src/world.js` is the room, `src/people.js` the guests, `src/egg.js` the camera and `src/main.js` the winding. The pictures in `pictures/` were taken in the simulator, and the page and the tests use them.
