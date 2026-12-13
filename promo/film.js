// Department of CSE (AI & ML), RGMCET — vertical expo reel. Deterministic: renderAt(t) draws any instant.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

// ───────────── math ─────────────
const W = 1080, H = 1920;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const P = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out3: (t) => 1 - Math.pow(1 - t, 3),
  in3: (t) => t * t * t,
  inOut3: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outBack: (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ───────────── icons (Lucide) ─────────────
const ICON_NAMES = ['mic', 'audio-lines', 'shield-check', 'lock', 'database', 'file-text', 'graduation-cap', 'chart-column', 'check', 'sparkles', 'globe',
  'brain', 'users', 'zap', 'award', 'briefcase', 'message-square', 'history', 'search', 'badge-check', 'landmark', 'user-round', 'circle-check',
  'file-spreadsheet', 'presentation', 'image', 'clock', 'trending-up', 'arrow-down', 'scan-search', 'calendar', 'crown', 'pencil', 'link'];
const ICONS = {};
async function loadIcons() {
  await Promise.all(ICON_NAMES.map(async (n) => {
    const r = await fetch(`node_modules/lucide-static/icons/${n}.svg`);
    ICONS[n] = (await r.text()).replace(/<!--[\s\S]*?-->/g, '').trim();
  }));
}
const ic = (n, size = 40, sw = 2.2) => (ICONS[n] || '').replace('<svg', `<svg style="width:${size}px;height:${size}px;stroke-width:${sw}"`);

// ───────────── DOM animation helpers ─────────────
let HITS = 0, FLASH = 0, GT = 0, CTA_O = 1;
function hit(t, a, s = 1) { if (t >= a) HITS += s * Math.exp(-(t - a) * 13); }
function fx(el, { x = 0, y = 0, z = 0, s = 1, r = 0, o = 1, blur = 0, rx = 0, ry = 0 } = {}) {
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o <= 0.002 ? 'hidden' : 'visible';
  el.style.transform = `perspective(1400px) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${r}deg) scale(${s})`;
  el.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : 'none';
}
const hide = (el) => fx(el, { o: 0 });
function slam(el, t, a, o = {}) {
  const d = o.d ?? .26, e = E.outExpo(P(t, a, a + d));
  fx(el, { s: lerp(o.from ?? 2.3, 1, e), o: P(t, a, a + d * .3), blur: (1 - e) * 18, x: o.x || 0, y: o.y || 0 });
  hit(t, a + d * .45, o.hit ?? 1);
  return e;
}
function mask(el, t, a, o = {}) { // el = .in inside .mask; letters rise one after another
  const d = o.d ?? .42;
  if (el._ch) {
    const n = el._ch.length, st = Math.min(.028, .4 / n);
    el._ch.forEach((c, i) => { const e = E.outExpo(P(t, a + i * st, a + i * st + d)); c.style.transform = `translate3d(0,${((1 - e) * 118).toFixed(1)}%,0) rotate(${((1 - e) * 12).toFixed(2)}deg)`; });
    return E.outExpo(P(t, a + (n - 1) * st, a + (n - 1) * st + d));
  }
  const e = E.outExpo(P(t, a, a + d));
  el.style.transform = `translate3d(0,${((1 - e) * 112).toFixed(2)}%,0)`;
  return e;
}
function splitChars(el) {
  const grad = [...el.classList].find((c) => /^g\d$/.test(c));
  const walk = (node) => { for (const ch of [...node.childNodes]) { if (ch.nodeType === 3) { const fr = document.createDocumentFragment(); for (const c of ch.textContent) { const sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c; fr.appendChild(sp); } node.replaceChild(fr, ch); } else walk(ch); } };
  walk(el);
  const chars = [...el.querySelectorAll('.ch')];
  if (grad) { const w = el.offsetWidth; chars.forEach((c) => { c.classList.add(grad); c.style.backgroundSize = `${w}px 100%`; c.style.backgroundPosition = `${-(c.offsetLeft - el.offsetLeft)}px 0`; }); el.classList.remove(grad); }
  el._ch = chars;
}
function rise(el, t, a, o = {}) {
  const d = o.d ?? .36, e = E.outExpo(P(t, a, a + d));
  fx(el, { y: (1 - e) * (o.dy ?? 70), x: o.x || 0, o: clamp(e * 1.6), blur: (1 - e) * 10, s: o.s ?? 1 });
  return e;
}
function slide(el, t, a, o = {}) {
  const d = o.d ?? .36, e = E.outExpo(P(t, a, a + d));
  fx(el, { x: (1 - e) * (o.dx ?? 0), y: (1 - e) * (o.dy ?? 0), o: clamp(e * 2), blur: (1 - e) * 14, s: lerp(o.s0 ?? 1, 1, e), rx: (1 - e) * (o.rx ?? 0), ry: (1 - e) * (o.ry ?? 0) });
  return e;
}
function pop(el, t, a, o = {}) {
  const d = o.d ?? .45, p = P(t, a, a + d), e = E.outBack(p);
  fx(el, { s: lerp(o.from ?? .4, 1, e), o: clamp(p * 4), x: o.x || 0, y: o.y || 0 });
  return e;
}
function setText(el, s) { if (el._t !== s) { el.textContent = s; el._t = s; } }
function setHTML(el, s) { if (el._h !== s) { el.innerHTML = s; el._h = s; } }
function typed(el, full, p) { const n = Math.round(full.length * clamp(p)); setText(el, full.slice(0, n) + (p > 0 && p < 1 ? '|' : '')); }
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$0123456789';
function scramble(el, from, to, p) {
  if (p <= 0) { setText(el, from); return; }
  const n = Math.max(from.length, to.length), out = [];
  const step = Math.floor(GT * 40);
  for (let i = 0; i < n; i++) {
    const done = p * (n + 6) - 6 > i;
    if (done) out.push(to[i] || '');
    else if (to[i] === ' ') out.push(' ');
    else out.push(GLYPHS[(i * 7 + step * 13 + i * step) % GLYPHS.length]);
  }
  setText(el, out.join(''));
}
const ghostDrift = (el, t, dur, from = 60, to = -220) => fx(el, { x: lerp(from, to, t / dur), o: 1 });

// ───────────── canvases ─────────────
const fxb = $('fxb').getContext('2d'), fxf = $('fx').getContext('2d');
const GRADC = ['#06b6d4', '#7c3aed', '#ec4899'];
function lgrad(ctx, x0, x1, cols = GRADC) { const g = ctx.createLinearGradient(x0, 0, x1, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; }
function glow(ctx, x, y, r, rgb, a) {
  if (a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function rays(ctx, cx, cy, k, t, rgb = '124,58,237') {
  if (k <= .01) return; ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .12);
  for (let i = 0; i < 14; i++) {
    const a0 = i / 14 * 6.283, w = .06 + .05 * Math.sin(i * 2.7), L = 1500;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L); g.addColorStop(0, `rgba(${i % 2 ? rgb : '6,182,212'},${(.13 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L, a0, a0 + w); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function shadow(ctx, x, y, w, h, a = .22) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, `rgba(30,20,90,${a})`); g.addColorStop(1, 'rgba(30,20,90,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 7); ctx.fill(); ctx.restore();
}
function speedLines(ctx, cx, cy, k, t, rgb = '124,58,237') {
  if (k <= .01) return; const r = rng(77);
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const a = r() * 6.283, sp = r(), off = r(), ph = (t * (1.2 + sp * 2.2) + off) % 1;
    const r1 = 160 + ph * 1300, len = (70 + sp * 320) * k;
    ctx.strokeStyle = `rgba(${i % 3 === 0 ? '6,182,212' : i % 3 === 1 ? rgb : '236,72,153'},${((.12 + .4 * sp) * k * (1 - ph)).toFixed(3)})`;
    ctx.lineWidth = 1.5 + sp * 3.5; ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * (r1 + len), cy + Math.sin(a) * (r1 + len)); ctx.stroke();
  }
}
function sparks(ctx, cx, cy, t, a, o = {}) {
  const k = t - a; if (k < 0 || k > 1.4) return; const r = rng(o.seed || 9), n = o.n || 80;
  const cols = o.cols || ['#06b6d4', '#7c3aed', '#ec4899', '#f59e0b', '#10b981'];
  for (let i = 0; i < n; i++) {
    const ang = r() * 6.283, v = (o.v || 1) * (260 + r() * 820), life = .5 + r() * .7, sz = 4 + r() * 9, ci = Math.floor(r() * cols.length), spin = r() * 6;
    if (k > life) continue;
    const q = k / life, d = v * E.out3(q) * .8;
    ctx.globalAlpha = 1 - q; ctx.fillStyle = cols[ci];
    ctx.save(); ctx.translate(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d + q * q * 120); ctx.rotate(spin + k * 8);
    ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function radialWave(ctx, cx, cy, R, amp, t, a = 1) {
  if (a <= 0) return; const n = 128; ctx.lineCap = 'round'; ctx.lineWidth = 7;
  for (let i = 0; i < n; i++) {
    const ang = i / n * 6.283 - Math.PI / 2;
    const v = (.18 + .82 * Math.abs(Math.sin(i * .61 + t * 7.3) * Math.sin(i * .17 - t * 3.9))) * amp;
    const f = i / n, c = f < .33 ? '6,182,212' : f < .66 ? '124,58,237' : '236,72,153';
    ctx.strokeStyle = `rgba(${c},${(.85 * a).toFixed(3)})`; ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); ctx.lineTo(cx + Math.cos(ang) * (R + v), cy + Math.sin(ang) * (R + v)); ctx.stroke();
  }
}
function lineWave(ctx, x, y, w, amp, t, a = 1) {
  if (a <= 0) return;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const f = i / 260, env = Math.pow(Math.sin(f * Math.PI), 1.4);
      const yy = y + env * amp * (Math.sin(f * 17 + t * (5 + k)) * .6 + Math.sin(f * 41 - t * (8 + k * 1.7)) * .4) * (1 - k * .25);
      i ? ctx.lineTo(x + f * w, yy) : ctx.moveTo(x, yy);
    }
    ctx.strokeStyle = GRADC[k]; ctx.globalAlpha = .85 * a; ctx.lineWidth = 6 - k * 1.5; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const PTC = {};
function textPts(str, size, gap) {
  const key = `${str}|${size}|${gap}`; if (PTC[key]) return PTC[key];
  const ch = Math.ceil(size * 1.25), c = document.createElement('canvas'); c.width = W; c.height = ch;
  const g = c.getContext('2d'); g.font = `900 ${size}px system-ui,-apple-system,sans-serif`; g.letterSpacing = `${-size * .05}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(str, W / 2, ch / 2);
  const d = g.getImageData(0, 0, W, ch).data, pts = [], r = rng(str.length * 31 + size);
  let minx = 1e9, maxx = -1e9;
  for (let y = 0; y < ch; y += gap) for (let x = 0; x < W; x += gap) if (d[(y * W + x) * 4 + 3] > 150) { pts.push([x - W / 2, y - ch / 2, r(), r(), r()]); minx = Math.min(minx, x); maxx = Math.max(maxx, x); }
  pts.w = maxx - minx;
  return (PTC[key] = pts);
}
function morphText(ctx, fromStr, toStr, size, cx, cy, p, o = {}) {
  const gap = o.gap || 11, A = textPts(fromStr, size, gap), B = textPts(toStr, size, gap), rad = gap * .44;
  ctx.fillStyle = lgrad(ctx, cx - B.w / 2, cx + B.w / 2, o.cols || GRADC); ctx.beginPath();
  for (let i = 0; i < B.length; i++) {
    const [tx, ty, r1, r2, r3] = B[i], src = A[i % A.length], e = E.inOut3(clamp((p - r3 * .3) / .7));
    const arc = Math.sin(e * Math.PI) * (80 + r2 * 160);
    const x = lerp(cx + src[0], cx + tx, e) + Math.cos(r1 * 6.28) * arc, y = lerp(cy + src[1], cy + ty, e) + Math.sin(r1 * 6.28) * arc;
    ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, 6.283);
  }
  ctx.fill();
}
function particleText(ctx, str, size, cx, cy, p, t, o = {}) {
  if (p <= 0) return; const gap = o.gap || 10, pts = textPts(str, size, gap), rad = gap * .44;
  ctx.fillStyle = lgrad(ctx, cx - pts.w / 2, cx + pts.w / 2, o.cols || GRADC); ctx.beginPath();
  for (const [tx, ty, r1, r2, r3] of pts) {
    const k = clamp((p - r3 * .4) / .6); if (k <= 0) continue; const e = E.outExpo(k);
    let sx, sy;
    if (o.from) { const f = o.from[Math.floor(r1 * o.from.length)]; sx = f[0]; sy = f[1]; }
    else { const ang = r1 * 6.283, dist = 700 + r2 * 900; sx = cx + Math.cos(ang) * dist; sy = cy + Math.sin(ang) * dist; }
    const x = lerp(sx, cx + tx, e) + (1 - e) * 140 * Math.sin(r2 * 30 + t * 4), y = lerp(sy, cy + ty, e) + (1 - e) * 140 * Math.cos(r1 * 30 + t * 4);
    const rr = rad * (.5 + .5 * e);
    ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, 6.283);
  }
  ctx.fill();
}

// ───────────── background shader ─────────────
const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;
const BGR = new THREE.WebGLRenderer({ canvas: $('bg'), antialias: false, preserveDrawingBuffer: true });
BGR.setPixelRatio(1); BGR.setSize(W, H, false); BGR.outputColorSpace = THREE.LinearSRGBColorSpace;
const hex3 = (h) => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const bgU = { uT: { value: 0 }, uA: { value: hex3('#9fe6ff') }, uB: { value: hex3('#d6c8ff') }, uC: { value: hex3('#ffc2e2') } };
const bgMat = new THREE.ShaderMaterial({
  uniforms: bgU, depthTest: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uA,uB,uC; varying vec2 vUv;\n${NOISE}
    void main(){
    vec2 p = vec2(vUv.x, vUv.y*1.78);
    float t = uT*.07;
    vec2 q = vec2(snoise(vec3(p*.55, t)), snoise(vec3(p*.55+3.7, -t)));
    float n1 = snoise(vec3(p*.7 + q*.9, t*1.3))*.5+.5;
    float n2 = snoise(vec3(p*.6 - q*.8 + 7.0, -t))*.5+.5;
    float n3 = snoise(vec3(p*.5 + 13.0, t*.8))*.5+.5;
    vec3 base = vec3(.975,.978,1.0);
    vec3 col = base;
    col = mix(col, uA, smoothstep(.3,.95,n1)*.62);
    col = mix(col, uB, smoothstep(.3,.95,n2)*.6);
    col = mix(col, uC, smoothstep(.5,1.0,n3)*.55);
    col = mix(col, base, smoothstep(.75,1.,1.-vUv.y)*.0);
    float sheen = smoothstep(.0,.9, sin((p.x*2.2 + p.y*.8 - uT*.25 + q.x)*3.1415)*.5+.5);
    col += vec3(1.)*sheen*.035;
    float gr = fract(sin(dot(gl_FragCoord.xy + fract(uT*7.)*91., vec2(12.9898,78.233)))*43758.5453);
    col += (gr-.5)*.022;
    gl_FragColor = vec4(col,1.);
  }`,
});
const bgScene = new THREE.Scene(); bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
const bgCam = new THREE.Camera();
const PALS = [
  ['#9fe6ff', '#d6c8ff', '#ffc2e2'], // 0 sky / violet / pink
  ['#d4c4ff', '#ffbfdc', '#ffd8b4'], // 1 violet / pink / peach
  ['#aef0dc', '#b4e3ff', '#d6ccff'], // 2 mint / sky / lilac
  ['#ffdf9e', '#ffbfd4', '#e4d2ff'], // 3 amber / pink
  ['#b7f2cf', '#b6ecff', '#e1f6c0'], // 4 green / cyan
  ['#bcd0ff', '#c9b8ff', '#a8eeff'], // 5 blue / violet
];

// ───────────── 3D world ─────────────
const R3 = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true, preserveDrawingBuffer: true });
R3.setPixelRatio(1); R3.setSize(W, H, false); R3.setClearColor(0x000000, 0);
R3.toneMapping = THREE.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(R3).fromScene(new RoomEnvironment(), .04).texture;
const FOV = 30, CAMZ = 12;
const cam = new THREE.PerspectiveCamera(FOV, W / H, .1, 100); cam.position.set(0, 0, CAMZ);
const UNIT = H / (2 * CAMZ * Math.tan(FOV / 2 * Math.PI / 180)); // px per world unit at z=0
const wx = (px) => (px - W / 2) / UNIT, wy = (py) => (H / 2 - py) / UNIT;
scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe3ff, 1.1));
const keyL = new THREE.DirectionalLight(0xffffff, 2.4); keyL.position.set(4, 7, 9); scene.add(keyL);
const rimL = new THREE.DirectionalLight(0xc4b5fd, 1.6); rimL.position.set(-6, -2, -4); scene.add(rimL);

// iridescent AI core
const coreU = { uT: { value: 0 }, uAmp: { value: .2 } };
const coreMat = new THREE.MeshPhysicalMaterial({ color: 0xe9e4ff, metalness: .75, roughness: .06, iridescence: 1, iridescenceIOR: 1.7,
  iridescenceThicknessRange: [200, 900], clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 });
coreMat.onBeforeCompile = (sh) => {
  sh.uniforms.uT = coreU.uT; sh.uniforms.uAmp = coreU.uAmp;
  sh.vertexShader = `uniform float uT;\nuniform float uAmp;\n${NOISE}
vec3 dsp(vec3 n){ float d = snoise(n*.85 + vec3(0., uT*.55, uT*.35))*.8 + snoise(n*1.7 - vec3(uT*.6))*.2; return n*(1.0 + uAmp*d); }
` + sh.vertexShader
    .replace('#include <beginnormal_vertex>', `
  vec3 n0 = normalize(position);
  vec3 tA = normalize(cross(n0, abs(n0.y) > .99 ? vec3(1.,0.,0.) : vec3(0.,1.,0.)));
  vec3 tB = normalize(cross(n0, tA));
  vec3 q0 = dsp(n0), qA = dsp(normalize(n0 + tA*.012)), qB = dsp(normalize(n0 + tB*.012));
  vec3 objectNormal = normalize(cross(qA - q0, qB - q0));
  if (dot(objectNormal, n0) < 0.) objectNormal = -objectNormal;
  vec3 dispPos = q0;`)
    .replace('#include <begin_vertex>', 'vec3 transformed = dispPos;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 nV = normalize(vNormal); float fr = pow(1.0 - abs(nV.z), 2.0);
    vec3 tint = mix(vec3(0.0,.62,.86), vec3(.45,.2,.98), nV.y*.5+.5);
    tint = mix(tint, vec3(.98,.25,.62), clamp(nV.x*.8+.2, 0., 1.)*.65);
    totalEmissiveRadiance += tint*(.28 + 1.1*fr); }`);
};
const coreM = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 48), coreMat); scene.add(coreM);

