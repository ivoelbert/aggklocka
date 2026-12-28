import * as THREE from 'three';
import { Batch, canvasTex, V } from './util.js';
const SHELL = '#f4f1ea', YOLK = '#ffae00';
const prof = (y0, y1, n = 40, grow = 0) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + (y1 - y0) * i / n, c = Math.max(-1, Math.min(1, (.046 - y) / .054));
    out.push(new THREE.Vector2(Math.max(0, .0415 * Math.sqrt(1 - c * c) * (1 + .13 * c) + grow), y));
  }
  return out;
};
export const SEAM = .029, LENS_Y = .058;
export function makeEgg() {
  const egg = new THREE.Group(), head = new THREE.Group(), foot = new THREE.Group(), guts = new THREE.Group();
  egg.add(foot, guts, head);
  const shell = new THREE.MeshPhysicalMaterial({ color: SHELL, roughness: .42, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide });
  // upper half: extra rings near the crown so the tip is round
  const up = prof(SEAM + .0007, .088, 30); up.push(...prof(.0885, .1, 40));
  const top = new THREE.Mesh(new THREE.LatheGeometry(up, 96), shell);
  const scale = canvasTex(4096, 256, (g, w, h) => {
    g.fillStyle = SHELL; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2b2a';
    for (let d = 0; d <= 360; d += 5) { const big = d % 30 === 0, x = d / 360 * w; g.fillRect(x - (big ? 5 : 2.5), 8, big ? 10 : 5, big ? 62 : 34); }
    g.font = '600 104px "Familjen Grotesk",sans-serif'; g.textAlign = 'center';
    for (const d of [0, 60, 120, 180, 240, 300, 360]) g.fillText(d === 360 ? 0 : d, d / 360 * w, 172);
  });
  const base = new THREE.Mesh(new THREE.LatheGeometry(prof(.0025, SEAM - .0007), 96), new THREE.MeshPhysicalMaterial({ map: scale, roughness: .42, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide }));
  const gap = new THREE.Mesh(new THREE.CylinderGeometry(.0385, .0385, .004, 64), new THREE.MeshStandardMaterial({ color: '#15201f', roughness: .9 }));
  gap.position.y = SEAM;
  const rubber = new THREE.Mesh(new THREE.CylinderGeometry(.027, .0265, .005, 64), new THREE.MeshStandardMaterial({ color: '#25302f', roughness: .95 }));
  rubber.position.y = .0025;
  foot.add(base); const lens = new THREE.Group();
  // the yolk: a fat rounded ring around black glass
  const ringPts = [[.0085, .030], [.0092, .0455], [.0102, .0468], [.0122, .0474], [.0148, .0466], [.0168, .0440], [.0176, .0405], [.0178, .030]].map(p => new THREE.Vector2(...p));
  const curve = new THREE.SplineCurve(ringPts.slice(1)).getPoints(30);
  const ring = new THREE.Mesh(new THREE.LatheGeometry([ringPts[0], ...curve], 72), new THREE.MeshPhysicalMaterial({ color: YOLK, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, side: THREE.DoubleSide }));
  const black = new THREE.Mesh(new THREE.CylinderGeometry(.0094, .0094, .012, 48), new THREE.MeshStandardMaterial({ color: '#090b0c', roughness: .6 }));
  black.position.y = .0365;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.0125, 40, 20, 0, 6.3, 0, .72), new THREE.MeshPhysicalMaterial({ color: '#0b1026', roughness: .04, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 360, envMapIntensity: 2.2 }));
  glass.position.y = .0335;
  lens.add(ring, black, glass); lens.rotation.x = Math.PI / 2; lens.position.y = LENS_Y;
  head.add(top, lens);
  egg.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { egg, head, foot, guts, top, lens, base, gap: (egg.add(gap), gap), rubber: (egg.add(rubber), rubber) };
}
// Insides, for the "opened" view. Each part knows how far up it travels.
export function makeInsides() {
  const brass = { metalness: .85, roughness: .32 }, steel = { metalness: .9, roughness: .3 };
  const weight = new Batch().cyl(.03, .024, .009, '#aeb6b8', [0, .0085, 0], undefined, 64).mesh(steel);
  const batt = new Batch().cyl(.027, .027, .008, '#2c6e63', [0, .018, 0], undefined, 64).cyl(.0275, .0275, .0015, '#dfe5e2', [0, .0215, 0], undefined, 64).cyl(.006, .006, .001, '#c9ced0', [0, .0228, 0]).mesh({ roughness: .45 });
  // spring: a flat ribbon wound into a spiral inside an open drum
  const pts = []; for (let i = 0; i <= 700; i++) { const a = i / 700 * Math.PI * 2 * 4.5, r = .005 + .0185 * i / 700; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const pos = [], idx = []; pts.forEach(([x, z], i) => { pos.push(x, .029, z, x, .036, z); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  const spring = new THREE.Group(); spring.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#7fa8dc', side: THREE.DoubleSide, metalness: .35, roughness: .35 })));
  spring.add(new Batch().cyl(.0265, .0265, .0012, '#d9a441', [0, .0284, 0], undefined, 64).cyl(.0042, .0042, .012, '#e9d9ae', [0, .034, 0]).mesh(brass));
  const gear = (r, n, h) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * .86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, p = new THREE.Path(); p.absarc(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .19, 0, 6.3); s.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 16 }); g.rotateX(-Math.PI / 2); return g; };
  const mat = c => new THREE.MeshStandardMaterial({ color: c, ...brass });
  const gears = new THREE.Group(), g1 = new THREE.Mesh(gear(.0175, 30, .002), mat('#e0ab45')), g2 = new THREE.Mesh(gear(.0098, 16, .002), mat('#eec36a'));
  g1.position.set(-.007, .044, 0); g2.position.set(.0188, .044, 0); gears.add(g1, g2); gears.userData = { g1, g2 };
  gears.add(new Batch().cyl(.028, .028, .001, '#c4cbcc', [0, .0425, 0], undefined, 64).mesh(steel));
  const cam = new Batch().box(.026, .024, .0014, '#1f6b4f', [0, .058, .006]).box(.012, .012, .002, '#15191b', [0, .058, .0078]).cyl(.0082, .0082, .018, '#23292b', [0, .058, .018], [Math.PI / 2, 0, 0], 40).box(.004, .003, .001, '#e7c66b', [.009, .066, .0072]).box(.004, .003, .001, '#e7c66b', [-.009, .066, .0072]).mesh({ roughness: .5 });
  const bell = new THREE.Mesh(new THREE.LatheGeometry([[.0002, .092], [.006, .0915], [.013, .089], [.0175, .084], [.0195, .078], [.021, .0765], [.0205, .0755]].map(p => new THREE.Vector2(...p)), 64), new THREE.MeshStandardMaterial({ color: '#f0bd55', side: THREE.DoubleSide, metalness: .9, roughness: .2 }));
  const all = { weight, batt, spring, gears, cam, bell };
  return all;
}
