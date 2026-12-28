// Draws the printed parts for the README. Needs `npm install` in simulator/ first.
//   node hardware/render.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const here = new URL('.', import.meta.url), need = createRequire(new URL('../simulator/package.json', here));
const { chromium } = need('playwright'), { build } = need('esbuild');
const stl = f => fs.readFileSync(new URL('stl/' + f + '.stl', here)).toString('base64');
const printed = { base: '#f4f1ea', clutch: '#d9532c', deck: '#2f8f7a', spine: '#7fae9f', camera_mount: '#7fae9f', driver_mount: '#7fae9f', shell: '#f4f1ea', yolk: '#ffae00' };
const bought = { bearing: '#b9c0c2', motor: '#aeb8bd', pi: '#1f7a4d', battery: '#8d97a0', boost: '#2b4c86', camera: '#25302f', driver: '#2b4c86', gyro: '#2b4c86' };
const data = JSON.stringify({ ...Object.fromEntries(Object.entries(printed).map(([k, c]) => [k, [c, stl(k)]])), ...Object.fromEntries(Object.entries(bought).map(([k, c]) => [k, [c, stl('reference/' + k)]])) });
const src = `import * as THREE from 'three'; import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'; import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'; import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(1650, 1000); document.body.append(r.domElement); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true;
const s = new THREE.Scene(); s.background = new THREE.Color('#cfe1dc'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .6; const l = new THREE.DirectionalLight('#fff4e0', 2.2); l.position.set(260, -300, 500); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 1, far: 1200 }); l.shadow.normalBias = .6; s.add(l);
const D = ${data}, L = new STLLoader();
const put = (k, x, y, z) => { const [c, b] = D[k], m = new THREE.Mesh(toCreasedNormals(L.parse(Uint8Array.from(atob(b), q => q.charCodeAt(0)).buffer), .5), new THREE.MeshStandardMaterial({ color: c, roughness: .5, side: THREE.DoubleSide })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; s.add(m); };
// whole, open, apart
for (const k in D) { put(k, -175, -175, 0); if (k !== 'shell' && k !== 'yolk') put(k, 0, 0, 0); }
const up = { base: 0, bearing: 28, clutch: 50, deck: 62, motor: 88, gyro: 88, driver: 88, driver_mount: 88, spine: 88, pi: 88, battery: 88, boost: 88, camera_mount: 88, camera: 88, shell: 185, yolk: 185 }; for (const k in up) put(k, 190, 190, up[k] - 60);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: .16 })); floor.position.z = -61; floor.receiveShadow = true;
const cam = new THREE.PerspectiveCamera(20.5, 1.65, 10, 5000); cam.up.set(0, 0, 1); cam.position.set(900, -900, 430); cam.lookAt(0, 0, 92); r.render(s, cam); window.done = 1;`;
const js = await build({ stdin: { contents: src, resolveDir: new URL('../simulator', here).pathname }, bundle: true, format: 'iife', write: false, minify: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1650, height: 1000 } }); p.on('pageerror', e => console.log(e.message));
await p.setContent('<style>body{margin:0}canvas{display:block}</style><body></body>'); await p.addScriptTag({ content: js.outputFiles[0].text }); await p.waitForFunction(() => window.done, null, { timeout: 90000 }); await p.screenshot({ path: new URL('prototype.png', here).pathname }); await b.close();
