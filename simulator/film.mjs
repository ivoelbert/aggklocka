// Films the simulated breakfast with an ordinary camera sitting off centre, like the
// lens in a real egg would. The video is what the stitcher will get from hardware.
//   node film.mjs breakfast.mp4 [mm off centre]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const [out = 'dist/breakfast.mp4', off = '52'] = process.argv.slice(2);
const W = 540, H = 960, FPS = 30, OVER = 12, FOV = 64;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); page.setDefaultTimeout(0);
await page.addInitScript(() => { let n = 0; window.requestAnimationFrame = f => n++ < 10 ? setTimeout(() => f(performance.now()), 16) : 0; });
await page.goto(new URL('dist/aggklocka.html', import.meta.url).href);
await page.waitForFunction(() => window.__egg); await page.waitForTimeout(2000);
await page.evaluate(([W, H, FOV]) => {
  const { w, sim, r } = __egg, cam = w.slice.clone(), n = .02, t = n * Math.tan(FOV / 2 * Math.PI / 180), s = t * W / H;
  cam.projectionMatrix.makePerspective(-s, s, t, -t, n, 20); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  r.setPixelRatio(1); r.setSize(W, H, false); sim.s = 1; sim.sweeping = true; sim.theta = 360; for (let i = 0; i < 40; i++) w.step(.02);
  window.snap = (deg, off, dt) => { sim.theta = deg; w.step(dt); w.showForSlice(); const a = deg * Math.PI / 180; cam.position.set(Math.sin(a) * off, .058, Math.cos(a) * off); cam.rotation.set(0, Math.PI + a, 0); r.shadowMap.needsUpdate = true; r.setViewport(0, 0, W, H); r.clear(); r.render(w.scene, cam); return r.domElement.toDataURL('image/jpeg', .95); };
}, [W, H, FOV]);
const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let deg = 360; deg > -OVER; deg -= 30 / FPS) {
  const url = await page.evaluate(([d, o, dt]) => snap(d, o, dt), [deg, off / 1000, 1 / FPS]);
  if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await once(ff.stdin, 'drain');
}
ff.stdin.end(); await once(ff, 'close'); await browser.close(); console.log(out);
