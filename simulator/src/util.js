import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const D = Math.PI / 180;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
// Collects coloured shapes and turns them into one mesh, so the room stays cheap to draw.
export class Batch {
  constructor() { this.g = []; }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g.push(g); return this;
  }
  box(w, h, d, color, p, r) { return this.add(new THREE.BoxGeometry(w, h, d), color, p, r); }
  cyl(r1, r2, h, color, p, r, seg = 24) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, p, r); }
  ball(rad, color, p, s) { return this.add(new THREE.SphereGeometry(rad, 20, 14), color, p, [0, 0, 0], s); }
  lathe(pts, color, p, r, s) { return this.add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 32), color, p, r, s); }
  mesh(opt = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, ...opt }));
    m.castShadow = m.receiveShadow = true; return m;
  }
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const at = (deg, r, y = 0) => V(Math.sin(deg * D) * r, y, Math.cos(deg * D) * r);