const rings = new THREE.Group(); scene.add(rings);
[[0x06b6d4, 1.3], [0x7c3aed, 1.48], [0xec4899, 1.66]].forEach(([c, r]) => {
  rings.add(new THREE.Mesh(new THREE.TorusGeometry(r, .016, 14, 260),
    new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .55, metalness: .6, roughness: .2, clearcoat: 1 })));
});

// Echo Show device
const scrC = document.createElement('canvas'); scrC.width = 1280; scrC.height = 800;
const S2 = scrC.getContext('2d');
const scrTex = new THREE.CanvasTexture(scrC); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
const dev = new THREE.Group(); scene.add(dev);
const devFace = new THREE.Group(); dev.add(devFace);
devFace.add(new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.0, .1, 6, .05),
  new THREE.MeshPhysicalMaterial({ color: 0x15161d, roughness: .3, metalness: .25, clearcoat: 1, clearcoatRoughness: .06 })));
const devScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9375), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
devScreen.position.z = .0505; devFace.add(devScreen);
const devBar = new THREE.Mesh(new THREE.BoxGeometry(1.25, .014, .02), new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, toneMapped: false }));
devBar.position.set(0, -.505, .045); devFace.add(devBar);
devFace.rotation.x = -.1;
const devBase = new THREE.Mesh(new RoundedBoxGeometry(1.52, .6, .66, 8, .26), new THREE.MeshStandardMaterial({ color: 0x3b3e49, roughness: .95 }));
devBase.position.set(0, -.3, -.34); dev.add(devBase);

function wrap(g, text, maxW) {
  const words = String(text).split(' '), lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }
  if (cur) lines.push(cur); return lines;
}
function drawScreen(st, t) {
  const g = S2;
  const bg = g.createLinearGradient(0, 0, 1280, 800); bg.addColorStop(0, '#0a1135'); bg.addColorStop(1, '#1b0a3a'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 800);
  glow(g, 1120 + Math.sin(t) * 40, 90, 760, '124,58,237', .6); glow(g, 120, 760 + Math.cos(t) * 30, 760, '6,182,212', .45); glow(g, 700, 900, 500, '236,72,153', .25);
  const mg = g.createLinearGradient(44, 40, 104, 100); mg.addColorStop(0, '#06b6d4'); mg.addColorStop(1, '#ec4899');
  g.fillStyle = mg; g.beginPath(); g.arc(78, 74, 30, 0, 7); g.fill();
  g.fillStyle = '#fff'; [10, 20, 30, 20, 10].forEach((hh, i) => g.fillRect(60 + i * 8, 74 - hh / 2 * (.6 + .4 * Math.abs(Math.sin(t * 6 + i))), 4, hh * (.6 + .4 * Math.abs(Math.sin(t * 6 + i)))));
  g.font = '600 32px system-ui'; g.fillStyle = '#c7cdf5'; g.textBaseline = 'middle'; g.fillText(st.mode === 'listen' ? 'Listening…' : 'Department Assistant', 126, 76);
  g.textBaseline = 'alphabetic';
  if (st.mode === 'home') {
    g.font = '800 104px system-ui'; g.fillStyle = '#fff'; g.fillText('Hi! Ask me', 64, 330); g.fillText('anything.', 64, 450);
    g.font = '500 38px system-ui'; g.fillStyle = '#a5b4fc'; g.fillText('Students · Results · Faculty · College', 64, 560);
  } else if (st.mode === 'listen') {
    for (let i = 0; i < 44; i++) {
      const v = (.15 + .85 * Math.abs(Math.sin(i * .7 + t * 9) * Math.sin(i * .21 - t * 5))) * 180;
      const c = i < 15 ? '#22d3ee' : i < 30 ? '#a78bfa' : '#f472b6'; g.fillStyle = c;
      g.fillRect(160 + i * 22, 330 - v / 2, 12, v);
    }
    g.font = 'italic 600 46px system-ui'; g.fillStyle = '#fff';
    wrap(g, `“${st.q || ''}”`, 1120).slice(0, 2).forEach((l, i) => g.fillText(l, 64, 560 + i * 60));
  } else {
    g.font = 'italic 500 36px system-ui'; g.fillStyle = '#67e8f9'; g.fillText(`“${st.q || ''}”`, 64, 200);
    const big = st.big || 92; g.font = `800 ${big}px system-ui`; g.fillStyle = '#fff';
    const ls = wrap(g, st.a || '', 1150).slice(0, 3); ls.forEach((l, i) => g.fillText(l, 64, 320 + i * big * 1.08));
    g.font = '500 38px system-ui'; g.fillStyle = '#c3cbee'; g.fillText(st.s || '', 64, 320 + ls.length * big * 1.08 + 40);
  }
  const sh = g.createLinearGradient(0, 0, 1280, 800); sh.addColorStop(0, 'rgba(255,255,255,.08)'); sh.addColorStop(.35, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, 1280, 800);
  scrTex.needsUpdate = true;
}

// talent graph
const graph = new THREE.Group(); scene.add(graph);
const GN = 64, GP = [];
{
  const fixed = [[0, 0, 0], [-1.15, .95, .45], [1.25, .7, -.25], [.75, -1.15, .55], [-1.35, -.55, -.4], [1.45, -.45, .35], [-.55, -1.35, -.6], [.25, 1.45, -.5], [-1.6, .25, .8]];
  const r = rng(4242);
  for (let i = 0; i < GN; i++) {
    if (i < fixed.length) { GP.push(new THREE.Vector3(...fixed[i])); continue; }
    const th = r() * 6.283, ph = Math.acos(2 * r() - 1), rr = 1.2 + r() * .9;
    GP.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * rr, Math.cos(ph) * rr * 1.1, Math.sin(ph) * Math.sin(th) * rr));
  }
}
const gNodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshPhysicalMaterial({ roughness: .25, metalness: .2, clearcoat: 1, color: 0xffffff }), GN);
graph.add(gNodes);
{
  const segs = [];
  for (let i = 1; i < GN; i++) {
    const d = GP.map((p, j) => [p.distanceTo(GP[i]), j]).filter(([, j]) => j !== i && j !== 0).sort((a, b) => a[0] - b[0]);
    for (const [, j] of d.slice(0, 2)) segs.push(...GP[i].toArray(), ...GP[j].toArray());
  }
  for (let i = 4; i < 9; i++) segs.push(0, 0, 0, ...GP[i].toArray());
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
  graph.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: .22 })));
}
const tubes = [1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16), new THREE.MeshBasicMaterial({ color: 0x8b5cf6, toneMapped: false })); graph.add(m); return m; });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const gCol = new THREE.Color();
function proj(obj, local) { _v.copy(local); obj.localToWorld(_v); _v.project(cam); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H]; }

// extruded, glossy 3D lettering — one mesh per letter so each can fly in on its own
let FONT = null; const TXT = {};
const TXT_COLS = [new THREE.Color('#06b6d4'), new THREE.Color('#7c3aed'), new THREE.Color('#ec4899')];
function buildText(key, str) {
  const sz = 1, sc = sz / FONT.data.resolution, g = new THREE.Group(), letters = []; let x = 0;
  const n = [...str].filter((c) => c !== ' ').length; let li = 0;
  for (const ch of str) {
    const gl = FONT.data.glyphs[ch] || FONT.data.glyphs['?'], w = gl.ha * sc;
    if (ch !== ' ') {
      const geo = new TextGeometry(ch, { font: FONT, size: sz, depth: sz * .32, curveSegments: 10, bevelEnabled: true, bevelThickness: sz * .05, bevelSize: sz * .028, bevelSegments: 5 });
      geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -sz * .36, -sz * .16);
      const f = n > 1 ? li / (n - 1) : 0, col = f < .5 ? TXT_COLS[0].clone().lerp(TXT_COLS[1], f * 2) : TXT_COLS[1].clone().lerp(TXT_COLS[2], f * 2 - 1);
      const mat = new THREE.MeshPhysicalMaterial({ color: col, metalness: .55, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, iridescence: .3, iridescenceIOR: 1.4, envMapIntensity: .9, emissive: col, emissiveIntensity: .06 });
      const m = new THREE.Mesh(geo, mat); m.userData.cx = x + w / 2; letters.push(m); g.add(m); li++;
    }
    x += w;
  }
  letters.forEach((m) => { m.userData.cx -= x / 2; });
  g.visible = false; scene.add(g); TXT[key] = { g, letters, width: x };
}
function text3D(key, cx, cy, widthPx, t, a, o = {}) {
  const T = TXT[key]; if (!T) return; T.g.visible = true;
  T.g.position.set(wx(cx), wy(cy), 0); T.g.scale.setScalar(widthPx / UNIT / T.width);
  T.g.rotation.set(.18 + Math.sin(GT * .5) * .05, -.32 + Math.sin(GT * .4) * .12, 0);
  T.letters.forEach((m, i) => {
    const p = E.outExpo(P(t, a + i * .06, a + i * .06 + .85));
    m.position.set(m.userData.cx, (1 - p) * -1.4, (1 - p) * 5);
    m.rotation.set((1 - p) * -2.4 + Math.sin(GT * 1.3 + i * .5) * .05, (1 - p) * 1.6 + Math.sin(GT * .9 + i * .7) * .1, 0);
    m.scale.setScalar(Math.max(.001, p));
  });
}
// particle galaxy that collapses into the AI core
const GAL_N = 14000;
const galGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array(GAL_N * 3), col = new Float32Array(GAL_N * 3), rnd = new Float32Array(GAL_N * 3), r = rng(31337);
  const cs = [new THREE.Color('#06b6d4'), new THREE.Color('#7c3aed'), new THREE.Color('#ec4899'), new THREE.Color('#3b82f6')];
  for (let i = 0; i < GAL_N; i++) {
    const rr = Math.pow(r(), .55) * 3.6, arm = (i % 3) * 2.094, a = arm + rr * 1.7 + (r() - .5) * .55;
    pos[i * 3] = Math.cos(a) * rr + (r() - .5) * .25; pos[i * 3 + 1] = (r() - .5) * .22 * (1.2 - rr / 3.6); pos[i * 3 + 2] = Math.sin(a) * rr + (r() - .5) * .25;
    const c = cs[Math.floor(r() * 4)]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    rnd[i * 3] = r(); rnd[i * 3 + 1] = r(); rnd[i * 3 + 2] = r();
  }
  galGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); galGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); galGeo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 3));
}
const galU = { uT: { value: 0 }, uC: { value: 0 }, uS: { value: 105 }, uA: { value: 1 } };
const galaxy = new THREE.Points(galGeo, new THREE.ShaderMaterial({
  uniforms: galU, transparent: true, depthWrite: false, vertexColors: true,
  vertexShader: `uniform float uT, uC, uS; attribute vec3 aRand; varying vec3 vC; varying float vR;
    void main(){ vec3 p = position; float r = length(p.xz); float ang = uT * (.18 + .55 / (.4 + r));
      p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
      vec3 dir = normalize(p + vec3(.0001)); float k = clamp(uC * 1.35 - aRand.z * .35, 0., 1.); k = k*k*(3.-2.*k);
      p = mix(p, dir * (1.02 + aRand.x * .08), k);
      vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = uS * (.45 + aRand.y * .9) / -mv.z; vC = color; vR = aRand.y; }`,
  fragmentShader: `uniform float uA; varying vec3 vC; varying float vR; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vC * .9, smoothstep(.5, .1, d) * uA); }`,
}));
galaxy.visible = false; scene.add(galaxy);
function galaxyAt(x, y, sizePx, collapse, a = 1) {
  galaxy.visible = true; galaxy.position.set(wx(x), wy(y), -1); galaxy.scale.setScalar(sizePx / (7.2 * UNIT) * 2.2);
  galaxy.rotation.set(1.05, 0, -.25); galU.uT.value = GT; galU.uC.value = collapse; galU.uA.value = a;
}
function reset3D() { coreM.visible = rings.visible = dev.visible = graph.visible = galaxy.visible = false; for (const k in TXT) TXT[k].g.visible = false; }
function core(x, y, d, o = {}) {
  coreM.visible = true; coreM.position.set(wx(x), wy(y), o.z || 0); coreM.scale.setScalar(d / (2 * UNIT));
  coreU.uAmp.value = (o.amp ?? .22) * .7; coreM.rotation.set(GT * .23, GT * .31, 0);
}
function ringsAt(x, y, d, o = {}) {
  rings.visible = true; rings.position.set(wx(x), wy(y), 0); rings.scale.setScalar(d / (2 * 1.66 * UNIT));
  const sp = o.spin ?? 1;
  rings.children.forEach((m, i) => m.rotation.set(1.15 + Math.sin(GT * .6 + i * 2) * .35 + i * .45, GT * sp * (.7 + i * .3) + i * 2.1, Math.sin(GT * .4 + i) * .2));
}
function device(x, y, wpx, o = {}) {
  dev.visible = true; dev.position.set(wx(x), wy(y), 0); dev.scale.setScalar(wpx / (1.6 * UNIT));
  dev.rotation.set(o.rx ?? .06, o.ry ?? 0, o.rz ?? 0);
  devBar.material.opacity = clamp(o.listen ?? 0) * (.7 + .3 * Math.sin(GT * 10));
  drawScreen(o.screen || { mode: 'home' }, GT);
  shadow(fxb, x + (o.ry ?? 0) * 40, y + wpx * .42, wpx * 1.15, 90, .26);
}

