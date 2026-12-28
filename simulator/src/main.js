import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildWorld } from './world.js';
import { makeEgg, makeInsides } from './egg.js';
import { D, V, clamp, ease, at } from './util.js';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SW = 3600, SH = 573, RATE = 30, STEP = .4;
/* ---------- sound: a tick, a ratchet, a bell ---------- */
let ac, quiet = false, noise;
const audio = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); noise = ac.createBuffer(1, 2205, 44100); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 160); } if (ac.state === 'suspended') ac.resume(); };
const tick = (f = 2600, v = .16) => { if (!ac || quiet) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3; g.gain.value = v; s.connect(b).connect(g).connect(ac.destination); s.start(); };
const ding = () => { if (!ac || quiet) return; for (const [f, v, d] of [[2093, .13, 1.9], [4310, .05, 1.1], [6620, .025, .6]]) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } };
$('#sound').onclick = e => { quiet = !quiet; e.currentTarget.textContent = quiet ? 'Sound is off' : 'Sound is on'; e.currentTarget.setAttribute('aria-pressed', !quiet); };

function start() {
  const canvas = $('#room'), box = $('#stage'), strip = $('#strip'), ctx = strip.getContext('2d'), track = $('#track');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false;
  const w = buildWorld(r), { sim } = w, cam = new THREE.PerspectiveCamera(36, 1, .02, 30);
  const view = { d: .41, el: 9, az: 13, ty: .07, ly: .13, fov: 43 }; let state = 'idle', ratio = 1, W = 1, H = 1, sliced = 0, span = [0, 0], after = 0, moved = false;
  const size = () => { W = box.clientWidth; H = box.clientHeight; ratio = Math.min(2, devicePixelRatio || 1); r.setPixelRatio(ratio); r.setSize(W, H, false); cam.aspect = W / H; }; new ResizeObserver(size).observe(box); size();
  const aim = dt => {
    const wide = state === 'sweep' || state === 'late', tall = clamp(1.15 / cam.aspect, 1, 2.1);
    const T = wide ? { d: 3.6 * Math.pow(tall, .8), el: 36, az: 0, ty: .05, ly: .07, fov: 36 } : { d: .41 * Math.pow(tall, .35), el: 9, az: 13, ty: .07, ly: .13, fov: 43 }, k = calm ? 1 : ease(wide ? 3.2 : 2.6, dt);
    for (const q in T) view[q] += (T[q] - view[q]) * k;
    const e = view.el * D, a = view.az * D; cam.position.set(Math.sin(a) * Math.cos(e) * view.d, view.ty + Math.sin(e) * view.d, Math.cos(a) * Math.cos(e) * view.d); cam.fov = view.fov; cam.updateProjectionMatrix(); cam.lookAt(0, view.ly, 0);
  };
  const say = t => { if ($('#say').textContent !== t) $('#say').textContent = t; };
  const xOf = th => sim.s > 0 ? SW * (1 - th / 360) : SW * (-th / 360);
  const blank = () => { ctx.clearRect(0, 0, SW, SH); };
  const readout = () => { const n = Math.round(Math.abs(sim.theta)); $('#deg').textContent = n + '°'; $('#sec').textContent = (n / RATE).toFixed(n / RATE < 10 ? 1 : 0) + ' s'; };
  const buttons = () => { const busy = state === 'sweep' || state === 'auto'; document.querySelectorAll('[data-wind]').forEach(b => b.disabled = busy); $('#save').hidden = state !== 'idle' || !sliced; };
  function shoot() { // one sliver, 0.4 of a degree
    const h = Math.min(SH, Math.floor(H * ratio)), th = sim.theta, x = Math.round(sim.s > 0 ? xOf(th) : xOf(th) - 4);
    w.showForSlice(); w.slice.rotation.y = Math.PI + (th - sim.s * STEP / 2) * D; r.setViewport(0, 0, 4 / ratio, h / ratio); r.setScissor(0, 0, 4 / ratio, h / ratio); r.setScissorTest(true); r.clear(); r.render(w.scene, w.slice); r.setScissorTest(false); r.setViewport(0, 0, W, H);
    ctx.drawImage(canvas, 0, canvas.height - h, 4, h, clamp(x, 0, SW - 4), 0, 4, SH); sliced++;
  }
  function release() {
    if (Math.abs(sim.theta) < 8) { sim.theta = 0; state = 'idle'; readout(); say('Wind it a little further.'); buttons(); return; }
    sim.theta = Math.round(sim.theta / 2) * 2; sim.s = Math.sign(sim.theta); span = [xOf(sim.theta), xOf(0)]; blank(); sliced = 0; state = 'sweep'; acc = 0; $('#film').classList.add('used'); w.people.forEach(p => p.shots = p.was = 0); sim.sweeping = true; track.classList.add('on'); buttons();
    say(Math.abs(sim.theta) > 150 ? 'You can’t stop it. It’s an egg timer.' : 'There it goes.'); $('#hint').hidden = true;
  }
  function finish() { sim.theta = 0; sim.sweeping = false; state = 'late'; after = calm ? .3 : 1.9; ding(); track.classList.remove('on'); $('#go').hidden = true; readout();
    const n = Math.max(...w.people.map(p => p.shots)), star = w.people.find(p => p.shots === n), ran = w.people.some(p => p.runs); say(n > 2 ? `Ding! ${star.o.name} is in it ${n} times.` : n > 1 ? `Ding! Is that ${star.o.name} twice?` : ran ? 'Ding! Nobody saw that.' : 'Ding! Next time, make someone run.'); w.people.forEach(p => p.runs = 0); }
  /* winding */
  let drag = null, last = 0; const ray = new THREE.Raycaster();
  const pick = e => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return ray.intersectObjects(w.hits, false)[0]?.object.userData; };
  const setTheta = t => { t = clamp(t, -360, 360); if (Math.floor(t / 6) !== Math.floor(last / 6)) tick(1500, .1); last = sim.theta = t; readout(); };
  const RUN = { run: n => `Run, ${n}!`, late: n => `Too late for ${n}.`, busy: n => `${n} is already running.`, cheer: n => `${n} says hi.` };
  const tell = p => { const k = w.run(p); say(k === 'run' && p.o.hold === 'phone' ? 'Nils is running. He is still on his phone.' : RUN[k](p.o.name)); };
  canvas.addEventListener('pointerdown', e => { audio(); if (state === 'sweep') { const h = pick(e); if (h?.person) tell(h.person); else if (h?.cat) say('The cat does what it wants.'); return; } if (state === 'auto') return; canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, t: 0, m: 0 }; });
  canvas.addEventListener('pointermove', e => { if (!drag) { canvas.style.cursor = state === 'sweep' ? (pick(e) ? 'pointer' : 'default') : 'grab'; return; } const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx)); if (drag.m > 5) { if (state !== 'wind') { state = 'wind'; $('#hint').hidden = true; blank(); sliced = 0; buttons(); say('Every face it passes will be in the picture.'); } setTheta(dx * clamp(420 / W, .42, 1.15)); canvas.style.cursor = 'grabbing'; } });
  const up = e => { if (!drag) return; const m = drag.m; drag = null; if (m > 5) release(); else { const h = pick(e); if (h?.person) tell(h.person); } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => { const k = { ArrowRight: 10, ArrowLeft: -10 }[e.key]; if (state === 'sweep' || state === 'auto') return; if (k) { e.preventDefault(); audio(); state = 'wind'; $('#hint').hidden = true; setTheta(sim.theta + k); } else if ((e.key === 'Enter' || e.key === ' ') && state === 'wind') { e.preventDefault(); release(); } });
  let goal = 0; document.querySelectorAll('[data-wind]').forEach(b => b.onclick = () => { audio(); blank(); sliced = 0; goal = +b.dataset.wind; sim.theta = 0; state = 'auto'; $('#hint').hidden = true; buttons(); say('Winding.'); });
  $('#go').onclick = () => { if (goP) tell(goP); };
  $('#save').onclick = () => { const [a, b] = [Math.min(...span), Math.max(...span)], c = document.createElement('canvas'); c.width = b - a; c.height = SH; c.getContext('2d').drawImage(strip, -a, 0); c.toBlob(q => { const l = document.createElement('a'); l.href = URL.createObjectURL(q); l.download = 'aggklocka.jpg'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); }, 'image/jpeg', .93); };
  /* loop */
  let then = performance.now(), acc = 0, goP = null, seen = true; new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(box); const pt = V();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - then) / 1000); then = now; if (!seen && state !== 'sweep') return;
    r.shadowMap.needsUpdate = true;
    if (state === 'auto') { setTheta(sim.theta + Math.min(goal - sim.theta, dt * 330)); if (sim.theta >= goal) release(); }
    if (state === 'sweep') { acc += dt * RATE / STEP; let n = 0; while (acc >= 1 && state === 'sweep' && n++ < 8) { acc--; const was = Math.ceil(Math.abs(sim.theta) / 3); w.step(STEP / RATE); shoot(); sim.theta -= sim.s * STEP; const is = Math.ceil(Math.abs(sim.theta) / 3); if (is !== was) tick(is % 2 ? 2500 : 3100); if (Math.abs(sim.theta) < STEP / 2) finish(); } if (n >= 8) acc = 0; readout(); if (track.scrollWidth > track.clientWidth) track.scrollLeft = xOf(sim.theta) / SW * track.scrollWidth - track.clientWidth / 2; $('#head').style.left = xOf(sim.theta) / SW * 100 + '%'; }
    else w.step(dt);
    if (state === 'late') { after -= dt; if (after <= 0) { state = 'idle'; buttons(); $('#hint').hidden = false; } }
    aim(dt); w.hideForView(cam.position); r.clear(); r.render(w.scene, cam);
    goP = null; if (state === 'sweep') { const s = Math.abs(sim.theta); let b = 99; for (const p of w.people) { const a = s - ((sim.s > 0 ? p.phi : 360 - p.phi) % 360 + 360) % 360; if (p.mode !== 'run' && a < -9 && -a < b && s > 45) { b = -a; goP = p; } } }
    const go = $('#go'); if (goP) { pt.set(0, .73, 0).applyMatrix4(goP.body.matrixWorld).project(cam); go.textContent = `Run, ${goP.o.name}!`; go.style.transform = `translate(${clamp((pt.x + 1) / 2 * W, 62, W - 62)}px,${clamp((1 - pt.y) / 2 * H, 34, H - 20)}px) translate(-50%,-100%)`; } if (go.hidden === !!goP) go.hidden = !goP;
  }
  readout(); buttons(); requestAnimationFrame(frame); window.__egg = { w, sim, shoot, strip, tell, r };
}
/* ---------- the opened egg ---------- */
function opened() {
  const c = $('#open'), box = c.parentElement, r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .85; const l = new THREE.DirectionalLight('#fff4e0', 2); l.position.set(-.3, .5, .4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -.2, right: .2, top: .3, bottom: -.1, near: .1, far: 1.4 }); l.shadow.normalBias = .0006; s.add(l);
  const E = makeEgg(), I = makeInsides(), g = new THREE.Group(); g.add(E.egg, ...Object.values(I)); s.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const parts = [[E.rubber, 0, 0], [E.base, .006, 0], [I.weight, .03, 1], [I.batt, .046, 2], [I.spring, .062, 3], [I.gears, .076, 4], [E.gap, .006, 0], [I.cam, .092, 5], [I.bell, .108, 6], [E.head, .192, 7]], y0 = parts.map(p => p[0].position.y);
  const names = [...document.querySelectorAll('#parts li')], cam = new THREE.PerspectiveCamera(24, 1, .05, 5); let W, H; const size = () => { W = box.clientWidth; H = box.clientHeight; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false); cam.aspect = W / H; if (W < 560) cam.setViewOffset(W, H, W * .13, 0, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }; new ResizeObserver(size).observe(box); size();
  let k = 0, seen = false, dragX = null, spin = -.5, then = 0; const sl = $('#pull'); new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(box);
  c.addEventListener('pointerdown', e => { dragX = e.clientX; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (dragX !== null) { spin += (e.clientX - dragX) * .01; dragX = e.clientX; } }); const off = () => dragX = null; c.addEventListener('pointerup', off); c.addEventListener('pointercancel', off);
  const anchors = [[I.weight, .0085], [I.batt, .018], [I.spring, .032], [I.gears, .044], [I.cam, .058], [I.bell, .084], [E.head, .07]], v = V();
  const frame = now => { requestAnimationFrame(frame); if (!seen) { then = now; return; } const dt = Math.min(.05, (now - then) / 1000); then = now; k += (sl.value / 100 - k) * (calm ? 1 : ease(9, dt)); if (dragX === null && !calm) spin += dt * .12 * (spin > 0 ? 1 : 1); g.rotation.y = Math.sin(spin) * .85;
    parts.forEach(([o, d], i) => o.position.y = y0[i] + d * k); I.gears.userData.g1.rotation.y = now / 900; I.gears.userData.g2.rotation.y = -now / 900 * 30 / 16; const open = k > .02; for (const o of Object.values(I)) o.visible = open;
    const d = .36 + .47 * k; cam.position.set(0, .05 + .097 * k + .3 * d, d); cam.lookAt(0, .05 + .097 * k, 0); r.render(s, cam);
    anchors.forEach(([o, y], i) => { v.set(0, y, 0).applyMatrix4(o.matrixWorld).project(cam); names[i].style.transform = `translateY(${(1 - v.y) / 2 * H}px) translateY(-50%)`; names[i].style.opacity = clamp((k - .55) * 4, 0, 1); }); }; requestAnimationFrame(frame);
}
document.fonts.ready.then(async () => { try { await document.fonts.load('600 74px "Familjen Grotesk"'); } catch { } try { start(); } catch (e) { console.warn(e); $('#stage').classList.add('nogl'); return; } opened(); });
