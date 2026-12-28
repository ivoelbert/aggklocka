import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Batch, canvasTex, D, V, at, clamp, ease } from './util.js';
import { Person, CAST } from './people.js';
import { makeEgg } from './egg.js';
const F = -.74, W = 2.9, C = 1.95;
const WALL = '#b5d0ca';
function wallBase(b, holes) {
  const H = C - F; if (!holes) b.box(W * 2 + .12, H, .06, WALL, [0, F + H / 2, -W - .03]);
  else { const [x0, x1, y0, y1] = holes; b.box(x0 + W, H, .06, WALL, [(-W + x0) / 2, F + H / 2, -W - .03]); b.box(W - x1, H, .06, WALL, [(W + x1) / 2, F + H / 2, -W - .03]); b.box(x1 - x0, y0 - F, .06, WALL, [(x0 + x1) / 2, (F + y0) / 2, -W - .03]); b.box(x1 - x0, C - y1, .06, WALL, [(x0 + x1) / 2, (C + y1) / 2, -W - .03]); }
  b.box(W * 2, .1, .025, '#f3f1ea', [0, F + .05, -W + .012]);
}
const plant = (b, x, y, z, s, pot = '#d06a43', leaf = '#2f7a4c') => { b.cyl(.09 * s, .065 * s, .14 * s, pot, [x, y + .07 * s, z]); for (let i = 0; i < 16; i++) { const a = i * 2.4, k = .35 + (i % 5) * .13; b.add(new THREE.SphereGeometry(.07 * s, 10, 8), i % 3 ? leaf : '#4b9a5c', [x + Math.sin(a) * .13 * s * k * 1.6, y + (.2 + .045 * (i % 7)) * s, z + Math.cos(a) * .13 * s * k * 1.6], [Math.cos(a) * .7, 0, -Math.sin(a) * .7], [.55, 1.5, .3]); } };
export function buildWorld(renderer) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#b9d2cd');
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
  scene.add(new THREE.HemisphereLight('#f3fbff', '#c9a987', 1.25));
  const sun = new THREE.DirectionalLight('#fff0d2', 2.7); sun.position.set(-3.2, 3.1, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 9 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 5; scene.add(sun);
  // floor
  const boards = canvasTex(1024, 1024, (g, w) => { const cs = ['#c79a6b', '#bf9062', '#cda274', '#c4966a']; for (let i = 0; i < 12; i++) for (let j = -1; j < 3; j++) { g.fillStyle = cs[(i * 7 + j * 5 + 20) % 4]; g.fillRect(i * w / 12, (j + (i % 3) / 3) * w / 2, w / 12 - 2, w / 2 - 2); } });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5).translate(.17, .23, 0), new THREE.MeshStandardMaterial({ map: boards, roughness: .7 })); floor.rotation.x = -Math.PI / 2; floor.position.y = F; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.75, 72), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(1024, 1024, (g, w) => { ['#e9e1cd', '#c9543c', '#e9e1cd', '#2f5f74', '#e9e1cd', '#d99a3a', '#e9e1cd'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, w / 2 * [1, .95, .87, .83, .74, .7, .66][i], 0, 7); g.fill(); }); }) })); rug.rotation.x = -Math.PI / 2; rug.position.y = F + .008; rug.receiveShadow = true; scene.add(rug);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5).translate(.17, .23, 0), new THREE.MeshStandardMaterial({ color: '#f4f3ee', emissive: '#a9b0ac' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = C; scene.add(ceil);
  const walls = [];
  const wall = (deg, fill, holes) => { const g = new THREE.Group(), b = new Batch(); wallBase(b, holes); fill(b, g); const m = b.mesh(); m.castShadow = false; g.add(m); g.rotation.y = deg * D; g.userData.out = V(-Math.sin(deg * D), 0, -Math.cos(deg * D)); scene.add(g); walls.push(g); };
  // kitchen, opposite the viewer
  wall(0, b => {
    const G = '#2e5f57', z = -W + .3;
    b.box(4.6, .82, .56, G, [-.3, F + .45, z]); b.box(4.66, .045, .62, '#e8d3ad', [-.3, F + .885, z]);
    for (let i = 0; i < 7; i++) { if (i === 4) continue; const x = -2.27 + i * .655; b.box(.6, .7, .02, '#367066', [x, F + .47, z + .285]); b.ball(.02, '#e9c05c', [x + .2, F + .72, z + .305]); }
    const sx = .35; b.box(.62, .8, .58, '#f3f1ea', [sx, F + .45, z + .012]).box(.48, .34, .02, '#2a3233', [sx, F + .42, z + .31]).box(.5, .02, .03, '#b9bfc0', [sx, F + .67, z + .325]); for (let i = 0; i < 4; i++) b.cyl(.02, .02, .03, '#2a3233', [sx - .18 + i * .12, F + .78, z + .31], [Math.PI / 2, 0, 0]);
    b.box(.6, .02, .5, '#20282a', [sx, F + .915, z]); b.cyl(.12, .11, .15, '#d9532c', [sx - .13, F + 1.0, z]).cyl(.125, .125, .015, '#e8663d', [sx - .13, F + 1.08, z]).ball(.02, '#20282a', [sx - .13, F + 1.1, z]);
    b.lathe([[.001, 0], [.1, 0], [.11, .05], [.09, .13], [.04, .16], [.001, .17]], '#e4e8e6', [sx + .15, F + .925, z]).add(new THREE.TorusGeometry(.07, .008, 8, 20, 3.14), '#20282a', [sx + .15, F + 1.06, z]);
    b.box(.56, .3, .4, '#f3f1ea', [sx, F + 1.95, -W + .2]).box(.22, .6, .22, '#f3f1ea', [sx, F + 2.35, -W + .15]);
    for (const y of [F + 1.4, F + 1.78]) b.box(2.1, .03, .24, '#d8b583', [-1.35, y, -W + .12]);
    const cs = ['#c9543c', '#f3f1ea', '#e0a93b', '#2f5f74', '#f3f1ea', '#7fae9f', '#c9543c', '#e9d9b4', '#2f5f74', '#d98f9f'];
    for (let i = 0; i < 9; i++) { b.cyl(.055, .05, .1 + (i % 3) * .03, cs[i], [-2.25 + i * .225, F + 1.47 + (i % 3) * .015, -W + .13]); if (i % 4 === 3) plant(b, -2.25 + i * .225, F + 1.795, -W + .13, .9); else b.lathe([[.001, 0], [.05, 0], [.085, .07], [.08, .075], [.001, .03]], cs[(i + 4) % 10], [-2.25 + i * .225, F + 1.795, -W + .13], undefined, [1, 1.2, 1]); }
    b.box(.26, .3, .22, '#e8c1c6', [-.75, F + 1.06, z]).box(.05, .02, .14, '#20282a', [-.79, F + 1.21, z]); // toaster
    b.box(1.0, 1.95, .62, '#f1ece0', [2.35, F + .98, z]).box(1.0, .012, .02, '#aab3b1', [2.35, F + 1.25, z + .312]).box(.025, .3, .04, '#aab3b1', [1.93, F + 1.5, z + .33]).box(.025, .4, .04, '#aab3b1', [1.93, F + .95, z + .33]);
    [['#e0a93b', 2.2, 1.55], ['#c9543c', 2.45, 1.62], ['#f7f7f2', 2.5, 1.4], ['#7fae9f', 2.15, 1.05]].forEach(([c, x, y]) => b.box(.13, .16, .006, c, [x, F + y, z + .315], [0, 0, (x * 7 % 1 - .5) * .3])); plant(b, 2.35, F + 1.96, z, 1.1, '#2f5f74');
  });
  // window, on the viewer's left
  wall(90, (b, g) => {
    const view = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 640, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#a9dcf5'); s.addColorStop(.65, '#e9f6f4'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (const [x, y, r] of [[260, 170, 40], [310, 150, 55], [370, 172, 42], [720, 120, 34], [765, 108, 46], [815, 124, 32]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#7fb491'; c.beginPath(); c.moveTo(0, 430); c.quadraticCurveTo(260, 330, 560, 420); c.quadraticCurveTo(800, 470, w, 390); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = '#c7d98c'; c.beginPath(); c.moveTo(0, 500); c.quadraticCurveTo(500, 420, w, 510); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      c.fillStyle = '#b7382c'; c.fillRect(560, 372, 120, 82); c.fillStyle = '#4a3a36'; c.beginPath(); c.moveTo(545, 376); c.lineTo(620, 322); c.lineTo(695, 376); c.fill(); c.fillStyle = '#fff'; c.fillRect(585, 396, 24, 26); c.fillRect(632, 396, 24, 58); for (const x of [380, 420, 455, 800, 850]) { c.fillStyle = '#3f7f5c'; c.beginPath(); c.moveTo(x - 26, 470); c.lineTo(x, 360); c.lineTo(x + 26, 470); c.fill(); } }), toneMapped: false })); view.position.set(0, .55, -W - .5); g.add(view);
    const x0 = -1.5, x1 = 1.5, y0 = F + .95, y1 = F + 2.3, w = '#f7f5ef', z = -W + .02, my = (y0 + y1) / 2;
    b.box(3.16, .09, .1, w, [0, y1 + .02, z]).box(3.3, .06, .26, w, [0, y0 - .02, z + .08]); for (const x of [x0, -.5, .5, x1]) b.box(.075, y1 - y0, .09, w, [x, my, z]); b.box(3, .04, .05, w, [0, y1 - .38, z]);
    b.box(3.9, .03, .03, '#d6a24a', [0, y1 + .18, z + .1]); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.cyl(.05, .055, 1.75, i % 2 ? '#f4c9a8' : '#efbd97', [s * (1.5 + i * .075), y1 - .7, z + .1]);
    plant(b, -1.05, y0 + .01, z + .1, 1); plant(b, .05, y0 + .01, z + .1, .75, '#f3f1ea', '#3f8a55'); b.lathe([[.001, 0], [.05, 0], [.075, .07], [.035, .15], [.04, .2]], '#2f5f74', [.95, y0 + .01, z + .1]); for (let i = 0; i < 5; i++) { const a = i * 1.26; b.cyl(.004, .004, .22, '#4b8a55', [.95 + Math.sin(a) * .035, y0 + .29, z + .1 + Math.cos(a) * .03], [Math.cos(a) * .2, 0, -Math.sin(a) * .2]); b.ball(.04, i % 2 ? '#e8663d' : '#f2a7b5', [.95 + Math.sin(a) * .07, y0 + .41, z + .1 + Math.cos(a) * .06], [1, .75, 1]); }
    b.box(1.5, .42, .3, '#f3f1ea', [0, F + .32, -W + .16]); for (let i = 0; i < 14; i++) b.box(.05, .4, .02, '#e2e3dd', [-.67 + i * .103, F + .32, -W + .32]);
  }, [-1.5, 1.5, F + .95, F + 2.3]);
  // books and pictures, on the right
  wall(-90, b => {
    const z = -W + .17, w = '#c98f58'; b.box(1.9, 2.1, .02, '#a56f3f', [-1.35, F + 1.05, -W + .015]); for (const x of [-2.3, -.4]) b.box(.035, 2.1, .32, w, [x, F + 1.05, z]); const cs = ['#c9543c', '#2f5f74', '#e0a93b', '#f0ead9', '#2f7a5c', '#7b5ea7', '#d98f9f', '#22333b'];
    for (let r = 0; r < 6; r++) { b.box(1.9, .03, .32, w, [-1.35, F + .03 + r * .414, z]); if (r === 5) break; let x = -2.24, i = r * 3; while (x < -.55) { i++; if ((i + r) % 11 === 5) { b.ball(.075, cs[(i + 2) % 8], [x + .1, F + .125 + r * .414, z]); x += .22; continue; } const bw = .03 + (i * 7 % 5) * .008, bh = .22 + (i * 13 % 7) * .016; b.box(bw, bh, .2, cs[(i * 5 + r) % 8], [x + bw / 2, F + .045 + r * .414 + bh / 2, z + .02], [0, 0, i % 9 === 0 ? -.09 : 0]); x += bw + .006 + (i % 9 === 0 ? .025 : 0); } }
    const pic = (x, y, pw, ph, c) => { b.box(pw, ph, .03, '#f7f5ef', [x, y, -W + .02]); b.box(pw - .07, ph - .07, .01, c, [x, y, -W + .036]); };
    pic(.55, .95, .62, .8, '#e9a13b'); b.ball(.14, '#f4f1ea', [.55, .88, -W + .042], [1.05, 1.35, .05]).ball(.075, '#ffae00', [.55, .84, -W + .05], [1, 1, .1]); pic(1.25, 1.2, .5, .36, '#2f5f74'); b.box(.42, .1, .004, '#7fae9f', [1.25, 1.1, -W + .044]).ball(.035, '#ffd9a0', [1.33, 1.25, -W + .044], [1, 1, .1]); pic(1.22, .72, .44, .44, '#c9543c'); b.ball(.1, '#f4c9a8', [1.22, .72, -W + .044], [1, 1, .05]);
    b.box(1.5, .5, .4, '#e0a93b', [1.1, F + .42, -W + .24]).box(1.5, .5, .12, '#d3992c', [1.1, F + .8, -W + .1]); for (const x of [.42, 1.78]) b.box(.13, .62, .44, '#d3992c', [x, F + .45, -W + .25]); b.box(.34, .3, .1, '#2f5f74', [.7, F + .8, -W + .26], [-.25, 0, .15]); plant(b, 2.35, F, -W + .4, 3.1, '#f3f1ea', '#2b7048');
  });
  // door and coats, behind the viewer
  wall(180, b => {
    b.box(1.0, 2.12, .05, '#f7f5ef', [-1.2, F + 1.06, -W + .02]).box(.86, 2.02, .05, '#c9543c', [-1.2, F + 1.01, -W + .04]); for (const y of [.55, 1.45]) b.box(.62, .7, .02, '#b94733', [-1.2, F + y, -W + .068]); b.ball(.032, '#e9c05c', [-.87, F + 1.0, -W + .1]);
    b.box(1.7, .09, .03, '#d8b583', [.95, F + 1.62, -W + .02]); [['#e0a93b', .3], ['#2f5f74', .72], ['#d98f9f', 1.2], ['#3b5a4a', 1.6]].forEach(([c, x], i) => { b.cyl(.012, .012, .09, '#8a6a40', [x, F + 1.62, -W + .07], [Math.PI / 2, 0, 0]); b.lathe([[.001, 0], [.19, 0], [.17, .4], [.13, .72], [.04, .84], [.001, .85]], c, [x, F + .77 - (i % 2) * .08, -W + .13], undefined, [1, 1 - (i % 2) * .08, .5]); });
    b.cyl(.2, .2, .04, '#f7f5ef', [.1, 1.35, -W + .03], [Math.PI / 2, 0, 0], 48).cyl(.17, .17, .042, '#22333b', [.1, 1.35, -W + .032], [Math.PI / 2, 0, 0], 48).box(.012, .13, .01, '#f7f5ef', [.1, 1.41, -W + .058]).box(.09, .012, .01, '#f7f5ef', [.14, 1.35, -W + .058]);
    b.box(1.5, .06, .36, '#d8b583', [.95, F + .42, -W + .2]); for (const x of [.3, 1.6]) b.box(.05, .4, .32, '#d8b583', [x, F + .2, -W + .2]); [['#22333b', .45], ['#c9543c', .85], ['#f3f1ea', 1.3]].forEach(([c, x]) => { for (const s of [-.06, .06]) b.add(new THREE.CapsuleGeometry(.045, .13, 6, 10), c, [x + s, F + .05, -W + .22], [Math.PI / 2, 0, 0]); }); plant(b, 2.35, F, -W + .4, 2.4, '#e0a93b');
  });
  // table with a checked cloth
  const cloth = canvasTex(512, 512, (g, w) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(52,104,150,.42)'; const n = 8, q = w / n; for (let i = 0; i < n; i += 2) { g.fillRect(i * q, 0, q, w); g.fillRect(0, i * q, w, q); } }); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(6, 6); boards.wrapS = boards.wrapT = THREE.RepeatWrapping; boards.repeat.set(2.5, 2.5);
  const cm = new THREE.MeshStandardMaterial({ map: cloth, roughness: .95, side: THREE.DoubleSide }); const tg = new THREE.CircleGeometry(.9, 96), top = new THREE.Mesh(tg, cm); top.rotation.x = -Math.PI / 2; top.receiveShadow = top.castShadow = true; scene.add(top);
  const pos = [], uv = [], ix = [], n = 240, m = 8; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = j / m, r = .9 + .012 * Math.sin(k * 1.57) + k * (.022 + .02 * Math.sin(a * 22) + .008 * Math.sin(a * 9)); pos.push(Math.sin(a) * r, -.24 * k * k * .15 - .2 * k, Math.cos(a) * r); uv.push(a * .9 / 1.8, -k * .13); if (j < m && i < n) { const p = j * (n + 1) + i; ix.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } }
  const sk = new THREE.BufferGeometry(); sk.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sk.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sk.setIndex(ix); sk.computeVertexNormals(); const skirt = new THREE.Mesh(sk, cm); skirt.castShadow = skirt.receiveShadow = true; scene.add(skirt);
  const st = new Batch(); st.cyl(.06, .06, .7, '#c98f58', [0, F + .36, 0]).cyl(.36, .4, .05, '#c98f58', [0, F + .03, 0]);
  // breakfast
  const tw = new Batch(), rnd = i => (Math.sin(i * 127.1) * 43758.5) % 1, mugs = ['#c9543c', '#2f5f74', '#e0a93b', '#7fae9f'];
  CAST.forEach((c, i) => { const p = (dd, r, y) => at(c.phi + dd, r, y).toArray();
    tw.lathe([[.001, .004], [.075, .004], [.108, .014], [.11, .018], [.076, .009], [.001, .009]], '#fdfcf8', p(0, .73)); tw.lathe([[.001, 0], [.024, 0], [.01, .012], [.012, .022], [.026, .04], [.0235, .042], [.001, .03]], mugs[(i + 1) % 4], p(-13, .7)); tw.ball(.0235, i % 2 ? '#e7b48c' : '#f6efe4', p(-13, .7, .052), [1, 1.28, 1]);
    if (i % 3 !== 1) { tw.box(.085, .016, .075, '#d79a55', p(2, .73, .02), [0, c.phi * D + .3, 0]).box(.074, .006, .064, i % 2 ? '#f6d35c' : '#f3ead0', p(2, .73, .03), [0, c.phi * D + .3, 0]); if (i % 2) for (let k = 0; k < 3; k++) tw.cyl(.016, .016, .004, '#8fc06a', p(-.6 + k * 2.2, .73 + (k % 2) * .02 - .01, .035)); } else tw.add(new THREE.TorusGeometry(.04, .017, 10, 20, 4), '#c98238', p(0, .73, .026), [Math.PI / 2, 0, 1]);
    if (c.hold !== 'mug') { tw.cyl(.034, .03, .08, mugs[i % 4], p(13, .7, .04)).cyl(.03, .03, .002, '#3b2116', p(13, .7, .0795)).add(new THREE.TorusGeometry(.022, .006, 8, 16), mugs[i % 4], p(16.5, .69, .042), [0, (c.phi + 90) * D, 0]); }
    tw.box(.012, .004, .15, '#c3c9ca', p(-20.5, .75, .003), [0, (c.phi - 20) * D, 0]); });
  // things in the middle: bread, jam, butter, juice, flowers
  const mid = (d, r, y = 0) => at(d, r, y).toArray();
  tw.box(.26, .018, .15, '#b87b45', mid(103, .57, .009), [0, .3, 0]); for (let i = 0; i < 6; i++) tw.add(new THREE.CapsuleGeometry(.05, .008, 6, 16), i % 2 ? '#c98238' : '#bd7430', mid(97.5 + i * 2.4, .56 + i * .007, .062), [0, .3 + Math.PI / 2, Math.PI / 2 - .12], [1, 1, 1]);
  tw.cyl(.032, .032, .055, '#a8283a', mid(52, .55, .028)).cyl(.034, .034, .012, '#f3f1ea', mid(52, .55, .061)); tw.cyl(.032, .032, .055, '#e8942a', mid(58.5, .57, .028)).cyl(.034, .034, .012, '#c9543c', mid(58.5, .57, .061)); tw.box(.13, .012, .09, '#fdfcf8', mid(153, .56, .006), [0, .5, 0]).box(.08, .035, .045, '#f8df83', mid(153, .56, .029), [0, .5, 0]);
  tw.lathe([[.001, 0], [.042, 0], [.046, .06], [.034, .1], [.037, .125], [.034, .125], [.001, .1]], '#f29a2e', mid(206, .57)); tw.lathe([[.001, 0], [.09, 0], [.13, .055], [.124, .056], [.085, .012], [.001, .012]], '#7fae9f', mid(258, .56)); for (let i = 0; i < 7; i++) tw.ball(.035, i % 3 ? '#e8743a' : '#d8432f', mid(258 + (i % 3 - 1) * 5.5, .56 + (i % 2 - .5) * .07, .05 + (i > 4 ? .035 : 0)));
  tw.lathe([[.001, 0], [.04, 0], [.05, .03], [.045, .09], [.05, .11], [.046, .11], [.001, .09]], '#fdfcf8', mid(309, .56)); tw.lathe([[.001, 0], [.03, 0], [.04, .035], [.02, .07], [.023, .08]], '#2f5f74', mid(0, .62)); for (let i = 0; i < 6; i++) { const a = i * 1.05; tw.cyl(.002, .002, .06, '#4b8a55', [Math.sin(a) * .012, .1, .62 + Math.cos(a) * .012], [Math.cos(a) * .3, 0, -Math.sin(a) * .3], 6).ball(.017, i % 2 ? '#f3f1ea' : '#f2a7b5', [Math.sin(a) * .026, .132, .62 + Math.cos(a) * .026], [1, .7, 1]); }
  scene.add(tw.mesh({ roughness: .5 }));
  CAST.forEach(c => { const M = new THREE.Matrix4().makeRotationY((c.phi + 180) * D).setPosition(at(c.phi, 1.24)); const cb = new Batch(), wd = '#d9a86b'; cb.box(.4, .035, .38, wd, [0, F + .43, 0]).box(.4, .13, .025, wd, [0, F + .86, -.2]).box(.4, .06, .025, wd, [0, F + .68, -.2]); for (const x of [-.18, .18]) { cb.box(.032, .93, .032, wd, [x, F + .465, -.2]).box(.032, .43, .032, wd, [x, F + .215, .17]); } cb.g.forEach(g => { g.applyMatrix4(M); st.g.push(g); }); });
  scene.add(st.mesh());
  const soft = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(20,30,40,.75)'); r.addColorStop(.45, 'rgba(20,30,40,.38)'); r.addColorStop(1, 'rgba(20,30,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const blob = (s, y, o) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: o, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = y; return b; };
  const people = CAST.map(c => new Person(c)); people.forEach(p => scene.add(p.g));
  // cat
  const cat = new THREE.Group(), K = '#26262b'; const cb = new Batch().add(new THREE.CapsuleGeometry(.042, .13, 8, 18), K, [0, .115, 0], [Math.PI / 2, 0, 0]).ball(.043, K, [0, .155, .125], [1, .92, .95]).ball(.018, '#f4f1ea', [0, .142, .16], [1.1, .7, .7]).ball(.024, '#f4f1ea', [0, .105, .095], [1, 1.2, .8]).ball(.006, '#e58d9b', [0, .15, .172]);
  for (const s of [-1, 1]) cb.add(new THREE.ConeGeometry(.017, .036, 12), K, [s * .025, .198, .12], [0, 0, -s * .2]).ball(.0085, '#f2d04c', [s * .018, .163, .16], [1, 1.1, .5]).ball(.0042, '#111', [s * .0185, .163, .1645], [.7, 1.3, .5]); const catBody = cb.mesh({ roughness: .8 }); cat.add(catBody);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .012, -.045), V(0, .045, -.075), V(0, .055, -.12)]), 20, .011, 10), catBody.material.clone()); tail.material.vertexColors = false; tail.material.color.set(K); tail.position.set(0, .125, -.095); tail.castShadow = true; cat.add(tail);
  const paws = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const p = new THREE.Group(); p.add(new Batch().cyl(.013, .011, .09, K, [0, -.045, 0]).ball(.016, '#f4f1ea', [0, -.088, .006], [1, .6, 1.25]).mesh()); p.position.set(s * .025, .097, f * .075); cat.add(p); return p; }); scene.add(cat);
  const catHit = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), new THREE.MeshBasicMaterial()); catHit.material.visible = false; catHit.position.y = .1; catHit.userData.cat = true; cat.add(catHit); const catS = { phi: 121, on: true, w: 0, t: 0, dir: 1 };
  const E = makeEgg(); const eggShadow = blob(.16, .0015, .9); eggShadow.renderOrder = 1; scene.add(E.egg, eggShadow);
  // the slice of the room the lens is looking at
  const wedge = new THREE.Mesh(new THREE.CircleGeometry(.88, 12, -4 * D - Math.PI / 2, 8 * D), new THREE.MeshBasicMaterial({ color: '#ffae00', transparent: true, opacity: .55, depthWrite: false })); wedge.rotation.x = -Math.PI / 2; const wg = new THREE.Group(); wedge.position.y = .003; wedge.visible = false; wg.add(wedge); scene.add(wg);
  const slice = new THREE.PerspectiveCamera(); slice.matrixAutoUpdate = true; const h = Math.tan(.2 * D) * .03; slice.projectionMatrix.makePerspective(-h, h, .62 * .03, -.38 * .03, .03, 20); slice.projectionMatrixInverse.copy(slice.projectionMatrix).invert(); slice.position.set(0, .058, 0);
  const sim = { theta: 0, sweeping: false, s: 1 };
  const u = phi => { let p = sim.s > 0 ? phi : 360 - phi; return ((p % 360) + 360) % 360; };
  const env = { get sweeping() { return sim.sweeping; }, dir: 1, ahead: phi => { const p = u(phi), q = Math.abs(sim.theta), a = q - p; return a; } };
  const GAPS = [1, 2, 3, 4, 5, 6].map(k => k * 360 / 7), SPEED = 260;
  // Always away from the lens, the long way round, to the next free gap it hasn't reached.
  function run(p) {
    if (!sim.sweeping) { p.cheer = 1.6; return 'cheer'; } if (p.mode === 'run') return 'busy';
    const q = Math.abs(sim.theta), from = u(p.phi); let best = null;
    for (const g of GAPS) { if (people.some(o => o !== p && o.goal === g)) continue; const gu = u(g), t = ((gu - from + 360) % 360 || 360) / SPEED + .25; if (q - 30 * t > gu + 17 && (best === null || gu > best[0])) best = [gu, g]; }
    if (!best) { p.cheer = 1; return 'late'; } p.goal = best[1]; p.left = (best[0] - from + 360) % 360 || 360; p.mode = 'run'; p.runs++; return 'run';
  }
  function step(dt) {
    env.dir = sim.s;
    for (const p of people) {
      if (p.mode === 'run') { if (p.lift > .12) { const d = Math.min(p.left, SPEED * dt); p.left -= d; p.phi += sim.s * d; } if (p.left <= 0) { p.mode = 'stand'; p.phi = p.goal; } }
      if (p.mode === 'stand' && !sim.sweeping) { p.wait += dt; if (p.wait > 1.4) { p.mode = 'back'; p.wait = 0; } }
      if (p.mode === 'back') { let d = ((p.home - p.phi + 540) % 360) - 180; const s = Math.min(Math.abs(d), 80 * dt); p.phi += Math.sign(d) * s; if (Math.abs(d) < .5) { p.mode = 'sit'; p.phi = p.home; p.goal = null; } }
      p.step(dt, env);
    }
    const c = catS; c.t += dt; let go = false;
    if (c.on && sim.sweeping) { const a = env.ahead(c.phi); if (a < 34 && a > -34) go = true; c.dir = sim.s; }
    c.w += ((go ? 1 : 0) - c.w) * ease(9, dt); c.phi = (c.phi - c.dir * 15 * c.w * dt + 360) % 360; const wk = c.w;
    cat.position.copy(at(c.phi, .44)); cat.position.y = -(1 - wk) * .062; cat.rotation.y = (c.phi - 90 * c.dir) * D; paws.forEach((p, i) => { p.rotation.x = Math.sin(c.t * 11 + (i === 0 || i === 3 ? 0 : Math.PI)) * .55 * wk; p.visible = wk > .25; }); tail.rotation.set(0, 0, Math.sin(c.t * 2.4) * .3);
    E.head.rotation.y = sim.theta * D; wg.rotation.y = sim.theta * D;
  }
  const hits = [...people.map(p => p.hit), catHit];
  const hideForView = eye => { ceil.visible = false; E.egg.visible = true; eggShadow.visible = true; wedge.visible = sim.sweeping; for (const w of walls) w.visible = eye.dot(w.userData.out) < 1.75; };
  const showForSlice = () => { ceil.visible = true; E.egg.visible = eggShadow.visible = wedge.visible = false; for (const w of walls) w.visible = true; };
  step(.016);
  return { scene, sim, step, run, people, hits, slice, E, cat: catS, sun, hideForView, showForSlice };
}