// ───────────── shots ─────────────
const SHOTS = [];
function shot(dur, tin, pal, build, render, opts = {}) { SHOTS.push({ dur, tin, pal, build, render, ...opts }); }
const refs = (root) => { const r = {}; root.querySelectorAll('[data-k]').forEach((e) => (r[e.dataset.k] = e)); return r; };
// mask line: centered (c) or left at x; text fitted to width fw (capped at max px)
const ML = (k, txt, top, { cls = '', fw = 920, max = 400, x = null } = {}) =>
  `<div class="a mask" ${x == null ? 'data-c' : ''} style="top:${top}px;${x != null ? `left:${x}px` : ''}"><span class="in big ${cls}" data-k="${k}" data-fit="${fw}" data-max="${max}">${txt}</span></div>`;
const BIG = (k, txt, top, { cls = '', fw = 920, max = 400, x = null } = {}) =>
  `<div class="a" ${x == null ? 'data-c' : ''} data-k="${k}" style="top:${top}px;${x != null ? `left:${x}px` : ''}"><span class="big ${cls}" data-fit="${fw}" data-max="${max}">${txt}</span></div>`;
const GHOST = (k, txt, top, size = 400) => `<div class="a ghost" data-k="${k}" style="top:${top}px;font-size:${size}px">${txt}</div>`;
const LBL = (k, txt, top, icon = null, x = null) => `<div class="a lbl" ${x == null ? 'data-c' : ''} data-k="${k}" style="top:${top}px;${x != null ? `left:${x}px` : ''}"><i class="lbar"></i>${txt}</div>`;
const VB = '<span class="mic"><i></i><i></i><i></i><i></i></span>';
const BUB = (k, top, left = 80, txt = '') => `<div class="a bubble" data-k="${k}" style="top:${top}px;left:${left}px">${VB}<span data-k="${k}t">${txt}</span></div>`;
const SUBT = (k, html, top) => `<div class="a subt" data-c data-k="${k}" style="top:${top}px">${html}</div>`;

// 1 — HOOK: ASK / ANYTHING.
shot(2.0, 'flash', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'VOICE · VOICE', 240, 420);
  f.innerHTML = BIG('w1', 'ASK', 430, { fw: 700, max: 420 }) + BIG('w2', 'ANYTHING.', 860, { cls: 'g1', fw: 960 }) + LBL('l', 'RGMCET · CSE (AI &amp; ML)', 1130, 'sparkles');
}, (t, r) => {
  ghostDrift(r.gh, t, 2, 100, -300);
  slam(r.w1, t, .05, { from: 3 }); slam(r.w2, t, .5, { from: 2.6, hit: 1.4 });
  rise(r.l, t, .95);
  speedLines(fxf, 540, 860, P(t, .5, .7) * (1 - P(t, .9, 1.6)), GT);
  galaxyAt(540, 1420, 1300, .25 * P(t, .2, 2));
  core(540, 1420, 440 * E.outBack(P(t, .2, .9)), { amp: .2 + .25 * Math.exp(-Math.max(0, t - .5) * 4) });
  ringsAt(540, 1420, 620 * E.out3(P(t, .4, 1.1)), { spin: 2 });
});

// 2 — Your department now talks.
shot(2.4, 'zoom', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'TALK · TALK', 1420, 380);
  f.innerHTML = ML('a', 'Your', 230, { fw: 420, max: 170 }) + ML('b', 'department', 390, { fw: 940 }) + ML('c', 'now talks.', 590, { cls: 'g2', fw: 900 });
}, (t, r) => {
  ghostDrift(r.gh, t, 2.4, 0, -340);
  mask(r.a, t, .05); mask(r.b, t, .15); mask(r.c, t, .55); hit(t, .62, 1.1);
  const en = P(t, .55, .8);
  galaxyAt(540, 1230, 1500, .25 + .75 * E.inOut3(P(t, .1, .75)), 1 - P(t, 1.6, 2.2));
  core(540, 1230, 600, { amp: .2 + .35 * en * (.6 + .4 * Math.sin(GT * 9)) });
  radialWave(fxf, 540, 1230, 340, 120 * en, GT, en);
});

// 3 — Question tunnel
const TUNNEL = ['Who is our chairman?', 'Top 5 by CGPA?', 'Who heads AI & ML?', 'Update Arjun’s attendance', 'Who knows Python?', 'Our NAAC grade?',
  'Latest department event?', 'How many got placed?', 'Who has backlogs?', 'Faculty with a PhD?', 'What does he teach?', 'Who is the principal?', 'Attendance below 75%?', 'Compare Kiran and Varun'];
shot(2.6, 'whipU', 5, (f) => {
  f.innerHTML = `<div class="a" data-k="tun" style="left:0;top:0;width:1080px;height:1920px;perspective:900px;perspective-origin:540px 1120px">${TUNNEL.map((q, i) => BUB('q' + i, 0, 0, q)).join('')}</div>`
    + ML('a', 'Every question.', 250, { fw: 900 }) + ML('b', 'One voice.', 400, { cls: 'g1', fw: 760 });
}, (t, r) => {
  mask(r.a, t, .1); mask(r.b, t, .3);
  speedLines(fxb, 540, 1120, .9, GT);
  TUNNEL.forEach((q, i) => {
    const el = r['q' + i]; if (!el._w) { el._w = el.offsetWidth; el._h = el.offsetHeight; }
    const ph = (t * .55 + i / TUNNEL.length) % 1, ang = i * 2.39996 + .4;
    const z = lerp(-2200, 420, Math.pow(ph, 1.5)), R = 360;
    const x = 540 + Math.cos(ang) * R - el._w / 2, y = 1120 + Math.sin(ang) * R * 1.2 - el._h / 2;
    el.style.transform = `translate3d(${x}px,${y}px,${z}px) scale(1.5)`;
    el.style.opacity = (P(ph, 0, .18) * (1 - P(ph, .72, .9))).toFixed(3);
    el.style.visibility = 'visible'; el.style.filter = 'none';
  });
});

// 4 — Title reveal: 3D lettering
shot(3.0, 'liquid', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'CSE · AI &amp; ML', 1540, 300);
  f.innerHTML = LBL('l', 'Introducing the voice of', 740) + ML('a', 'Department of', 790, { fw: 700 }) + SUBT('s', '<b>RGMCET</b> · Nandyal', 1470);
}, (t, r) => {
  ghostDrift(r.gh, t, 3, 0, -400);
  const e = E.outExpo(P(t, 0, .7));
  rays(fxb, 540, 470, e, GT);
  core(540, 470, lerp(160, 380, e), { amp: .18 + .4 * Math.exp(-t * 3) });
  ringsAt(540, 470, lerp(260, 600, e), { spin: lerp(4, 1, e) });
  sparks(fxf, 540, 470, t, .05, { n: 110, v: 1.2 });
  rise(r.l, t, .25); mask(r.a, t, .35);
  text3D('cse', 540, 1105, 780, t, .55); text3D('aiml', 540, 1360, 760, t, .85);
  hit(t, .9, 1.2); rise(r.s, t, 1.4);
});

// 5 — Device reveal
shot(2.8, 'flash', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'ECHO SHOW', 1250, 340);
  f.innerHTML = LBL('l', 'Meet', 210, 'audio-lines') + ML('a', 'Your department’s', 260, { fw: 940 }) + ML('b', 'own voice.', 400, { cls: 'g2', fw: 760 })
    + `<div class="a" data-c style="top:1490px"><span class="chip" data-k="c0"><i class="dot"></i>Voice-first</span>&nbsp;&nbsp;<span class="chip" data-k="c1"><i class="dot"></i>Instant</span>&nbsp;&nbsp;<span class="chip" data-k="c2"><i class="dot"></i>Private</span></div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 2.8, 100, -300);
  rise(r.l, t, .1); mask(r.a, t, .15); mask(r.b, t, .35);
  const e = E.outExpo(P(t, 0, 1.1));
  device(540, 1000 + (1 - e) * 500, 900, { ry: lerp(-1.3, -.28, e) + t * .05, rx: lerp(.5, .08, e), listen: P(t, 1, 1.3) });
  ['c0', 'c1', 'c2'].forEach((k, i) => pop(r[k], t, 1.2 + i * .12));
});

// 6 — You ask. It answers.
shot(1.8, 'whipL', 1, (f, b) => {
  b.innerHTML = GHOST('gh', 'ASK · ANSWER', 1350, 360);
  f.innerHTML = BIG('a', 'You ask.', 470, { fw: 860 }) + BIG('b', 'It answers.', 760, { cls: 'g2', fw: 980 });
}, (t, r) => {
  ghostDrift(r.gh, t, 1.8, 0, -400);
  rays(fxb, 540, 700, P(t, .5, .9), GT);
  slam(r.a, t, .04, { from: 2.4 }); slam(r.b, t, .6, { from: 2.4, hit: 1.3 });
  lineWave(fxf, 60, 1230, 960, 160 * P(t, 0, .2), GT, 1);
});

// Q&A shots
function qa(cfg) {
  shot(cfg.dur || 2.8, cfg.tin, cfg.pal ?? 1, (f, b) => {
    b.innerHTML = GHOST('gh', cfg.ghost, 600, 360);
    f.innerHTML = LBL('l', cfg.tag, 205, cfg.icon, 84) + BUB('q', 252, 80)
      + cfg.a.map((ln, i) => ML('a' + i, ln, 1095 + i * (cfg.lh || 170), { cls: i === cfg.a.length - 1 ? (cfg.cls || 'g1') : '', fw: 940, max: cfg.max || 190 })).join('')
      + SUBT('s', cfg.sub, 1095 + cfg.a.length * (cfg.lh || 170) + 30, cfg.subIcon || 'badge-check');
  }, (t, r) => {
    ghostDrift(r.gh, t, 2.8, cfg.ry > 0 ? -300 : 60, cfg.ry > 0 ? 60 : -300);
    rise(r.l, t, .02); slide(r.q, t, 0, { dx: -260 });
    typed(r.qt, cfg.q, P(t, .04, .45));
    const ans = t >= .62;
    const e = E.outExpo(P(t, 0, .6));
    device(540, 770, 700, { ry: cfg.ry + (1 - e) * cfg.ry * 1.6 + t * .04 * Math.sign(-cfg.ry), rx: (cfg.rx ?? .08) + (1 - e) * .2, listen: P(t, .05, .2) * (1 - P(t, .55, .7)),
      screen: ans ? { mode: 'answer', q: cfg.q, a: cfg.screen || cfg.a.join(' '), s: cfg.sub.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), big: cfg.big } : { mode: 'listen', q: cfg.q } });
    { const wk = P(t, .05, .2) * (1 - P(t, .55, .72)); if (wk > .01) lineWave(fxf, 60, 1260, 960, 150 * wk, GT, wk); }
    cfg.a.forEach((_, i) => mask(r['a' + i], t, .66 + i * .1));
    hit(t, .74, 1); rise(r.s, t, .95);
    if (cfg.extra) cfg.extra(t, r);
  });
}
qa({ tin: 'whipL', pal: 1, tag: 'Leadership', icon: 'crown', q: 'Who is our chairman?', a: ['Dr. M.', 'Santhi Ramudu'], sub: 'Founder &amp; <b>Chairman</b> · RGM Group', ghost: 'CHAIRMAN', ry: -.42, screen: 'Dr. M. Santhi Ramudu' });
qa({ tin: 'whipR', pal: 0, tag: 'Leadership', icon: 'landmark', q: 'Who is the principal?', a: ['Dr. T.', 'Jayachandra Prasad'], sub: '<b>Principal</b> · RGMCET', ghost: 'PRINCIPAL', ry: .42, cls: 'g2', screen: 'Dr. T. Jayachandra Prasad', big: 84 });
qa({ tin: 'whipL', pal: 5, tag: 'Department', icon: 'brain', q: 'Who heads AI & ML?', a: ['Dr. G.', 'Kishor Kumar'], sub: 'Professor &amp; <b>Head</b> · CSE (AI &amp; ML)', ghost: 'HOD · HOD', ry: -.3, rx: .2, cls: 'g5', screen: 'Dr. G. Kishor Kumar' });
qa({ tin: 'whipU', pal: 2, tag: 'Faculty', icon: 'users', q: 'How many faculty in AI & ML?', a: ['21 faculty'], max: 240, sub: '<b>5</b> PhD holders · <b>1</b> Professor &amp; HOD', ghost: 'FACULTY', ry: .36, cls: 'g4', screen: '21 faculty members' });

// 11 — NAAC A+
shot(2.0, 'liquid', 3, (f, b) => {
  b.innerHTML = GHOST('gh', 'NAAC · NAAC', 1450, 360);
  f.innerHTML = LBL('l', 'Accredited', 260, 'award') + BIG('a', 'A+', 420, { cls: 'g3', fw: 760, max: 640 })
    + BIG('b', 'NAAC · CGPA 3.54', 1140, { fw: 880, max: 96 }) + SUBT('s', 'NBA accredited <b>4×</b> · Autonomous since <b>2010</b>', 1290);
}, (t, r) => {
  ghostDrift(r.gh, t, 2, 0, -300);
  rise(r.l, t, .05); slam(r.a, t, .08, { from: 3.2, hit: 1.6 }); rise(r.b, t, .45); rise(r.s, t, .6);
  ringsAt(540, 760, 1000, { spin: 2.2 });
  speedLines(fxb, 540, 760, 1 - P(t, .3, 1.2), GT, '245,158,11');
  sparks(fxf, 540, 760, t, .2, { n: 90, cols: ['#f59e0b', '#f43f5e', '#c026d3', '#fde68a'] });
});

// 12 — placements: last year's 471 re-forms into 597
shot(3.2, 'whipL', 3, (f, b) => {
  b.innerHTML = GHOST('gh', 'PLACEMENTS', 1500, 300);
  f.innerHTML = LBL('l', 'Placements', 200, null, 84) + BUB('q', 250, 80, 'How many got placed?')
    + `<div class="a lbl" data-c data-k="yr" style="top:520px;font-size:30px"></div>`
    + BIG('a', 'students placed', 1150, { fw: 860, max: 120 }) + SUBT('s', 'in <b>2025–26</b> · up from 471', 1310);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.2, 60, -300);
  rise(r.l, t, 0); slide(r.q, t, 0, { dx: -260 });
  const morph = P(t, 1.05, 1.9);
  if (morph <= 0) particleText(fxf, '471', 440, 540, 800, P(t, .15, .95), GT, { gap: 11, cols: ['#94a3b8', '#7c3aed', '#94a3b8'] });
  else morphText(fxf, '471', '597', 440, 540, 800, morph, { cols: ['#f59e0b', '#f43f5e', '#c026d3'] });
  setHTML(r.yr, `<i class="lbar"></i>${morph < .5 ? '2024–25' : '2025–26'}`);
  rise(r.yr, t, .3);
  glow(fxb, 540, 800, 560, '244,63,94', .22 * P(t, 1.6, 2.1)); rays(fxb, 540, 800, P(t, 1.6, 2.2), GT, '244,63,94');
  sparks(fxf, 540, 800, t, 1.85, { n: 90, cols: ['#f59e0b', '#f43f5e', '#c026d3', '#fde68a'] }); hit(t, 1.85, 1.1);
  rise(r.a, t, 1.95); rise(r.s, t, 2.15);
});

// 13 — fact flipboard
const FACTS = [['landmark', '1995', 'Established'], ['award', 'A+', 'NAAC grade'], ['badge-check', 'NBA 4×', 'Accredited'],
  ['trending-up', '201–300', 'NIRF 2025'], ['chart-column', '#83', 'Times 2026'], ['globe', '32 acres', 'Campus'],
  ['briefcase', '597', 'Placed 25–26'], ['users', '21', 'AI &amp; ML faculty'], ['graduation-cap', '2010', 'Autonomous']];
shot(3.0, 'whipR', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'RGMCET · RGMCET', 1590, 260);
  f.innerHTML = LBL('l', 'Knows your college', 210, 'database') + ML('a', 'Every fact.', 260, { fw: 760 })
    + FACTS.map(([icn, v, l], i) => `<div class="a glass tile" data-k="t${i}" style="left:${66 + (i % 3) * 324}px;top:${520 + Math.floor(i / 3) * 324}px"><div class="ti" style="font-size:24px;font-weight:900">${String(i + 1).padStart(2, '0')}</div><div><div class="tv ${i % 2 ? 'g1' : ''}" style="font-size:${v.length > 5 ? 50 : 64}px">${v}</div><div class="tl">${l}</div></div></div>`).join('');
}, (t, r) => {
  ghostDrift(r.gh, t, 3, 0, -500);
  rise(r.l, t, 0); mask(r.a, t, .08);
  FACTS.forEach((_, i) => {
    const a = .2 + ((i % 3) + Math.floor(i / 3)) * .09, e = E.outBack(P(t, a, a + .5)), fl = P(t, 1.9 + i * .03, 2.2 + i * .03);
    fx(r['t' + i], { ry: (1 - e) * 95 + Math.sin(fl * Math.PI) * 25, rx: Math.sin(fl * Math.PI) * -10, o: P(t, a, a + .12), s: lerp(.8, 1, e) + Math.sin(fl * Math.PI) * .05 });
  });
});

// 14 — latest event
qa({ tin: 'whipL', pal: 5, tag: 'Events', icon: 'calendar', q: 'What’s our latest event?', a: ['From AI to', 'Quantum AI'], sub: 'Guest lecture · <b>7 Oct 2026</b>', subIcon: 'presentation', ghost: 'EVENTS', ry: -.36, cls: 'g5', screen: 'From AI to Quantum AI', big: 84 });

// 15 — ~2 seconds
shot(1.7, 'zoom', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'FAST · FAST', 1400, 380);
  f.innerHTML = LBL('l', 'Question to answer', 520, 'zap') + BIG('a', '~2s', 610, { cls: 'g1', fw: 900, max: 560 }) + SUBT('s', 'Spoken answers. <b>Instantly.</b>', 1240);
}, (t, r) => {
  ghostDrift(r.gh, t, 1.7, 0, -400);
  rays(fxb, 540, 900, P(t, .05, .4), GT);
  rise(r.l, t, .05); slam(r.a, t, .08, { from: .3, hit: 1.6 }); rise(r.s, t, .4);
  speedLines(fxb, 540, 900, 1, GT);
});

// 15b — agentic tool use
const TOOLS = ['Student records', 'College knowledge', 'Documents', 'Resumes', 'Updates', 'Audit log'];
const TOOL_HIT = [[0, .95], [3, 1.45]];
shot(3.6, 'zoom', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'AGENT · AGENT', 1580, 300);
  f.innerHTML = LBL('l', 'Agentic AI', 200) + ML('a', 'Picks the right', 250, { fw: 900 }) + ML('b', 'tool. Instantly.', 400, { cls: 'g1', fw: 920 })
    + `<div class="a bubble" data-k="q" style="left:80px;top:560px;font-size:34px">${VB}“Top 5 by CGPA — who knows Python?”</div>`
    + TOOLS.map((n, i) => { const a = -Math.PI / 2 + i * Math.PI / 3; return `<div class="lab" data-k="tn${i}" style="left:${(540 + Math.cos(a) * 360).toFixed(0)}px;top:${(1080 + Math.sin(a) * 300).toFixed(0)}px;font-size:30px;padding:16px 26px">${n}</div>`; }).join('')
    + `<div class="a glass ans" data-c data-k="res" style="top:1480px;font-size:36px">Answer composed from <b>2 tools</b> · 1.9 s</div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -380);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .28); slide(r.q, t, .35, { dx: -300 });
  core(540, 1080, 260, { amp: .3 + .3 * Math.sin(GT * 6) * P(t, .9, 1.9) });
  TOOLS.forEach((_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 3, nx = 540 + Math.cos(a) * 360, ny = 1080 + Math.sin(a) * 300, e = E.outBack(P(t, .3 + i * .06, .7 + i * .06));
    const hitI = TOOL_HIT.find(([k]) => k === i), lit = hitI ? P(t, hitI[1] + .3, hitI[1] + .4) : 0;
    const el = r['tn' + i]; fx(el, { s: lerp(.3, 1, e) * (1 + .08 * lit), o: clamp(e * 3) });
    el.classList.toggle('st', lit > .5);
    fxb.save(); fxb.setLineDash([6, 10]); fxb.lineDashOffset = -GT * 30; fxb.strokeStyle = `rgba(124,58,237,${(.25 * e).toFixed(3)})`; fxb.lineWidth = 3;
    fxb.beginPath(); fxb.moveTo(540, 1080); fxb.lineTo(nx, ny); fxb.stroke(); fxb.restore();
    if (hitI) {
      const p = P(t, hitI[1], hitI[1] + .35), back = P(t, hitI[1] + .45, hitI[1] + .8);
      if (p > 0) { const g = fxb.createLinearGradient(540, 1080, nx, ny); g.addColorStop(0, '#06b6d4'); g.addColorStop(1, '#ec4899');
        fxb.strokeStyle = g; fxb.lineWidth = 8; fxb.lineCap = 'round'; fxb.beginPath(); fxb.moveTo(540, 1080); fxb.lineTo(lerp(540, nx, p), lerp(1080, ny, p)); fxb.stroke(); }
      const k = back > 0 && back < 1 ? back : (p > 0 && p < 1 ? p : -1);
      if (k >= 0) { const bx = back > 0 ? lerp(nx, 540, back) : lerp(540, nx, p), by = back > 0 ? lerp(ny, 1080, back) : lerp(1080, ny, p); glow(fxf, bx, by, 40, '236,72,153', .9); }
      hit(t, hitI[1] + .35, .5);
    }
  });
  slide(r.res, t, 2.3, { dy: 50 });
});

