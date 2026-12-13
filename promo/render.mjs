// Renders the reel frame-by-frame into an MP4 (or stills for review).
//   node render.mjs                         -> department-ai-expo.mp4 (full film)
//   node render.mjs --from 40 --to 60       -> partial render (preview)
//   node render.mjs --stills 3,12,30        -> PNG frames in stills/
//   SUB=1 node render.mjs                   -> no motion blur (fast draft)
// Motion blur: each output frame averages SUB evenly spaced sub-frames (360 degree shutter).
import puppeteer from 'puppeteer-core';
import ffmpegPath from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFile } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt; };
const FPS = Number(process.env.FPS || 30);
const SUB = Number(process.env.SUB || 5);
const W = 1080, H = 1920;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// 3D modules and icons need http://, not file://
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = path.join(here, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(here)) { res.writeHead(403).end(); return; }
  readFile(p, (err, buf) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }).end(buf);
  });
}).listen(Number(process.env.PORT || 0));
const port = server.address().port;
if (process.argv.includes('--serve')) { console.log(`Live reel: http://localhost:${port}/index.html`); await new Promise(() => {}); }

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/index.html?render=1`, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.ready, { timeout: 30000 });
await page.evaluate(() => window.ready);
const DURATION = await page.evaluate(() => window.DURATION);
const shot = (t, opts) => page.evaluate((x) => window.renderAt(x), t).then(() => page.screenshot(opts));

const stills = arg('--stills');
if (stills) {
  mkdirSync(path.join(here, 'stills'), { recursive: true });
  // "--stills shots" (or "shots:0.3") = one still per shot at that fraction of the shot
  const times = stills.startsWith('shots')
    ? (await page.evaluate(() => window.SHOT_TIMES)).map(([s, d]) => +(s + d * Number(stills.split(':')[1] || 0.7)).toFixed(2))
    : stills.split(',').map(Number);
  for (const s of times) {
    const file = path.join(here, 'stills', `t${s.toFixed(2).padStart(7, '0')}.png`);
    await shot(s, { path: file, type: 'png' });
    console.log('still', file);
  }
  await browser.close(); server.close();
  process.exit(0);
}

const from = Number(arg('--from', 0)), to = Number(arg('--to', DURATION));
const out = path.join(here, arg('--out', from === 0 && to === DURATION ? 'department-ai-expo.mp4' : `preview_${from}-${to}.mp4`));
const frames = Math.round((to - from) * FPS);
// Input runs at FPS*SUB; tmix averages each run of SUB sub-frames and we keep the last of every group.
const vf = SUB > 1 ? `tmix=frames=${SUB},select='not(mod(n+1\\,${SUB}))',setpts=N/${FPS}/TB` : 'null';
const ff = spawn(ffmpegPath, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS * SUB), '-i', '-',
  '-vf', vf, '-r', String(FPS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });

console.log(`Rendering ${frames} frames x ${SUB} sub-frames (${(to - from).toFixed(1)}s at ${FPS} fps) -> ${out}`);
const started = Date.now();
for (let i = 0; i < frames; i++) {
  for (let k = 0; k < SUB; k++) {
    const buf = await shot(from + (i + (k + 0.5) / SUB - 0.5) / FPS, { type: 'jpeg', quality: 95, optimizeForSpeed: true });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (i % (FPS * 5) === 0) {
    const el = (Date.now() - started) / 1000, eta = i ? (el / i) * (frames - i) : 0;
    console.log(`  ${(i / FPS + from).toFixed(0)}s / ${to.toFixed(0)}s  (${Math.round((i / frames) * 100)}%, ~${Math.round(eta / 60)} min left)`);
  }
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close(); server.close();
console.log(`Done in ${Math.round((Date.now() - started) / 1000)}s -> ${out}`);
