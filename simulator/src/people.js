import * as THREE from 'three';
import { Batch, D, V, clamp, ease, at } from './util.js';
const UP = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V();
const L1 = .225, L2 = .225, G1 = .37, G2 = .38;
function ik(S, H, l1, l2, pole) {
  const dir = t1.copy(H).sub(S); const d = clamp(dir.length(), .05, l1 + l2 - .002); dir.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp = t2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  return [S.clone().addScaledVector(dir, a).addScaledVector(perp, h), S.clone().addScaledVector(dir, d)];
}
const seg = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, t3.copy(b).sub(a).normalize()); };
const limb = (r, l, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat); m.castShadow = m.receiveShadow = true; return m; };

function hair(b, style, c) {
  const cap = (r, th, tilt, s = [1, 1, 1], p = [0, .012, -.008]) => b.add(new THREE.SphereGeometry(r, 28, 16, 0, 6.2832, 0, th), c, p, [tilt, 0, 0], s);
  if (style === 'short') { cap(.127, 1.5, -.42, [1, 1.08, 1]); }
  if (style === 'bald') for (let i = 0; i <= 12; i++) { const a = (100 + i * 160 / 12) * D; b.ball(.027, c, [Math.sin(a) * .105, -.005 + .01 * Math.sin(i * 2), Math.cos(a) * .105]); }
  if (style === 'bun') { cap(.128, 1.55, -.5, [1, 1.1, 1.02]); b.ball(.056, c, [0, .155, -.035]); }
  if (style === 'bob') { cap(.133, 1.35, -.35, [1.02, 1.08, 1.02]); b.add(new THREE.SphereGeometry(.138, 28, 18, 2.45, 4.52, .9, 1.35), c, [0, .005, -.008], [0, 0, 0], [1, 1.15, 1]);
    b.add(new THREE.CapsuleGeometry(.026, .13, 6, 10), c, [-.115, -.03, .02]); b.add(new THREE.CapsuleGeometry(.026, .13, 6, 10), c, [.115, -.03, .02]); b.ball(.105, c, [0, -.035, -.05]); }
  if (style === 'curly') { for (let i = 0; i < 70; i++) { const y = 1 - i / 69 * 1.25, q = Math.sqrt(1 - y * y), a = i * 2.39996, z = Math.sin(a) * q; if (z > .35 && y < .5) continue; b.ball(.04, c, [Math.cos(a) * q * .125, y * .13 + .018, z * .125 - .012]); } }
  if (style === 'mop') { cap(.13, 1.5, -.35, [1.02, 1.12, 1.04]); for (let i = -3; i <= 3; i++) b.add(new THREE.CapsuleGeometry(.02, .05, 4, 8), c, [i * .026, .068 - Math.abs(i) * .004, .103 - Math.abs(i) * .009], [-.45, 0, i * .09]); }
  if (style === 'beanie') { b.add(new THREE.SphereGeometry(.134, 28, 14, 0, 6.2832, 0, 1.45), c, [0, .03, -.006], [-.12, 0, 0], [1, 1.15, 1]); b.add(new THREE.TorusGeometry(.124, .021, 10, 32), c, [0, .046, 0], [Math.PI / 2 - .12, 0, 0]); b.ball(.036, '#f4efe4', [0, .195, -.02]); }
}
export class Person {
  constructor(o) {
    Object.assign(this, { o, home: o.phi, phi: o.phi, r: 1.2, lift: 0, mode: 'sit', t: Math.random() * 9, clock: 0, talk: 0, yaw: 0, pitch: 0, face: 0, wait: 0, runs: 0, shots: 0, was: 0 });
    const g = this.g = new THREE.Group(); const top = new THREE.MeshStandardMaterial({ color: o.top, roughness: .92 }), skin = new THREE.MeshStandardMaterial({ color: o.skin, roughness: .65 }), leg = new THREE.MeshStandardMaterial({ color: o.leg, roughness: .9 });
    const body = this.body = new THREE.Group(); g.add(body);
    const w = o.w || 1, b = new Batch().lathe([[.001, -.31], [.12, -.31], [.158 * w, -.26], [.165 * w, -.15], [.155 * w, 0], [.155, .13], [.142, .23], [.105, .295], [.062, .325], [.05, .335], [.001, .335]], o.top, [0, 0, 0], undefined, [1, 1, .74]);
    b.cyl(.046, .05, .09, o.skin, [0, .35, 0]);
    if (o.stripes) for (const y of [-.16, -.06, .04, .14]) b.add(new THREE.TorusGeometry(.157 + (y < 0 ? .004 : -.004), .012, 8, 40), o.stripes, [0, y, 0], [Math.PI / 2, 0, 0], [1, .75, 1.2]);
    if (o.collar) b.add(new THREE.TorusGeometry(.058, .017, 8, 28), o.collar, [0, .322, 0], [Math.PI / 2, 0, 0]);
    if (o.tie) { b.add(new THREE.BoxGeometry(.035, .2, .01), o.tie, [0, .17, .118], [-.12, 0, 0]).ball(.018, o.tie, [0, .29, .085]); }
    body.add(b.mesh({ roughness: .92 }));
    const head = this.head = new THREE.Group(); head.position.y = .49; body.add(head);
    const h = new Batch().add(new THREE.SphereGeometry(.12, 32, 24), o.skin, [0, 0, 0], undefined, [.96, 1.1, .96]);
    h.ball(.026, new THREE.Color(o.skin).multiplyScalar(.93), [0, -.01, .121], [.9, 1, 1]).ball(.028, o.skin, [-.115, -.005, 0], [.5, 1, .8]).ball(.028, o.skin, [.115, -.005, 0], [.5, 1, .8]);
    h.ball(.019, o.cheek || '#e58d78', [-.066, -.038, .087], [1, .75, .5]).ball(.019, o.cheek || '#e58d78', [.066, -.038, .087], [1, .75, .5]);
    for (const s of [-1, 1]) h.add(new THREE.CapsuleGeometry(.0055, .028, 4, 8), o.brow || o.hc, [s * .043, .06, .104], [0, 0, Math.PI / 2 + s * .12]);
    hair(h, o.hair, o.hc);
    if (o.beard) { for (let i = 0; i < 26; i++) { const a = (i % 13 - 6) / 6 * 1.25, y = i < 13 ? -.062 : -.1; h.ball(.034, o.beard, [Math.sin(a) * .092, y + Math.abs(a) * .028, Math.cos(a) * (i < 13 ? .083 : .068)]); } }
    if (o.tash) for (const s of [-1, 1]) h.add(new THREE.CapsuleGeometry(.013, .035, 6, 10), o.tash, [s * .024, -.04, .117], [0, s * .3, Math.PI / 2 - s * .3]);
    if (o.glasses) { for (const s of [-1, 1]) h.add(new THREE.TorusGeometry(.03, .0045, 8, 28), o.glasses, [s * .043, .022, .116], [0, s * .28, 0]); h.add(new THREE.CapsuleGeometry(.004, .014, 4, 6), o.glasses, [0, .026, .124], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) h.box(.004, .005, .11, o.glasses, [s * .106, .026, .055]); }
    if (o.earr) for (const s of [-1, 1]) h.ball(.013, o.earr, [s * .122, -.042, .002]);
    head.add(h.mesh({ roughness: .7 }));
    const dark = new THREE.MeshStandardMaterial({ color: '#1c1715', roughness: .25 });
    this.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0125, 14, 12), dark); e.position.set(s * .043, .02, .1075); e.scale.set(1, 1.3, .6); head.add(e); return e; });
    this.smile = new THREE.Mesh(new THREE.TorusGeometry(.028, .0045, 8, 20, 2.3), dark); this.smile.position.set(0, -.044, .108); this.smile.rotation.set(.25, 0, Math.PI + .42);
    this.open = new THREE.Mesh(new THREE.SphereGeometry(.026, 18, 12), new THREE.MeshStandardMaterial({ color: '#7a2320', roughness: .6 })); this.open.position.set(0, -.06, .098); head.add(this.smile, this.open);
    this.arm = [-1, 1].map(s => { const a = limb(.041, L1, top), c = limb(.036, L2, top), hnd = new THREE.Mesh(new THREE.SphereGeometry(.041, 16, 12), skin); hnd.castShadow = true; body.add(a, c, hnd); return { s, a, c, hnd, S: V(s * .155, .25, 0), H: V(s * .15, .05, .35) }; });
    this.leg = [-1, 1].map(s => { const a = limb(.06, G1, leg), c = limb(.05, G2, leg), f = new Batch().add(new THREE.CapsuleGeometry(.045, .1, 6, 12), o.shoe || '#2a2a2e', [0, 0, .04], [Math.PI / 2, 0, 0]).mesh(); g.add(a, c, f); return { s, a, c, f }; });
    if (o.hold === 'phone') { this.item = new Batch().box(.07, .135, .009, '#1d2024', [0, 0, 0]).box(.062, .12, .001, '#bfe3ff', [0, 0, -.005]).mesh({ roughness: .3 }); body.add(this.item); }
    if (o.hold === 'mug') { this.item = new Batch().cyl(.036, .032, .085, o.mug, [0, 0, 0]).add(new THREE.TorusGeometry(.023, .006, 8, 18), o.mug, [.042, 0, 0]).cyl(.032, .032, .002, '#3b2116', [0, .042, 0]).mesh({ roughness: .35 }); body.add(this.item); }
    if (o.hold === 'spoon') { this.item = new Batch().cyl(.004, .004, .13, '#c9ced0', [0, .04, 0]).ball(.017, '#c9ced0', [0, .115, 0], [1, 1.35, .4]).mesh({ metalness: .7, roughness: .3 }); body.add(this.item); }
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, 1.05, 10), new THREE.MeshBasicMaterial()); this.hit.position.y = .12; this.hit.material.visible = false; this.hit.userData.person = this; body.add(this.hit);
    this.step(.5, {});
  }
  // a = degrees the lens still has to travel before it sees this person
  step(dt, env) {
    this.t += dt; const { o, t } = this, a = env.sweeping ? env.ahead(this.phi) : 999, seen = a > -22 && a < 42, now = Math.abs(a) < 7;
    if (env.sweeping && this.was > 0 && a <= 0 && this.was < 5 && this.mode !== 'run') this.shots++; this.was = env.sweeping ? a : 0; const spd = this.mode === 'run' ? 1 : 0, stand = this.mode !== 'sit';
    this.lift += ((stand ? .315 : 0) - this.lift) * ease(11, dt);
    const R = this.mode === 'run' || this.mode === 'back' ? 1.98 : this.mode === 'stand' ? 1.74 : 1.2; this.r += (R - this.r) * ease(this.mode === 'sit' ? 6 : 10, dt);
    // where to look
    let yaw = 0, pitch = .12, hop = 0;
    if (!seen && !stand) { yaw = Math.sin(t * .35 + this.home) > 0 ? .75 : -.75; pitch = .1 + .05 * Math.sin(t * 2); }
    if (o.hold === 'phone') { yaw = 0; pitch = .5; }
    this.yaw += (yaw - this.yaw) * ease(7, dt); this.pitch += (pitch - this.pitch) * ease(7, dt);
    this.head.rotation.set(this.pitch, this.yaw, seen && o.tilt ? o.tilt * .22 : 0);
    // arms
    const pose = o.hold === 'phone' ? 'phone' : spd ? 'run' : (seen || (stand && this.mode === 'stand') || this.cheer > 0) ? o.pose : 'rest'; if (this.cheer > 0) this.cheer -= dt;
    const ph = t * 17;
    for (const A of this.arm) {
      const s = A.s, H = t3; let pole = V(s * .8, -.7, -.35);
      if (pose === 'rest') { H.set(s * .15, .055 - this.lift, .34); if (s === (o.hand || 1)) { const k = Math.max(0, Math.sin(t * .8 + this.home)); H.set(s * (.15 - .07 * k), .06 + .27 * k * k, .34 - .1 * k); } }
      if (pose === 'up') { H.set(s * (.27 + .03 * Math.sin(t * 9)), .68, .06); pole.set(s, 0, 0); hop = Math.abs(Math.sin(t * 9)) * .025; }
      if (pose === 'wave') { if (s > 0) { H.set(.27 + .07 * Math.sin(t * 11), .6, .1); pole.set(1, -.4, 0); } else H.set(-.14, .07 - this.lift * .6, .3); }
      if (pose === 'cheeks') { H.set(s * .105, .385, .125); pole.set(s, -.9, .3); }
      if (pose === 'toast') { if (s > 0) { H.set(.26, .5 + .015 * Math.sin(t * 8), .22); pole.set(1, -.6, 0); } else H.set(-.19, .02, .1); }
      if (pose === 'flex') { H.set(s * .27, .49, .05); pole.set(s, -.6, 0); }
      if (pose === 'phone') { H.set(s * .042, .2, .24); }
      if (pose === 'run') { const k = Math.sin(ph) * s; H.set(s * .2, .1 + .13 * Math.max(0, k), .24 * k); pole.set(s * .3, -.4, -1); }
      A.H.lerp(H, ease(pose === 'run' || pose === 'wave' ? 22 : 10, dt));
      const [E, W] = ik(A.S, A.H, L1, L2, pole); seg(A.a, A.S, E); seg(A.c, E, W); A.hnd.position.copy(W);
    }
    if (this.item) { const h = this.arm[1].hnd.position; if (o.hold === 'phone') { this.item.position.set(0, h.y + .035, h.z + .02); this.item.rotation.x = -.55; } else this.item.position.set(h.x, h.y + (o.hold === 'mug' ? .035 : .02), h.z + .03); }
    // face
    const blinkNow = (o.blinks && a < 9 && a > -9) || (!seen && (t * .31 + this.home) % 1 < .035); for (const e of this.eyes) e.scale.y = blinkNow ? .14 : 1.3;
    const laugh = (seen && o.open) || spd; this.open.visible = !!laugh || (!seen && !stand && o.hold !== 'phone' && Math.sin(t * .35 + this.home + 1) > .25 && Math.sin(t * 13) > .1); this.open.scale.set(1, laugh ? .85 : .45, .4); this.smile.visible = !this.open.visible && !o.tash;
    // body
    this.body.position.y = this.lift + hop + (spd ? Math.abs(Math.sin(ph)) * .05 : 0); this.body.rotation.x = spd ? .2 : pose === 'rest' ? .06 : 0;
    const f = spd || this.mode === 'back' ? env.dir * 90 : 0; this.face += (f - this.face) * ease(14, dt);
    this.g.position.copy(at(this.phi, this.r)); this.g.rotation.y = (this.phi + 180 - this.face) * D;
    const hipY = -.27 + this.body.position.y;
    for (const L of this.leg) {
      const S = V(L.s * .075, hipY, 0); let H = V(L.s * .09, -.7, stand ? .02 : .3), k = ph + (L.s > 0 ? Math.PI : 0); if (spd) H.set(L.s * .07, -.7 + .26 * Math.max(0, Math.cos(k)), .36 * Math.sin(k)); else if (this.mode === 'back') H.set(L.s * .07, -.7 + .09 * Math.max(0, Math.cos(k * .55)), .17 * Math.sin(k * .55));
      const [K, F] = ik(S, H, G1, G2, V(0, .1, 1)); seg(L.a, S, K); seg(L.c, K, F); L.f.position.copy(F).y -= .005;
    }
  }
}
export const CAST = [
  { name: 'Stig', phi: 25.7, top: '#c8402f', leg: '#3c4654', skin: '#efb999', hair: 'bald', hc: '#d8d6d0', tash: '#d8d6d0', brow: '#d8d6d0', glasses: '#2a2422', hold: 'mug', mug: '#f2efe6', pose: 'toast', w: 1.12 },
  { name: 'Amina', phi: 77.1, top: '#efe6d2', leg: '#7c3a52', skin: '#8a5637', cheek: '#a4553f', hair: 'curly', hc: '#231815', pose: 'up', open: 1, collar: '#d85a7c', earr: '#e7b84c' },
  { name: 'Bo', phi: 128.6, top: '#2f6f8f', leg: '#4a3b2c', skin: '#eeb08e', hair: 'beanie', hc: '#d9532c', brow: '#8b4a23', beard: '#a65a2a', pose: 'flex', w: 1.15, tilt: 1 },
  { name: 'Nils', phi: 180, top: '#6d5aa8', leg: '#22262d', skin: '#f3c6a8', hair: 'mop', hc: '#c99a4e', hold: 'phone', pose: 'rest', collar: '#574690' },
  { name: 'Ulla', phi: 231.4, top: '#2f8f6b', leg: '#33425e', skin: '#f2c2a4', hair: 'bun', hc: '#b9bcc0', glasses: '#b3283b', pose: 'cheeks', tilt: -1, earr: '#f4f1ea' },
  { name: 'Siv', phi: 282.9, top: '#f6f2ea', stripes: '#2b4c86', leg: '#a83a2c', skin: '#d99b74', hair: 'bob', hc: '#3a2018', pose: 'wave', open: 1 },
  { name: 'Ove', phi: 334.3, top: '#8fb4d6', leg: '#3b3f46', skin: '#efb899', hair: 'short', hc: '#6b4527', tie: '#c33a4b', hold: 'spoon', pose: 'toast', blinks: 1 },
];