// 16 — poster: insights
shot(1.6, 'flash', 2, (f, b) => {
  b.innerHTML = GHOST('gh', 'INSIGHTS', 1300, 380);
  f.innerHTML = ML('a', 'Every student.', 560, { fw: 940 }) + ML('b', 'One question.', 760, { cls: 'g4', fw: 940 });
}, (t, r) => {
  ghostDrift(r.gh, t, 1.6, 0, -300);
  rays(fxb, 540, 760, P(t, .2, .6), GT, '16,185,129');
  mask(r.a, t, .05); mask(r.b, t, .3); hit(t, .38, 1);
  core(540, 1250, 300, { amp: .3 });
});

// 17 — dots → 22
const DOT = Array.from({ length: 70 }, (_, i) => ({ x: 162 + (i % 10) * 84, y: 640 + Math.floor(i / 10) * 84 }));
const LIT = (() => { const r = rng(808); return DOT.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, 22).map((x) => x[1]); })();
const LITSET = new Set(LIT);
shot(3.4, 'whipU', 2, (f, b) => {
  b.innerHTML = GHOST('gh', 'CGPA · CGPA', 1520, 300);
  f.innerHTML = LBL('l', 'Instant insights', 200, 'chart-column', 84) + BUB('q', 250, 80) + BIG('a', 'students above 8.0 CGPA', 1330, { fw: 900, max: 80 });
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 60, -300);
  rise(r.l, t, 0); slide(r.q, t, 0, { dx: -260 }); typed(r.qt, 'How many have a CGPA above 8?', P(t, .05, .5));
  const gridA = 1 - P(t, 1.7, 2.1);
  DOT.forEach((d, i) => {
    const ap = E.outBack(P(t, .3 + (i % 10 + Math.floor(i / 10)) * .025, .7 + (i % 10 + Math.floor(i / 10)) * .025));
    const li = LIT.indexOf(i), lit = li >= 0 ? P(t, .9 + li * .03, 1.0 + li * .03) : 0;
    if (ap <= 0 || gridA <= 0) return;
    if (lit > 0) glow(fxf, d.x, d.y, 58, '16,185,129', .45 * lit * gridA);
    fxf.fillStyle = lit > 0 ? `rgba(16,185,129,${gridA})` : `rgba(90,100,160,${.25 * gridA})`;
    fxf.beginPath(); fxf.arc(d.x, d.y, 20 * Math.max(0, ap) * (1 + lit * .2), 0, 7); fxf.fill();
  });
  particleText(fxf, '22', 600, 540, 920, P(t, 1.7, 2.6), GT, { gap: 11, from: LIT.map((i) => [DOT[i].x, DOT[i].y]), cols: ['#10b981', '#06b6d4', '#3b82f6'] });
  rise(r.a, t, 2.4); hit(t, 2.3, 1);
});

// 18 — top 5 bars
const TOP = [['A. Meghana', 9.42], ['R. Kiran', 9.31], ['S. Varun', 9.18], ['P. Lakshmi', 9.05], ['T. Rahul', 8.97]];
shot(3.0, 'whipL', 2, (f, b) => {
  b.innerHTML = GHOST('gh', 'TOP 5 · TOP 5', 1560, 280);
  f.innerHTML = LBL('l', 'Rankings', 200, 'trending-up', 84) + BUB('q', 250, 80)
    + TOP.map(([n, v], i) => `<div class="a row" data-k="r${i}" style="left:80px;top:${470 + i * 190}px"><div class="rk">0${i + 1}</div><div class="rb"><div class="rf" data-k="f${i}"><i data-k="s${i}"></i></div><div class="rn">${n}</div><div class="rv" data-k="v${i}">0.00</div></div></div>`).join('');
}, (t, r) => {
  ghostDrift(r.gh, t, 3, 0, -400);
  rise(r.l, t, 0); slide(r.q, t, 0, { dx: -260 }); typed(r.qt, 'Top 5 students by CGPA?', P(t, .05, .4));
  TOP.forEach(([, v], i) => {
    const a = .45 + i * .1; slide(r['r' + i], t, a, { dx: 600, d: .4 });
    const e = E.outExpo(P(t, a + .1, a + .9)), wmax = 560 * (.66 + (v - 8.9) * .6);
    r['f' + i].style.width = (wmax * e).toFixed(1) + 'px';
    setText(r['v' + i], (v * E.out3(P(t, a + .1, a + .9))).toFixed(2));
    r['s' + i].style.left = (((GT * .9 + i * .2) % 1.4) * 900 - 200).toFixed(0) + 'px';
  });
});

// 18b — academic status profile
shot(3.6, 'whipL', 2, (f, b) => {
  b.innerHTML = GHOST('gh', 'STATUS · STATUS', 1560, 300);
  const ring = (k, c1, c2, label) => `<div style="position:relative;width:380px;height:380px"><svg width="380" height="380" viewBox="0 0 380 380">
      <defs><linearGradient id="pg${k}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <circle cx="190" cy="190" r="160" fill="none" stroke="rgba(10,15,44,.06)" stroke-width="34"/>
      <circle data-k="pa${k}" cx="190" cy="190" r="160" fill="none" stroke="url(#pg${k})" stroke-width="34" stroke-linecap="round" transform="rotate(-90 190 190)" stroke-dasharray="1005.3" stroke-dashoffset="1005.3"/></svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><div data-k="pv${k}" style="font-size:96px;font-weight:900;letter-spacing:-.05em;line-height:1">0</div>
      <div style="font-size:22px;font-weight:800;letter-spacing:.2em;color:var(--sub);margin-top:8px">${label}</div></div></div>`;
  f.innerHTML = LBL('l', 'Academic status', 200, null, 84) + BUB('q', 250, 80)
    + `<div class="a glass" data-k="pc" style="left:60px;top:460px;width:960px;padding:44px 40px 40px;border-radius:44px">
        <div style="display:flex;align-items:center;gap:28px"><div style="width:120px;height:120px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:46px;font-weight:900;background:linear-gradient(135deg,#06b6d4,#7c3aed 60%,#ec4899)">AR</div>
          <div><div style="font-size:58px;font-weight:900;letter-spacing:-.03em">Arjun Rao</div><div style="font-size:28px;font-weight:650;color:var(--sub);margin-top:4px">III B.Tech · CSE (AI &amp; ML)</div></div></div>
        <div style="display:flex;justify-content:space-between;margin-top:40px">${ring(0, '#06b6d4', '#7c3aed', 'CGPA')}${ring(1, '#10b981', '#06b6d4', 'ATTENDANCE')}</div>
        <div style="display:flex;gap:18px;margin-top:34px">${[['Backlogs', '0'], ['Semester', '5'], ['Credits', '112']].map(([k, v], i) => `<div data-k="pp${i}" style="flex:1;padding:24px 26px;border-radius:26px;background:rgba(124,58,237,.07)"><div style="font-size:20px;font-weight:800;letter-spacing:.2em;color:var(--sub)">${k.toUpperCase()}</div><div style="font-size:60px;font-weight:900;letter-spacing:-.04em">${v}</div></div>`).join('')}</div>
        <div data-k="ok" style="margin-top:28px;padding:22px 28px;border-radius:24px;background:#ecfdf5;color:#047857;font-size:30px;font-weight:800"><span class="ck" style="width:44px;height:44px;margin-right:14px;vertical-align:-12px"></span>All clear — no alerts this week</div></div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -360);
  rise(r.l, t, 0); slide(r.q, t, 0, { dx: -260 }); typed(r.qt, 'How am I doing this semester?', P(t, .05, .55));
  const ec = E.outExpo(P(t, .55, 1.15)); fx(r.pc, { y: (1 - ec) * 260, o: clamp(ec * 2), s: lerp(.9, 1, ec), rx: (1 - ec) * 20 });
  [[0, 8.62, 10, (v) => v.toFixed(2)], [1, 85, 100, (v) => Math.round(v) + '%']].forEach(([k, v, max, fmt]) => {
    const p = E.inOut3(P(t, .95 + k * .15, 1.85 + k * .15));
    r['pa' + k].setAttribute('stroke-dashoffset', (1005.3 * (1 - p * v / max)).toFixed(1)); r['pv' + k].textContent = fmt(v * p);
  });
  [0, 1, 2].forEach((i) => pop(r['pp' + i], t, 1.7 + i * .1, { from: .6 }));
  slide(r.ok, t, 2.2, { dx: -200 }); hit(t, 2.3, .6);
});

// 19 — poster: Indian accents
shot(1.8, 'zoom', 3, (f, b) => {
  b.innerHTML = GHOST('gh', 'ACCENTS', 1450, 380);
  f.innerHTML = LBL('l', 'Understands real speech', 360, 'audio-lines') + ML('a', 'Built for', 420, { fw: 640 }) + ML('b', 'Indian accents.', 600, { cls: 'g3', fw: 960 });
}, (t, r) => {
  ghostDrift(r.gh, t, 1.8, 0, -300);
  rise(r.l, t, 0); mask(r.a, t, .08); mask(r.b, t, .28); hit(t, .36, 1.1);
  lineWave(fxf, 40, 1130, 1000, 210, GT, 1);
});

// 20 — misheard → decoded
const FIX = [['who has CD player above 8', 'who has <em class="g4">CGPA</em> above 8', 'CGPA above 8'],
  ['tell me about vansi', 'tell me about <em class="g4">Vamsi</em>', 'Vamsi'], ['who has more back packs', 'who has more <em class="g4">backlogs</em>', 'backlogs']];
shot(3.6, 'whipR', 3, (f, b) => {
  b.innerHTML = GHOST('gh', 'HEARD · FIXED', 1560, 260);
  f.innerHTML = LBL('l', 'Hears what you mean', 200, 'scan-search') + ML('a', 'Mishearings?', 250, { fw: 820 }) + ML('b', 'Handled.', 390, { cls: 'g4', fw: 560 })
    + FIX.map(([h, , fix], i) => `<div class="a" style="left:80px;top:${640 + i * 300}px"><div class="heard" data-k="h${i}"><span>“${h}”</span><i class="st" data-k="x${i}"></i></div></div>
      <div class="a fixed" data-k="g${i}" style="left:80px;top:${720 + i * 300}px"><span class="ck"></span><span data-k="gt${i}"></span></div>`).join('');
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -400);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .2);
  FIX.forEach(([, , fix], i) => {
    const a = .5 + i * .75;
    slide(r['h' + i], t, a, { dx: -200 });
    r['x' + i].style.width = (E.out3(P(t, a + .25, a + .45)) * r['h' + i].offsetWidth).toFixed(0) + 'px';
    slide(r['g' + i], t, a + .35, { dy: 40 });
    scramble(r['gt' + i], '', fix, P(t, a + .35, a + .8));
    hit(t, a + .8, .6);
  });
});

// 21 — poster: actions
shot(1.7, 'liquid', 4, (f, b) => {
  b.innerHTML = GHOST('gh', 'WRITE · WRITE', 1400, 360);
  f.innerHTML = ML('a', 'Not just answers.', 520, { fw: 940 }) + BIG('b', 'Actions.', 720, { cls: 'g4', fw: 960, max: 330 });
}, (t, r) => {
  ghostDrift(r.gh, t, 1.7, 0, -300);
  rays(fxb, 540, 860, P(t, .4, .7), GT, '16,185,129');
  mask(r.a, t, .04); slam(r.b, t, .4, { from: 2.8, hit: 1.6 });
  core(540, 1330, 420 * E.outBack(P(t, .45, .9)), { amp: .3 }); ringsAt(540, 1330, 640 * E.out3(P(t, .5, 1)), { spin: 3 });
  speedLines(fxb, 540, 880, P(t, .4, .55) * (1 - P(t, .7, 1.4)), GT, '16,185,129');
});

// 22 — update with confirmation
shot(3.4, 'whipU', 4, (f, b) => {
  b.innerHTML = GHOST('gh', 'UPDATE', 1500, 380);
  f.innerHTML = LBL('l', 'Read &amp; write', 200, 'pencil', 84) + BUB('q', 250, 80)
    + `<div class="a glass" data-k="card" style="left:80px;top:470px;width:920px;padding:44px 48px;border-width:3px">
        <div data-k="st" style="display:inline-flex;align-items:center;gap:12px;padding:12px 22px;border-radius:999px;font-size:24px;font-weight:850;letter-spacing:.18em"></div>
        <div style="font-size:72px;font-weight:900;letter-spacing:-.04em;margin-top:22px">Arjun Rao</div>
        <div style="display:flex;align-items:center;gap:30px;margin-top:18px"><span style="font-size:40px;font-weight:650;color:var(--sub)">Attendance</span>
          <span style="font-size:110px;font-weight:900;letter-spacing:-.05em;color:#94a3b8">78%</span><span style="font-size:70px;color:var(--c2)">→</span>
          <span class="g4" style="font-size:110px;font-weight:900;letter-spacing:-.05em">85%</span></div>
        <div data-k="hint" style="font-size:34px;font-weight:700;margin-top:16px"></div></div>`
    + `<div class="a bubble" data-k="yes" style="left:640px;top:1110px;font-size:64px;padding:22px 52px 22px 22px"><span class="mic" style="width:96px;height:96px"><i></i><i></i><i></i><i></i></span>“Yes.”</div>`
    + `<div class="a" data-k="ok" style="left:390px;top:1320px;width:300px;height:300px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#10b981,#06b6d4);box-shadow:0 30px 70px rgba(16,185,129,.4)"><i class="ckb"></i></div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 60, -300);
  rise(r.l, t, 0); slide(r.q, t, 0, { dx: -260 }); typed(r.qt, 'Update Arjun’s attendance to 85', P(t, .05, .6));
  const ec = E.outExpo(P(t, .65, 1.2));
  fx(r.card, { rx: (1 - ec) * -80, o: P(t, .65, .8), y: (1 - ec) * 120, s: lerp(.85, 1, ec) });
  const done = t >= 1.95;
  setHTML(r.st, done ? 'UPDATED' : 'CONFIRM');
  r.st.style.background = done ? 'rgba(16,185,129,.14)' : 'rgba(245,158,11,.16)'; r.st.style.color = done ? '#047857' : '#b45309';
  setText(r.hint, done ? 'Read back · Confirmed · Saved' : 'Say “yes” to confirm'); r.hint.style.color = done ? '#047857' : '#b45309';
  r.card.style.borderColor = done ? 'rgba(16,185,129,.7)' : 'rgba(245,158,11,.5)';
  slam(r.yes, t, 1.4, { from: 2 });
  pop(r.ok, t, 1.95, { from: .2 }); hit(t, 2.0, 1.4);
  sparks(fxf, 540, 1470, t, 2.0, { n: 100, cols: ['#10b981', '#06b6d4', '#a7f3d0', '#3b82f6'] });
});

