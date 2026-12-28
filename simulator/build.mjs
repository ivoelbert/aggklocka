import { build } from 'esbuild'; import fs from 'fs';
const o = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022' });
const b = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
let h = fs.readFileSync('src/page.html', 'utf8'); const R = { FONT: fs.readFileSync('node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2').toString('base64'), P1: b('pictures/full-circle.jpg', 'image/jpeg'), P2: b('pictures/ove-three-times.jpg', 'image/jpeg'), P3: b('pictures/quarter.jpg', 'image/jpeg'), JS: o.outputFiles[0].text.replace(/<\/script/g, '<\\/script') };
for (const k in R) h = h.split(`%%${k}%%`).join(R[k]); fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/aggklocka.html', h); console.log((h.length / 1e6).toFixed(2), 'MB');