// 23 — attendance ring
shot(2.4, 'zoom', 4, (f) => {
  f.innerHTML = LBL('l', 'Live database update', 230)
    + `<svg class="a" data-k="ring" style="left:140px;top:380px" width="800" height="800" viewBox="0 0 800 800">
        <defs><linearGradient id="rgG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#10b981"/><stop offset=".6" stop-color="#06b6d4"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs>
        <circle cx="400" cy="400" r="330" fill="rgba(255,255,255,.7)" stroke="rgba(10,15,44,.06)" stroke-width="56"/>
        <circle data-k="arc" cx="400" cy="400" r="330" fill="none" stroke="url(#rgG)" stroke-width="56" stroke-linecap="round" transform="rotate(-90 400 400)" stroke-dasharray="2073.5" stroke-dashoffset="2073.5"/>
        <text data-k="pct" x="400" y="440" text-anchor="middle" fill="#0a0f2c" font-size="200" font-weight="900" letter-spacing="-10">78%</text>
        <text x="400" y="520" text-anchor="middle" fill="#46507c" font-size="30" font-weight="800" letter-spacing="8">ATTENDANCE</text></svg>`
    + BIG('a', 'Arjun Rao · Saved', 1260, { fw: 800, max: 90 }) + SUBT('s', 'Confirmed by voice · <b>Audited</b>', 1380, 'shield-check');
}, (t, r) => {
  rise(r.l, t, 0); fx(r.ring, { s: lerp(.7, 1, E.outExpo(P(t, 0, .5))), o: P(t, 0, .15), r: (1 - E.outExpo(P(t, 0, .6))) * -40 });
  const pc = lerp(78, 85, E.inOut3(P(t, .35, 1.2)));
  r.arc.setAttribute('stroke-dashoffset', (2073.5 * (1 - pc / 100)).toFixed(1)); r.pct.textContent = Math.round(pc) + '%';
  const ang = -Math.PI / 2 + pc / 100 * 6.283;
  sparks(fxf, 540 + Math.cos(ang) * 330, 780 + Math.sin(ang) * 330, t, 1.2, { n: 70, cols: ['#10b981', '#06b6d4', '#3b82f6', '#a7f3d0'] });
  hit(t, 1.2, 1.2); rise(r.a, t, 1.25); rise(r.s, t, 1.4);
});

// 24 — audit ticker
const LOG = [['14:32:07', 'UPDATE', 'Arjun Rao · attendance 78 → 85', 'confirmed'], ['14:31:52', 'READ', 'Top 5 students by CGPA', 'faculty'], ['14:31:40', 'READ', 'NAAC grade · college profile', 'public'],
  ['14:31:21', 'UPDATE', 'R. Kiran · project marks 18 → 20', 'confirmed'], ['14:31:02', 'READ', 'Who knows Python? · resumes', 'faculty'], ['14:30:47', 'READ', 'HOD achievements', 'public'],
  ['14:30:31', 'DENIED', 'Student asked for another’s marks', 'blocked'], ['14:30:12', 'UPDATE', 'S. Varun · backlogs 1 → 0', 'confirmed'], ['14:29:58', 'READ', 'Latest department event', 'public'],
  ['14:29:40', 'READ', 'Attendance below 75%', 'faculty'], ['14:29:13', 'UPDATE', 'P. Lakshmi · attendance 81 → 84', 'confirmed']];
shot(2.0, 'whipL', 5, (f) => {
  f.innerHTML = LBL('l', 'Audit trail', 200, 'history') + ML('a', 'Every change.', 250, { fw: 820 }) + ML('b', 'Logged.', 390, { cls: 'g5', fw: 520 })
    + `<div class="a term" data-k="term" style="left:70px;top:610px;height:900px"><div data-k="tl">${[...LOG, ...LOG].map(([tm, op, d, s]) => `<div class="tr"><b>${tm}</b><u style="color:${op === 'UPDATE' ? '#86efac' : op === 'DENIED' ? '#fda4af' : '#c4b5fd'}">${op.padEnd(6, ' ')}</u><span style="flex:1;overflow:hidden;text-overflow:ellipsis">${d}</span><s style="color:${s === 'blocked' ? '#fda4af' : '#86efac'}">✓ ${s}</s></div>`).join('')}</div></div>`;
}, (t, r) => {
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .22); hit(t, .3, .8);
  slide(r.term, t, .1, { dy: 200, rx: 30 });
  r.tl.style.transform = `translateY(${(-((t * 260) % (LOG.length * 73))).toFixed(1)}px)`;
});

// 24b — smart login alerts
const ALERTS = [['BACKLOG ALERT', 'You have 3 backlogs', 'Remediation policy attached', '245,158,11'], ['CGPA ALERT', 'CGPA below 6.0', 'Meet your academic advisor', '244,63,94'],
  ['FACULTY DIGEST', '4 students at risk this week', 'Summary ready on sign-in', '124,58,237']];
shot(3.4, 'whipU', 3, (f, b) => {
  b.innerHTML = GHOST('gh', 'ALERTS · ALERTS', 1500, 340);
  f.innerHTML = LBL('l', 'Smart alerts', 200, null, 84) + ML('a', 'It speaks up', 250, { fw: 860, x: 70 }) + ML('b', 'first.', 400, { cls: 'g3', fw: 420, x: 70 })
    + ALERTS.map(([k, t1, t2, c], i) => `<div class="a glass" data-k="n${i}" style="left:80px;top:${660 + i * 250}px;width:920px;height:215px;padding:36px 40px 34px 66px;border-radius:40px;overflow:hidden">
        <i style="position:absolute;left:0;top:0;bottom:0;width:18px;background:rgb(${c})"></i>
        <div style="font-size:22px;font-weight:850;letter-spacing:.22em;color:rgb(${c})">${k}</div>
        <div style="font-size:54px;font-weight:850;letter-spacing:-.03em;margin-top:10px;white-space:nowrap">${t1}</div>
        <div style="font-size:30px;font-weight:600;color:var(--sub);margin-top:6px">${t2}</div></div>`).join('')
    + SUBT('s', 'The moment you <b>sign in</b>', 1440);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 60, -360);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .3); hit(t, .45, .8);
  ALERTS.forEach(([, , , c], i) => {
    const a = .6 + i * .36, p = P(t, a, a + .55), e = E.outBack(p);
    fx(r['n' + i], { x: (1 - e) * 760, r: (1 - E.out3(p)) * 5, o: clamp(p * 4), s: lerp(.9, 1, E.out3(p)) });
    hit(t, a + .25, .4);
    for (let k = 0; k < 2; k++) { const pr = P(t, a + .25 + k * .3, a + 1.25 + k * .3); if (pr > 0 && pr < 1) { fxf.strokeStyle = `rgba(${c},${((1 - pr) * .55).toFixed(3)})`; fxf.lineWidth = 5; fxf.beginPath(); fxf.arc(98, 767 + i * 250, 24 + pr * 190, 0, 7); fxf.stroke(); } }
  });
  rise(r.s, t, 1.9);
});

// 25 — memory
shot(3.6, 'whipR', 1, (f) => {
  f.innerHTML = LBL('l', 'Remembers context', 200, 'message-square') + ML('a', 'Follow-ups', 250, { fw: 760 }) + ML('b', 'just work.', 390, { cls: 'g2', fw: 640 })
    + BUB('q0', 600, 80, 'Who is the HOD?')
    + `<div class="a glass ans" data-k="a0" style="left:80px;top:730px"><span data-k="nm" style="color:#7c3aed">Dr. G. Kishor Kumar</span> — Professor &amp; HOD</div>`
    + BUB('q1', 920, 80, 'What are <span class="hl" data-k="his">his</span> achievements?')
    + `<div class="a glass ans" data-k="a1" style="left:80px;top:1050px">Research Excellence Award · Bharat Vikas Award</div>`
    + BUB('q2', 1240, 80, 'And what does <span class="hl" data-k="he">he</span> teach?')
    + `<div class="a glass ans" data-k="a2" style="left:80px;top:1370px">Machine Learning · Data Mining · Info Security</div>`
    + [1, 2].map((i) => `<div class="a" data-k="lk${i}" style="display:inline-flex;align-items:center;gap:10px;padding:12px 22px;border-radius:999px;font-size:26px;font-weight:800;white-space:nowrap;color:#fff;background:linear-gradient(135deg,#7c3aed,#ec4899);box-shadow:0 14px 34px rgba(124,58,237,.4)">${ic('link', 26, 2.6)}${i === 1 ? 'his' : 'he'} = Dr. G. Kishor Kumar</div>`).join('');
}, (t, r) => {
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .2);
  const at = (el) => { let x = 0, y = 0, e = el; while (e && !e.classList.contains('shot')) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
  [['q0', .4], ['a0', .7], ['q1', 1.1], ['a1', 1.75], ['q2', 2.1], ['a2', 2.75]].forEach(([k, a]) => slide(r[k], t, a, { dx: k[0] === 'q' ? -200 : 0, dy: k[0] === 'a' ? 50 : 0 }));
  // link chip flies from the name to just below the pronoun's question
  [[1, r.q1, 1.35], [2, r.q2, 2.35]].forEach(([i, q, a]) => {
    const el = r['lk' + i];
    if (!el._p) { const [nx, ny] = at(r.nm), [qx, qy] = at(q); el._p = [nx, ny, qx + q.offsetWidth - el.offsetWidth + 40, qy - el.offsetHeight + 6]; }
    const [nx, ny, tx, ty] = el._p, e = E.outExpo(P(t, a, a + .45));
    el.style.left = tx + 'px'; el.style.top = ty + 'px';
    fx(el, { x: (1 - e) * (nx - tx), y: (1 - e) * (ny - ty), s: lerp(.5, 1, e), o: P(t, a, a + .1), r: (1 - e) * -8 });
    hit(t, a + .3, .5);
  });
  const g1 = Math.max(P(t, 1.3, 1.4) * (1 - P(t, 1.7, 2.0)), P(t, 2.3, 2.4) * (1 - P(t, 2.7, 3.0)));
  r.nm.style.textShadow = `0 0 ${(26 * g1).toFixed(1)}px rgba(124,58,237,${(.7 * g1).toFixed(2)})`;
});

// 25b — session history + feedback
const SESS = [['Top 5 students by CGPA', 'Today · 10:24'], ['Python skills search', 'Today · 09:51'], ['R23 syllabus summary', 'Yesterday'], ['Attendance below 75%', 'Monday']];
shot(3.4, 'whipL', 1, (f, b) => {
  b.innerHTML = GHOST('gh', 'HISTORY', 1540, 360);
  f.innerHTML = LBL('l', 'Session history', 200) + ML('a', 'Pick up where', 250, { fw: 880 }) + ML('b', 'you left off.', 400, { cls: 'g2', fw: 800 })
    + SESS.map(([n, w], i) => `<div class="a glass" data-k="se${i}" style="left:80px;top:${600 + i * 168}px;width:920px;height:146px;padding:0 40px;border-radius:34px;display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:24px"><i style="width:16px;height:16px;border-radius:50%;background:${i ? 'rgba(124,58,237,.35)' : 'linear-gradient(135deg,#06b6d4,#7c3aed)'}"></i><span style="font-size:40px;font-weight:800;letter-spacing:-.02em">${n}</span></div>
        <span style="font-size:26px;font-weight:650;color:var(--sub)">${w}</span></div>`).join('')
    + `<div class="a glass" data-k="fb" style="left:80px;top:1300px;width:920px;padding:30px 36px;border-radius:36px;display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:36px;font-weight:800">Was this helpful?</span>
        <span style="display:flex;gap:16px"><span data-k="yb" style="padding:18px 40px;border-radius:999px;font-size:32px;font-weight:850;border:3px solid rgba(124,58,237,.3)">Yes</span><span style="padding:18px 40px;border-radius:999px;font-size:32px;font-weight:850;border:3px solid rgba(10,15,44,.12);color:var(--sub)">No</span></span></div>`
    + SUBT('s', 'Every rating <b>improves the answers</b>', 1500);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 60, -300);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .28);
  SESS.forEach((_, i) => slide(r['se' + i], t, .5 + i * .1, { dx: 700, ry: -20 }));
  const hl = P(t, 1.2, 1.4); r.se0.style.borderColor = `rgba(124,58,237,${(.14 + .6 * hl).toFixed(2)})`; r.se0.style.boxShadow = `0 34px 80px rgba(30,30,110,.15),0 0 0 ${(6 * hl).toFixed(1)}px rgba(124,58,237,.15)`;
  slide(r.fb, t, 1.5, { dy: 120 });
  const pr = P(t, 2.15, 2.3), on = t > 2.25;
  fx(r.yb, { s: 1 - .12 * Math.sin(pr * Math.PI) });
  r.yb.style.background = on ? 'linear-gradient(135deg,#06b6d4,#7c3aed)' : 'transparent'; r.yb.style.color = on ? '#fff' : 'var(--ink)'; r.yb.style.borderColor = on ? 'transparent' : 'rgba(124,58,237,.3)';
  sparks(fxf, 780, 1360, t, 2.25, { n: 60, v: .6, seed: 12 }); hit(t, 2.25, .6);
  rise(r.s, t, 2.4);
});

// 25c — resume intelligence
const SKILLS = [['Python', 0], ['Machine Learning', 1], ['React', 2], ['SQL', 3], ['AWS', 4], ['Robotics', 5]];
shot(3.6, 'whipU', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'RESUME · RESUME', 1580, 300);
  f.innerHTML = LBL('l', 'Resume intelligence', 200) + ML('a', 'Upload a resume.', 250, { fw: 940 }) + ML('b', 'Skills, found.', 400, { cls: 'g4', fw: 800 })
    + `<div class="a glass" data-k="pg" style="left:70px;top:600px;width:520px;height:720px;padding:46px 40px;border-radius:30px;overflow:hidden">
        <div style="font-size:40px;font-weight:900;letter-spacing:-.02em">A. Meghana</div><div style="font-size:22px;font-weight:700;color:var(--sub);margin-top:6px;letter-spacing:.14em">RESUME · PDF</div>
        ${[86, 64, 92, 70, 0, 80, 58, 90, 66, 0, 76, 88, 52].map((w, i) => w ? `<div data-k="rl${i}" style="height:16px;width:${w}%;border-radius:8px;background:rgba(10,15,44,.09);margin-top:${i ? 18 : 34}px"></div>` : '<div style="height:20px"></div>').join('')}
        <i data-k="scan" style="position:absolute;left:0;right:0;height:10px;background:linear-gradient(90deg,transparent,#06b6d4,#7c3aed,transparent);box-shadow:0 0 30px #7c3aed"></i></div>`
    + SKILLS.map(([n], i) => `<div class="a chip" data-k="sk${i}" style="left:640px;top:${640 + i * 112}px;font-size:32px"><i class="dot"></i>${n}</div>`).join('')
    + SUBT('s', 'Searchable by faculty · <b>contacts stay private</b>', 1430);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -380);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .3);
  const ep = E.outExpo(P(t, .3, .9)); fx(r.pg, { y: (1 - ep) * 300, r: (1 - ep) * -8 - 2, o: clamp(ep * 2), ry: (1 - ep) * 30 });
  const sp = P(t, .9, 2.2); r.scan.style.top = (lerp(20, 690, sp)).toFixed(0) + 'px'; r.scan.style.opacity = sp > 0 && sp < 1 ? 1 : 0;
  SKILLS.forEach((_, i) => {
    const a = .95 + i * .2; const p = P(t, a, a + .5), e = E.outBack(p);
    fx(r['sk' + i], { x: (1 - E.out3(p)) * -380, s: lerp(.4, 1, e), o: clamp(p * 4) });
    if (p > 0 && p < .6) glow(fxf, lerp(380, 700, E.out3(p)), 680 + i * 112, 60, '124,58,237', .6);
  });
  rise(r.s, t, 2.4);
});

// 26 — talent graph
const GLAB = [['Python', 'py'], ['A. Meghana', 'st'], ['R. Kiran', 'st'], ['S. Varun', 'st'], ['Machine Learning', 'sk'], ['React', 'sk'], ['AWS', 'sk'], ['Robotics', 'sk'], ['SQL', 'sk']];
shot(3.6, 'zoom', 5, (f) => {
  f.innerHTML = LBL('l', 'Talent discovery', 200, 'search') + ML('a', 'Who knows', 250, { fw: 680 }) + ML('b', 'Python?', 400, { cls: 'g1', fw: 620 })
    + GLAB.map(([n, c], i) => (c === 'py' ? '' : `<div class="lab ${c}" data-k="lb${i}">${n}</div>`)).join('')
    + `<div class="a glass ans" data-c data-k="res" style="top:1500px;font-size:38px"><b>3 students</b> · found across every resume</div>`;
}, (t, r) => {
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .2);
  graph.visible = true; graph.position.set(wx(540), wy(1010), 0); graph.scale.setScalar(330 / UNIT);
  const intro = E.outExpo(P(t, 0, .9));
  graph.rotation.set(.2 + Math.sin(GT * .4) * .1, -1.6 * (1 - intro) + t * .32, 0);
  const link = P(t, .9, 1.7);
  for (let i = 0; i < GN; i++) {
    const isPy = i === 0, isSt = i >= 1 && i <= 3, isSk = i >= 4 && i <= 8;
    const lit = isSt ? E.outBack(P(t, 1.2 + i * .15, 1.6 + i * .15)) : 0;
    const sc = (isPy ? .25 : isSt ? .085 + .06 * lit : isSk ? .07 : .04) * E.outBack(P(t, i * .006, .4 + i * .006));
    _s.setScalar(Math.max(sc, 1e-4)); _m.compose(GP[i], _q.identity(), _s); gNodes.setMatrixAt(i, _m);
    gNodes.setColorAt(i, gCol.set(isPy ? 0x7c3aed : isSt ? (lit > .5 ? 0x06b6d4 : 0xa5b4fc) : isSk ? 0xc4b5fd : 0xd9dcf0));
  }
  gNodes.instanceMatrix.needsUpdate = true; gNodes.instanceColor.needsUpdate = true;
  tubes.forEach((m, k) => {
    const to = GP[k + 1], pe = E.out3(clamp(link * 1.8 - k * .35));
    m.visible = pe > 0; if (!pe) return;
    const len = to.length() * pe; _v.copy(to).normalize();
    m.quaternion.setFromUnitVectors(UP, _v); m.position.copy(_v).multiplyScalar(len / 2); m.scale.set(.022, len, .022);
  });
  graph.updateMatrixWorld(true);
  GLAB.forEach(([, c], i) => {
    if (c === 'py') return; const el = r['lb' + i], [x, y] = proj(graph, GP[i]);
    const off = c === 'st' ? 72 : 46; el.style.left = clamp(x, 70 + el.offsetWidth / 2, 1010 - el.offsetWidth / 2) + 'px'; el.style.top = clamp(y + (y < 1010 ? -off : off), 600, 1440) + 'px';
    el.style.opacity = c === 'st' ? P(t, 1.3 + i * .15, 1.5 + i * .15) : P(t, .5, .8) * .9;
  });
  const [px, py] = proj(graph, GP[0]); glow(fxb, px, py, 300, '124,58,237', .3 * P(t, .3, 1));
  slide(r.res, t, 1.9, { dy: 60 });
});
// Python label sits on the 3D node; drawn on fx canvas so it stays centred on the sphere
const PYLABEL = SHOTS.length - 1;

// 26b — role-based sign-in
const ROLES = [['S', 'Student', 'g1', ['My marks', 'My attendance', 'My alerts']], ['F', 'Faculty', 'g2', ['Whole class', 'Insights', 'Updates']], ['A', 'Admin', 'g4', ['Records', 'Documents', 'Audit trail']]];
shot(3.4, 'whipR', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'ROLES · ROLES', 1560, 300);
  f.innerHTML = LBL('l', 'Secure sign-in', 200) + ML('a', 'One assistant.', 250, { fw: 900 }) + ML('b', 'Three views.', 400, { cls: 'g1', fw: 820 })
    + ROLES.map(([ini, n, c, items], i) => `<div class="a glass" data-k="rc${i}" style="left:${46 + i * 334}px;top:640px;width:318px;height:740px;padding:38px 28px;border-radius:40px;overflow:hidden">
        <div style="width:108px;height:108px;border-radius:34px;display:grid;place-items:center;color:#fff;font-size:58px;font-weight:900;background:linear-gradient(135deg,${['#06b6d4,#7c3aed', '#7c3aed,#ec4899', '#10b981,#3b82f6'][i]})">${ini}</div>
        <div class="${c}" style="display:inline-block;font-size:52px;font-weight:900;letter-spacing:-.03em;margin-top:28px">${n}</div>
        ${items.map((it, j) => `<div data-k="ri${i}${j}" style="margin-top:${j ? 16 : 30}px;padding:18px 22px;border-radius:20px;background:rgba(124,58,237,.07);font-size:28px;font-weight:700;white-space:nowrap">${it}</div>`).join('')}
        <div style="position:absolute;left:28px;right:28px;bottom:40px;height:12px;border-radius:6px;background:rgba(10,15,44,.08);overflow:hidden"><i data-k="vb${i}" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#06b6d4,#7c3aed)"></i></div>
        <div data-k="ok${i}" style="position:absolute;left:28px;bottom:66px;font-size:20px;font-weight:850;letter-spacing:.2em;color:#059669">VERIFIED</div></div>`).join('')
    + SUBT('s', 'Everyone sees <b>only what they should</b>', 1450);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 0, -400);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .28);
  ROLES.forEach(([, , , items], i) => {
    const a = .55 + i * .2, p = P(t, a, a + .6), e = E.outBack(p);
    fx(r['rc' + i], { ry: (1 - e) * -90, o: clamp(p * 4), y: (1 - E.out3(p)) * 80 + Math.sin(GT * 1.5 + i * 2) * 6 });
    items.forEach((_, j) => rise(r['ri' + i + j], t, a + .35 + j * .1, .35, 30));
    r['vb' + i].style.width = (E.inOut3(P(t, 1.6 + i * .15, 2.3 + i * .15)) * 100).toFixed(1) + '%';
    fx(r['ok' + i], { o: P(t, 2.3 + i * .15, 2.45 + i * .15), s: lerp(.6, 1, E.outBack(P(t, 2.3 + i * .15, 2.6 + i * .15))) });
  });
  rise(r.s, t, 2.2);
});

// 26c — admin records
const FORM = [['Name', 'K. Sai Teja'], ['Roll no.', '22AIML014'], ['CGPA', '8.74'], ['Attendance', '91%']];
const TBL = [['K. Sai Teja', '8.74', '91%'], ['A. Meghana', '9.42', '94%'], ['R. Kiran', '9.31', '88%'], ['S. Varun', '9.18', '90%']];
shot(3.6, 'whipU', 4, (f, b) => {
  b.innerHTML = GHOST('gh', 'RECORDS', 1560, 360);
  f.innerHTML = LBL('l', 'Admin console', 200) + ML('a', 'Records,', 250, { fw: 560 }) + ML('b', 'always current.', 400, { cls: 'g4', fw: 940 })
    + `<div class="a glass" data-k="fm" style="left:80px;top:590px;width:920px;padding:34px 36px;border-radius:36px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px 22px">${FORM.map(([k], i) => `<div><div style="font-size:20px;font-weight:800;letter-spacing:.18em;color:var(--sub)">${k.toUpperCase()}</div>
          <div style="margin-top:8px;height:74px;border-radius:20px;border:2.5px solid rgba(124,58,237,.2);padding:0 22px;display:flex;align-items:center;font-size:34px;font-weight:750"><span data-k="fv${i}"></span></div></div>`).join('')}</div>
        <div data-k="btn" style="margin-top:26px;height:84px;border-radius:24px;display:grid;place-items:center;color:#fff;font-size:32px;font-weight:850;background:linear-gradient(135deg,#10b981,#06b6d4)">Add student</div></div>`
    + `<div class="a glass" data-k="tb" style="left:80px;top:1130px;width:920px;padding:20px 36px;border-radius:36px">${TBL.map((row, i) => `<div data-k="tr${i}" style="display:flex;height:84px;align-items:center;font-size:32px;font-weight:${i ? 650 : 850};border-bottom:${i < 3 ? '1.5px solid rgba(10,15,44,.06)' : 'none'};border-radius:18px;padding:0 14px">
        <span style="flex:1">${row[0]}</span><span style="width:150px">${row[1]}</span><span style="width:120px;text-align:right">${row[2]}</span>${i ? '' : '<span data-k="nw" style="margin-left:22px;padding:6px 16px;border-radius:999px;background:#10b981;color:#fff;font-size:20px;font-weight:850;letter-spacing:.12em">NEW</span>'}</div>`).join('')}</div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -300);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .28);
  slide(r.fm, t, .35, { dy: 200, rx: 20 });
  FORM.forEach(([, v], i) => typed(r['fv' + i], v, P(t, .75 + i * .22, 1.0 + i * .22)));
  const pr = P(t, 1.75, 1.9); fx(r.btn, { s: 1 - .06 * Math.sin(pr * Math.PI) });
  slide(r.tb, t, .5, { dy: 200 });
  const ins = E.outBack(P(t, 1.95, 2.45));
  fx(r.tr0, { x: (1 - ins) * -800, o: clamp(ins * 3) }); r.tr0.style.background = `rgba(16,185,129,${(.14 * P(t, 2.1, 2.3) * (1 - P(t, 3.0, 3.5))).toFixed(3)})`;
  [1, 2, 3].forEach((i) => fx(r['tr' + i], { y: (1 - E.outExpo(P(t, 1.95, 2.4))) * -84 }));
  pop(r.nw, t, 2.3); hit(t, 2.1, .7);
  sparks(fxf, 540, 1170, t, 2.1, { n: 70, v: .7, seed: 5, cols: ['#10b981', '#06b6d4', '#a7f3d0'] });
});

// 27–29 — trust posters
function trust(word, cls, num, sub, pal, tin) {
  shot(1.35, tin, pal, (f, b) => {
    b.innerHTML = GHOST('gh', word.toUpperCase(), 1380, 360);
    b.innerHTML += GHOST('gh2', word.toUpperCase(), 180, 360);
    f.innerHTML = LBL('l', 'Trust by design', 420, 'shield-check')
      + `<div class="a" data-c data-k="ic" style="top:470px;font-size:440px;font-weight:900;line-height:1;letter-spacing:-.05em;color:transparent;-webkit-text-stroke:5px rgba(124,58,237,.4)">${num}</div>`
      + BIG('a', word, 980, { cls, fw: 900, max: 280 }) + SUBT('s', sub, 1270);
  }, (t, r) => {
    ghostDrift(r.gh, t, 1.35, 0, -300); ghostDrift(r.gh2, t, 1.35, -500, -150);
    rise(r.l, t, 0); const ep = E.outExpo(P(t, 0, .5)); fx(r.ic, { s: lerp(1.8, 1, ep), o: clamp(ep * 2), blur: (1 - ep) * 20 });
    glow(fxb, 540, 690, 520, '124,58,237', .22 * ep);
    slam(r.a, t, .22, { from: 2.2 }); rise(r.s, t, .45);
  });
}
trust('Private.', 'g1', '01', 'Students see <b>only their own</b> records', 5, 'whipL');
trust('Grounded.', 'g2', '02', 'Every fact from <b>real college data</b>', 1, 'whipL');
trust('Audited.', 'g4', '03', 'Every change <b>read back &amp; logged</b>', 4, 'whipL');

// 29b — observability: every answer traced
const SPANS = [['Understand question', 0, 120], ['Check permissions', 120, 40], ['Search college data', 160, 340], ['Compose answer', 500, 980], ['Speak the reply', 1480, 420]];
const SPC = ['#06b6d4,#3b82f6', '#10b981,#06b6d4', '#7c3aed,#06b6d4', '#7c3aed,#ec4899', '#f59e0b,#ec4899'];
shot(3.6, 'whipL', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'TRACE · TRACE', 1580, 300);
  f.innerHTML = LBL('l', 'Observability', 200) + ML('a', 'Every answer.', 250, { fw: 880 }) + ML('b', 'Traced.', 400, { cls: 'g5', fw: 560 })
    + `<div class="a glass" data-k="tw" style="left:60px;top:620px;width:960px;padding:34px 40px 30px;border-radius:40px">
        <div style="display:flex;justify-content:space-between;font-size:24px;font-weight:800;letter-spacing:.14em;color:var(--sub)"><span>TRACE · “TOP 5 BY CGPA?”</span><span data-k="tot" style="color:var(--ink)">0.00 s</span></div>
        ${SPANS.map(([n, st, d], i) => `<div style="position:relative;height:98px;margin-top:${i ? 4 : 22}px"><div style="position:absolute;left:0;top:6px;font-size:29px;font-weight:700">${n}</div>
          <div style="position:absolute;right:0;top:6px;font-size:26px;font-weight:700;color:var(--sub)">${d} ms</div>
          <div style="position:absolute;left:0;right:0;top:52px;height:30px;border-radius:15px;background:rgba(10,15,44,.05)"><i data-k="sp${i}" style="position:absolute;top:0;bottom:0;left:${(st / 1900 * 100).toFixed(2)}%;width:0;border-radius:15px;background:linear-gradient(90deg,${SPC[i]})"></i></div></div>`).join('')}
        <i data-k="ph" style="position:absolute;top:96px;bottom:30px;width:4px;border-radius:2px;background:linear-gradient(#7c3aed,#ec4899);box-shadow:0 0 16px #7c3aed"></i></div>`
    + [['Median', '1.9 s', 'g1'], ['Helpful', '96%', 'g4'], ['Export', 'CSV', 'g2']].map(([k, v, c], i) => `<div class="a glass" data-k="kt${i}" style="left:${60 + i * 326}px;top:1330px;width:308px;padding:30px 30px;border-radius:32px">
        <div style="font-size:20px;font-weight:800;letter-spacing:.2em;color:var(--sub)">${k.toUpperCase()}</div><div class="${c}" style="display:inline-block;font-size:76px;font-weight:900;letter-spacing:-.04em;margin-top:6px">${v}</div></div>`).join('');
}, (t, r) => {
  ghostDrift(r.gh, t, 3.6, 60, -380);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .3); hit(t, .42, .8);
  slide(r.tw, t, .2, { dy: 220, rx: 25 });
  const T0 = .75, SPAN = 1.25; let last = 0;
  SPANS.forEach(([, st, d], i) => {
    const a = T0 + st / 1900 * SPAN, p = E.out3(P(t, a, a + d / 1900 * SPAN + .12));
    r['sp' + i].style.width = (d / 1900 * 100 * p).toFixed(2) + '%'; if (p > 0) last = Math.max(last, (st + d * p) / 1000);
  });
  setText(r.tot, last.toFixed(2) + ' s');
  const ph = P(t, T0, T0 + SPAN + .2); r.ph.style.left = (40 + 880 * ph).toFixed(1) + 'px'; r.ph.style.opacity = (ph > 0 && ph < 1 ? 1 : 0);
  [0, 1, 2].forEach((i) => pop(r['kt' + i], t, 2.15 + i * .12, { from: .6 }));
});

// 29c — HOD analytics dashboard
const LAT = [2.4, 2.1, 2.3, 1.9, 2.0, 1.8, 1.9];
const ROLESP = [['Students', 68, '#06b6d4'], ['Faculty', 24, '#7c3aed'], ['Admin', 8, '#ec4899']];
const TUSE = [['Student records', 92], ['Documents', 74], ['Resumes', 41], ['Audit log', 23]];
shot(3.8, 'whipR', 5, (f, b) => {
  b.innerHTML = GHOST('gh', 'ANALYTICS', 1580, 320);
  f.innerHTML = LBL('l', 'For the HOD', 200) + ML('a', 'Department', 250, { fw: 820 }) + ML('b', 'analytics. Live.', 400, { cls: 'g5', fw: 920 })
    + `<div class="a glass" data-k="db" style="left:50px;top:580px;width:980px;padding:30px;border-radius:44px">
        <div style="display:flex;gap:16px">${[['Queries today', 1284, 'g1'], ['Avg latency', 1.9, 'g4'], ['Docs indexed', 146, 'g2']].map(([k, v, c], i) => `<div style="flex:1;padding:22px 24px;border-radius:26px;background:rgba(124,58,237,.06)"><div style="font-size:18px;font-weight:800;letter-spacing:.16em;color:var(--sub)">${k.toUpperCase()}</div><div class="${c}" data-k="kv${i}" style="display:inline-block;font-size:62px;font-weight:900;letter-spacing:-.04em">0</div></div>`).join('')}</div>
        <div style="margin-top:18px;padding:22px 24px;border-radius:26px;background:rgba(124,58,237,.06)"><div style="font-size:18px;font-weight:800;letter-spacing:.16em;color:var(--sub)">LATENCY · LAST 7 DAYS</div>
          <svg width="880" height="200" style="margin-top:10px;display:block"><defs><linearGradient id="la" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgba(124,58,237,.35)"/><stop offset="1" stop-color="rgba(124,58,237,0)"/></linearGradient></defs>
            <polygon data-k="lf" fill="url(#la)" points=""/><polyline data-k="ll" fill="none" stroke="#7c3aed" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" points=""/><circle data-k="ld" r="11" fill="#ec4899"/></svg></div>
        <div style="display:flex;gap:16px;margin-top:18px">
          <div style="width:400px;padding:22px 24px;border-radius:26px;background:rgba(124,58,237,.06)"><div style="font-size:18px;font-weight:800;letter-spacing:.16em;color:var(--sub)">ROLE BREAKDOWN</div>
            <div style="display:flex;align-items:center;gap:18px;margin-top:12px"><svg width="170" height="170" viewBox="0 0 170 170">${ROLESP.map((_, i) => `<circle data-k="dn${i}" cx="85" cy="85" r="62" fill="none" stroke-width="30" transform="rotate(-90 85 85)" stroke-dasharray="0 390"/>`).join('')}</svg>
            <div>${ROLESP.map(([n, v, c]) => `<div style="display:flex;align-items:center;gap:10px;font-size:21px;font-weight:750;margin:6px 0;white-space:nowrap"><i style="width:14px;height:14px;border-radius:4px;background:${c}"></i>${n} ${v}%</div>`).join('')}</div></div></div>
          <div style="flex:1;padding:22px 24px;border-radius:26px;background:rgba(124,58,237,.06)"><div style="font-size:18px;font-weight:800;letter-spacing:.16em;color:var(--sub)">TOOL USAGE</div>
            ${TUSE.map(([n, v], i) => `<div style="margin-top:${i ? 10 : 16}px;font-size:21px;font-weight:750">${n}<div style="height:14px;border-radius:7px;background:rgba(10,15,44,.06);margin-top:5px"><i data-k="tu${i}" style="display:block;height:100%;width:0;border-radius:7px;background:linear-gradient(90deg,#06b6d4,#7c3aed)"></i></div></div>`).join('')}</div></div></div>`
    + `<div class="a chip" data-k="ex" style="left:720px;top:1530px">Export CSV</div>`;
}, (t, r) => {
  ghostDrift(r.gh, t, 3.8, 60, -300);
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .28);
  slide(r.db, t, .3, { dy: 260, rx: 18 });
  [[1284, (v) => Math.round(v).toLocaleString('en-IN')], [1.9, (v) => v.toFixed(1) + ' s'], [146, (v) => Math.round(v)]].forEach(([v, fmt], i) => { r['kv' + i].textContent = fmt(v * E.out3(P(t, .8 + i * .1, 1.7 + i * .1))); });
  const lp = E.inOut3(P(t, 1.0, 2.0)), pts = LAT.map((v, i) => [20 + i * 140, 180 - (v - 1.5) * 140]);
  const n = 1 + lp * (pts.length - 1), shown = pts.slice(0, Math.floor(n)); const fr = n - Math.floor(n), a = pts[Math.floor(n) - 1], bb = pts[Math.min(pts.length - 1, Math.floor(n))];
  const tip = [lerp(a[0], bb[0], fr), lerp(a[1], bb[1], fr)]; const all = [...shown, tip];
  r.ll.setAttribute('points', all.map((p) => p.join(',')).join(' ')); r.lf.setAttribute('points', [...all, [tip[0], 200], [20, 200]].map((p) => p.join(',')).join(' '));
  r.ld.setAttribute('cx', tip[0].toFixed(1)); r.ld.setAttribute('cy', tip[1].toFixed(1));
  let acc0 = 0; const C = 2 * Math.PI * 62, dp = E.inOut3(P(t, 1.4, 2.3));
  ROLESP.forEach(([, v, c], i) => { const len = C * v / 100 * dp; const el = r['dn' + i]; el.setAttribute('stroke', c); el.setAttribute('stroke-dasharray', `${Math.max(0, len - 4).toFixed(1)} ${C.toFixed(1)}`); el.setAttribute('stroke-dashoffset', (-acc0).toFixed(1)); acc0 += C * v / 100 * dp; });
  TUSE.forEach(([, v], i) => { r['tu' + i].style.width = (v * E.outExpo(P(t, 1.6 + i * .1, 2.4 + i * .1))).toFixed(1) + '%'; });
  pop(r.ex, t, 2.6); hit(t, 2.7, .5);
});

// 30 — web platform
const FILES = [['PDF', '#ef4444', 'file-text'], ['DOCX', '#2563eb', 'file-text'], ['PPTX', '#f97316', 'presentation'], ['XLSX', '#16a34a', 'file-spreadsheet'], ['IMG', '#a855f7', 'image']];
shot(3.8, 'whipU', 0, (f) => {
  f.innerHTML = LBL('l', 'Beyond voice', 200) + ML('a', 'Also on', 250, { fw: 520 }) + ML('b', 'the web.', 390, { cls: 'g1', fw: 620 })
    + `<div class="a glass win" data-k="win" style="left:90px;top:560px"><div class="bar"><i></i><i></i><i></i><div class="url">cse-aiml · web assistant</div></div>
        <div class="wb me" data-k="m0" style="top:130px">Summarise the R23 syllabus for AI &amp; ML</div>
        <div class="wb ai" data-k="m1" style="top:260px">Here are the 8 core subjects, unit by unit — with the labs and credits for each semester.</div>
        <div data-k="drop" style="position:absolute;left:36px;right:36px;top:560px;height:380px;border-radius:30px;border:3px dashed rgba(124,58,237,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--sub);font-size:28px;font-weight:700">
          <span data-k="dt">Drop documents · ask anything</span>
          <div style="width:520px;height:14px;border-radius:7px;background:rgba(124,58,237,.1);overflow:hidden"><i data-k="pb" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#06b6d4,#7c3aed,#ec4899)"></i></div></div></div>`
    + FILES.map(([n, c, icn], i) => `<div class="a file" data-k="fl${i}" style="left:${120 + i * 172}px;top:1150px;background:${c};box-shadow:0 20px 40px ${c}55;font-size:34px">${n}</div>`).join('');
}, (t, r) => {
  rise(r.l, t, 0); mask(r.a, t, .05); mask(r.b, t, .2);
  const e = E.outExpo(P(t, .1, .9));
  fx(r.win, { rx: lerp(40, 8, e) - t * 1.5, ry: lerp(-30, -6, e) + t * 2, o: P(t, .1, .3), y: (1 - e) * 300, s: lerp(.8, 1, e) });
  rise(r.m0, t, .7); rise(r.m1, t, 1.0);
  FILES.forEach((_, i) => {
    const a = 1.35 + i * .12, e1 = E.outBack(P(t, a, a + .45));
    const q = E.in3(P(t, 2.05 + i * .04, 2.45 + i * .04));
    fx(r['fl' + i], { x: Math.sin(i * 2.1) * 260 * (1 - e1) + q * (540 - (195 + i * 172)), y: (1 - e1) * 520 + Math.sin(GT * 2 + i) * 8 * (1 - q) + q * 60, r: (1 - e1) * (i % 2 ? 40 : -40) + Math.sin(GT * 1.6 + i) * 4, o: P(t, a, a + .1) * (1 - P(t, 2.35 + i * .04, 2.5 + i * .04)), s: lerp(1.6, 1, e1) * lerp(1, .2, q) });
  });
  sparks(fxf, 540, 1300, t, 2.5, { n: 120, v: .9, seed: 77 }); hit(t, 2.5, .8);
  r.pb.style.width = (E.inOut3(P(t, 2.4, 3.1)) * 100).toFixed(1) + '%';
  setText(r.dt, t > 3.1 ? 'Indexed · ready to answer' : t > 2.4 ? 'Reading documents…' : 'Drop documents · ask anything');
  r.dt.style.color = t > 3.1 ? '#047857' : '';
  r.drop.style.borderColor = `rgba(124,58,237,${(.3 + .5 * P(t, 1.9, 2.2)).toFixed(2)})`;
});

// 31 — recap stutter
const RECAP = [['ASK.', 'g1', '#e0f7ff'], ['KNOW.', 'g2', '#f1e9ff'], ['ANALYZE.', 'g4', '#e3fbef'], ['UPDATE.', 'g3', '#fff1e3'], ['ALERT.', 'g3', '#ffeef0'], ['REMEMBER.', 'g5', '#e7edff'], ['TRACE.', 'g4', '#e6f6ff'], ['DISCOVER.', 'g1', '#fde9f4'], ['TRUST.', 'g2', '#efe9ff']];
shot(2.6, 'flash', 0, (f) => {
  f.innerHTML = `<div class="panel" data-k="pn"></div>` + RECAP.map(([w, c], i) => BIG('w' + i, w, 780, { cls: c, fw: 960, max: 330 })).join('')
    + `<div class="a lbl" data-c data-k="ix" style="top:1240px"></div>`;
}, (t, r) => {
  const n = RECAP.length, i = Math.min(n - 1, Math.floor(t / (2.6 / n))), lt = t - i * (2.6 / n);
  r.pn.style.background = RECAP[i][2];
  RECAP.forEach((_, j) => (j === i ? fx(r['w' + j], { s: lerp(1.25, 1, E.outExpo(P(lt, 0, .18))), blur: (1 - P(lt, 0, .08)) * 10 }) : hide(r['w' + j])));
  setText(r.ix, `0${i + 1} / 0${n}`); speedLines(fxf, 540, 880, .5, GT);
  hit(t, i * (2.6 / n), .7); FLASH = Math.max(FLASH, .5 * (1 - P(lt, 0, .07)));
});

// 32 — finale: crest + 3D lettering
shot(3.4, 'liquid', 0, (f, b) => {
  b.innerHTML = GHOST('gh', 'RGMCET · RGMCET', 1560, 280);
  f.innerHTML = `<img class="a" data-k="logo" src="rgmcet_logo.png" style="left:410px;top:250px;width:260px;filter:drop-shadow(0 30px 40px rgba(30,20,90,.35))">`
    + ML('a', 'Department of', 700, { fw: 680 }) + SUBT('s', 'Ask. <b>Know.</b> Act.', 1450);
}, (t, r) => {
  ghostDrift(r.gh, t, 3.4, 0, -300);
  const e = E.outExpo(P(t, 0, .8)), lp = E.outBack(P(t, .05, .75));
  rays(fxb, 540, 430, e, GT, '236,72,153');
  fx(r.logo, { s: lerp(.3, 1, lp), o: clamp(lp * 3), y: Math.sin(GT * 1.5) * 8 });
  ringsAt(540, 430, lerp(200, 720, e), { spin: lerp(5, 1, e) });
  sparks(fxf, 540, 430, t, .1, { n: 120, v: 1.3, seed: 31 });
  mask(r.a, t, .35);
  text3D('cse', 540, 1010, 760, t, .5); text3D('aiml', 540, 1265, 760, t, .8);
  hit(t, .9, 1.4); rise(r.s, t, 1.4);
});

// 33 — CTA
shot(3.6, 'whipU', 5, (f) => {
  f.innerHTML = LBL('l', 'Try it right now', 230) + ML('a', 'Just say', 290, { fw: 560 })
    + ML('b', '“Alexa,', 470, { cls: 'g1', fw: 700 }) + ML('c', 'open Department', 650, { cls: 'g2', fw: 960 }) + ML('d', 'Assistant”', 790, { cls: 'g2', fw: 800 })
    + `<div class="a" data-c data-k="arw" style="top:1680px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:30px;font-weight:800;letter-spacing:.24em;color:var(--c2)">TRY IT AT THIS BENCH<i style="display:block;width:40px;height:40px;margin-top:6px;border:solid var(--c2);border-width:0 7px 7px 0;transform:rotate(45deg)"></i></div>`;
}, (t, r) => {
  CTA_O = 1 - P(t, 0, .2);
  rise(r.l, t, 0); mask(r.a, t, .08); mask(r.b, t, .3); mask(r.c, t, .42); mask(r.d, t, .54); hit(t, .62, 1.3);
  const e = E.outExpo(P(t, .3, 1.1));
  device(540, 1280 + (1 - e) * 400, 520, { ry: Math.sin(GT * .8) * .25, rx: .1, listen: 1, screen: { mode: 'listen', q: 'Alexa, open Department Assistant' } });
  radialWave(fxb, 540, 1280, 300, 45 * e, GT, e * .8);
  fx(r.arw, { y: Math.abs(Math.sin(GT * 4)) * -18, o: P(t, 1, 1.3) });
}, { noCta: true });

// ───────────── timeline + transitions ─────────────
let acc = 0; for (const s of SHOTS) { s.start = acc; acc += s.dur; }
const DURATION = acc;
const TIN = .22, TOUT = .16;
function applyT(st, type, k, dir) {
  const s = dir === 'in' ? 1 : -1;
  switch (type) {
    case 'whipL': st.x += s * k * W * .62; st.blur += k * 12; break;
    case 'whipR': st.x -= s * k * W * .62; st.blur += k * 12; break;
    case 'whipU': st.y += s * k * H * .4; st.blur += k * 12; break;
    case 'zoom': if (dir === 'in') { st.s *= 1 - .35 * k; st.o *= 1 - k * .5; } else { st.s *= 1 + 1.3 * k; st.o *= 1 - k * .55; } st.blur += k * 10; st.speed = Math.max(st.speed, k); break;
    case 'flash': st.flash = Math.max(st.flash, k); if (dir === 'in') st.s *= 1 + .1 * k; break;
    case 'liquid': st.liquid = Math.max(st.liquid || 0, k); st.s *= 1 + .05 * k; break;
  }
}
function transition(i, lt) {
  const st = { x: 0, y: 0, s: 1, o: 1, blur: 0, flash: 0, speed: 0 };
  const sh = SHOTS[i], nx = SHOTS[(i + 1) % SHOTS.length];
  const tin = sh.tin === 'flash' ? .32 : sh.tin === 'liquid' ? .36 : TIN;
  if (lt < tin) applyT(st, sh.tin, 1 - E.out3(lt / tin), 'in');
  const tout = nx.tin === 'flash' ? .1 : nx.tin === 'liquid' ? .3 : TOUT;
  if (lt > sh.dur - tout) applyT(st, nx.tin, E.in3((lt - (sh.dur - tout)) / tout), 'out');
  return st;
}

// ───────────── frame ─────────────
const lkc = $('lk').getContext('2d');
const worldEl = $('world'), flashEl = $('flash'), ctaEl = $('cta'), ctaSh = ctaEl.querySelector('.sh'), ctaRg = ctaEl.querySelectorAll('.rg');
// motion-graphics accent layer behind every shot: rotating dashed rings, drifting marks, a dot grid that ripples in
function accents(lt, idx) {
  const r = rng(idx * 977 + 13), cx = 160 + r() * 760, cy = 520 + r() * 860, R = 360 + r() * 220, grow = E.outExpo(P(lt, 0, .9));
  fxb.save();
  fxb.setLineDash([3, 16]); fxb.lineDashOffset = -GT * 40; fxb.lineWidth = 3; fxb.strokeStyle = 'rgba(124,58,237,.17)';
  fxb.beginPath(); fxb.arc(cx, cy, R * grow, 0, 7); fxb.stroke();
  fxb.setLineDash([]); fxb.lineWidth = 2.5; fxb.strokeStyle = 'rgba(6,182,212,.18)';
  fxb.beginPath(); fxb.arc(cx, cy, R * .72 * grow, GT * .9, GT * .9 + 4.4 * grow); fxb.stroke();
  fxb.strokeStyle = 'rgba(236,72,153,.14)'; fxb.beginPath(); fxb.arc(cx, cy, R * 1.18 * grow, -GT * .6, -GT * .6 + 2.2 * grow); fxb.stroke();
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y0 = r() * H, sp = 18 + r() * 60, sz = 7 + r() * 10, kind = r(), y = (((y0 - GT * sp) % H) + H) % H;
    const a = .3 * P(lt, i * .03, i * .03 + .4), col = ['6,182,212', '124,58,237', '236,72,153'][i % 3];
    fxb.strokeStyle = fxb.fillStyle = `rgba(${col},${a.toFixed(3)})`; fxb.lineWidth = 3;
    if (kind < .5) { fxb.beginPath(); fxb.moveTo(x - sz, y); fxb.lineTo(x + sz, y); fxb.moveTo(x, y - sz); fxb.lineTo(x, y + sz); fxb.stroke(); }
    else { fxb.beginPath(); fxb.arc(x, y, sz * .42, 0, 7); fxb.fill(); }
  }
  const gx = r() < .5 ? 54 : 800, gy = 320 + r() * 1100;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const w = P(lt, (i + j) * .04, (i + j) * .04 + .3); if (w <= 0) continue; fxb.fillStyle = `rgba(124,58,237,${(.2 * w).toFixed(3)})`; fxb.beginPath(); fxb.arc(gx + i * 44, gy + j * 44, 4.5 * w, 0, 7); fxb.fill(); }
  fxb.restore();
}
const ctaBars = [];
const cA = new THREE.Vector3(), cB = new THREE.Vector3(), cC = new THREE.Vector3();
let curShot = -1;
function renderAt(T) {
  const t = ((T % DURATION) + DURATION) % DURATION; GT = t;
  let i = SHOTS.findIndex((s) => t >= s.start && t < s.start + s.dur); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i], lt = t - sh.start;
  if (i !== curShot) { SHOTS.forEach((s, j) => { s.f.style.display = s.b.style.display = j === i ? 'block' : 'none'; }); curShot = i; }
  HITS = 0; FLASH = 0; CTA_O = 1; reset3D();
  fxb.clearRect(0, 0, W, H); fxf.clearRect(0, 0, W, H);
  coreU.uT.value = t;
  if (!sh.noAcc) accents(lt, i);
  sh.render(lt, sh.r, sh);
  (sh.mics || (sh.mics = [...sh.f.querySelectorAll('.mic i')])).forEach((b, j) => { b.style.height = (12 + 30 * Math.abs(Math.sin(t * 7 + j * 1.4) * Math.sin(t * 3.1 + j))).toFixed(1) + 'px'; });
  if (i === PYLABEL && graph.visible) {
    const [px, py] = proj(graph, GP[0]); fxf.font = '900 44px system-ui'; fxf.textAlign = 'center'; fxf.textBaseline = 'middle';
    fxf.fillStyle = `rgba(255,255,255,${P(lt, .5, .8)})`; fxf.fillText('Python', px, py + 2); fxf.textAlign = 'left'; fxf.textBaseline = 'alphabetic';
  }
  const tr = transition(i, lt);
  if (tr.speed > 0) speedLines(fxf, 540, 960, tr.speed, t);
  const push = 1 + .035 * (lt / sh.dur), shake = Math.min(HITS, 2.2);
  const sx = Math.sin(t * 91) * 14 * shake, sy = Math.cos(t * 77) * 14 * shake;
  // handheld 3D camera sway; whips swing the camera into the move
  const swing = (tr.x / W) * -14, rxw = Math.sin(t * .37) * 1.4 + (tr.y / H) * 10, ryw = Math.cos(t * .29) * 2.0 + swing;
  worldEl.style.transform = `perspective(2600px) translate3d(${(tr.x + sx).toFixed(1)}px,${(tr.y + sy).toFixed(1)}px,0) rotateX(${rxw.toFixed(3)}deg) rotateY(${ryw.toFixed(3)}deg) scale(${(tr.s * push * (1 + shake * .012)).toFixed(4)})`;
  $('backs').style.transform = `translate3d(${(-ryw * 16).toFixed(1)}px,${(rxw * 12).toFixed(1)}px,0)`;
  sh.f.style.setProperty('--sh', `${lerp(-40, 140, E.inOut3(P(lt, .75, 1.55))).toFixed(1)}%`);
  // light leak + lens fringe around every cut
  const dCut = Math.min(lt, sh.dur - lt), leak = clamp(1 - dCut / .32);
  lkc.clearRect(0, 0, W, H);
  if (leak > 0) {
    const lx = lerp(-200, W + 200, (lt < sh.dur / 2 ? .5 + lt / .64 : (lt - sh.dur) / .64 + .5));
    const g1 = lkc.createRadialGradient(lx, 520, 0, lx, 520, 900); g1.addColorStop(0, `rgba(255,140,190,${(.42 * leak).toFixed(3)})`); g1.addColorStop(1, 'rgba(255,140,190,0)');
    lkc.fillStyle = g1; lkc.fillRect(0, 0, W, H);
    const g2 = lkc.createRadialGradient(W - lx, 1450, 0, W - lx, 1450, 850); g2.addColorStop(0, `rgba(90,210,255,${(.38 * leak).toFixed(3)})`); g2.addColorStop(1, 'rgba(90,210,255,0)');
    lkc.fillStyle = g2; lkc.fillRect(0, 0, W, H);
  }
  if (tr.liquid > 0) {
    // two layers of noisy gradient liquid flood the frame, then drain to reveal the next shot
    [[1, 0], [.82, .9]].forEach(([sc, ph]) => {
      const R = Math.max(0, E.inOut3(tr.liquid) * 1500 * sc - (1 - sc) * 200); if (R <= 0) return;
      lkc.beginPath();
      for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.283, w = 1 + .1 * Math.sin(a * 5 + t * 9 + ph) + .06 * Math.sin(a * 11 - t * 13); const x = 540 + Math.cos(a) * R * w, y = 960 + Math.sin(a) * R * w * 1.15; i ? lkc.lineTo(x, y) : lkc.moveTo(x, y); }
      const g = lkc.createLinearGradient(0, 0, W, H);
      if (sc === 1) { g.addColorStop(0, '#06b6d4'); g.addColorStop(.5, '#7c3aed'); g.addColorStop(1, '#ec4899'); } else { g.addColorStop(0, '#f5f3ff'); g.addColorStop(1, '#ecfeff'); }
      lkc.fillStyle = g; lkc.fill();
    });
  }
  const fr = Math.min(1, tr.blur / 12) * 16;
  worldEl.style.opacity = tr.o.toFixed(3);
  worldEl.style.filter = tr.blur > .2 ? `blur(${tr.blur.toFixed(1)}px) drop-shadow(${fr.toFixed(1)}px 0 0 rgba(255,0,110,.45)) drop-shadow(${(-fr).toFixed(1)}px 0 0 rgba(0,200,255,.45))` : 'none';
  flashEl.style.opacity = Math.max(tr.flash, FLASH).toFixed(3);
  // palette crossfade
  const prev = SHOTS[(i - 1 + SHOTS.length) % SHOTS.length], k = E.inOut3(P(lt, 0, .45));
  const pa = PALS[prev.pal], pb = PALS[sh.pal];
  bgU.uA.value.lerpVectors(hex3(pa[0]), hex3(pb[0]), k); bgU.uB.value.lerpVectors(hex3(pa[1]), hex3(pb[1]), k); bgU.uC.value.lerpVectors(hex3(pa[2]), hex3(pb[2]), k);
  bgU.uT.value = t; BGR.render(bgScene, bgCam);
  R3.render(scene, cam);
  // HUD
  ctaBars.forEach((b, j) => { b.style.height = (12 + 34 * Math.abs(Math.sin(t * 6.5 + j * 1.3) * Math.sin(t * 2.7 + j))).toFixed(1) + 'px'; });
  const co = sh.noCta ? CTA_O : 1; ctaEl.style.opacity = co.toFixed(3); ctaEl.style.transform = `translateY(${((1 - co) * 60).toFixed(1)}px)`;
  ctaSh.style.left = (((t * .45) % 1.3) * 1300 - 300).toFixed(0) + 'px';
  ctaRg.forEach((g, j) => { const p = (t * .9 + j * .5) % 1; g.style.transform = `scale(${1 + p * .7})`; g.style.opacity = (1 - p).toFixed(2); });
}

// ───────────── init ─────────────
async function init() {
  await loadIcons();
  FONT = new FontLoader().parse(await (await fetch('node_modules/three/examples/fonts/helvetiker_bold.typeface.json')).json());
  buildText('cse', 'CSE'); buildText('aiml', 'AI & ML');
  $('cta-ic').innerHTML = '<i></i><i></i><i></i><i></i><i></i>'; ctaBars.push(...$('cta-ic').children);
  for (const s of SHOTS) {
    s.f = document.createElement('section'); s.f.className = 'shot'; $('shots').appendChild(s.f);
    s.b = document.createElement('section'); s.b.className = 'shot'; $('backs').appendChild(s.b);
    s.build(s.f, s.b);
  }
  await document.fonts.ready;
  for (const s of SHOTS) {
    s.f.style.display = s.b.style.display = 'block';
    s.f.querySelectorAll('[data-fit]').forEach((el) => {
      el.style.fontSize = '200px'; const w = el.offsetWidth;
      el.style.fontSize = Math.min(+el.dataset.max, 200 * (+el.dataset.fit) / w).toFixed(1) + 'px';
    });
    s.f.querySelectorAll('.mask > .in').forEach(splitChars);
    s.f.querySelectorAll('[data-c]').forEach((el) => { el.style.left = ((W - el.offsetWidth) / 2).toFixed(1) + 'px'; });
    s.r = { ...refs(s.b), ...refs(s.f) };
    s.f.style.display = s.b.style.display = 'none';
  }
  // pre-warm shaders & particle caches so the first frames are not special
  for (const s of SHOTS) { renderAt(s.start + s.dur * .6); }
  curShot = -1;
}
window.DURATION = DURATION;
window.SHOT_TIMES = SHOTS.map((s) => [+s.start.toFixed(2), s.dur]);
window.renderAt = renderAt;
window.ready = init();

// live playback (node render.mjs --serve, then open the printed URL)
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  const fit = () => { $('stage').style.transform = `scale(${Math.min(innerWidth / W, innerHeight / H)})`; };
  addEventListener('resize', fit); fit();
  let t0 = performance.now() - parseFloat(params.get('t') || '0') * 1000, paused = false, pausedAt = 0;
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { paused = !paused; if (paused) pausedAt = performance.now(); else t0 += performance.now() - pausedAt; }
    if (e.code === 'ArrowRight') t0 -= 3000; if (e.code === 'ArrowLeft') t0 += 3000;
    if (e.key === 'f') document.documentElement.requestFullscreen?.();
  });
  window.ready.then(() => { const loop = () => { if (!paused) renderAt((performance.now() - t0) / 1000); requestAnimationFrame(loop); }; loop(); });
}
