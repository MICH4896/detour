/* Detour · homepage. One file, no build step.
   Beans are real photographs (stock sprites) moved in code: in-plane rotation only, never squashed. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (c1, c2, t) => { const a = hex(c1), b = hex(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`; };
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const load = src => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
const DPR = () => Math.min(devicePixelRatio || 1, 1.5);
const JDPR = () => Math.min(devicePixelRatio || 1, 1.15);   // the full-screen journey canvases: lighter, so scrolling stays smooth
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
/* pointer, shared by every hover effect: -1..1 from the centre of the screen, eased */
const PT = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, ex: 0, ey: 0 };
addEventListener('pointermove', e => { PT.x = e.clientX; PT.y = e.clientY; PT.nx = e.clientX / innerWidth * 2 - 1; PT.ny = e.clientY / innerHeight * 2 - 1; }, { passive: true });
/* smooth scroll (Lenis, if it loaded; the page works without it) */
let lenis = null;
if (!reduce && window.Lenis) { lenis = new window.Lenis({ lerp: .085, wheelMultiplier: .95, touchMultiplier: 1.4 }); lenis.stop(); }
const isPhone = () => innerWidth < 700;

/* ---------------- data ---------------- */
const STOPS = [
  { id: 'harar', n: '01', name: 'HARAR', country: 'Ethiopia', lat: 9.31, ns: 'N', lon: 42.12, ew: 'E', variety: 'Ethiopian Heirloom', process: 'Natural', roast: 'Medium-light', alt: '1,800–2,100 m',
    line: 'Coffee was born in Ethiopia. Harar is one of the oldest places it has been grown.', notes: 'Blueberry · Red wine · Cardamom', short: 'Blueberry, red wine',
    bg: '#E7BFB0', ink: '#173A34', vf: [.46, .55], price: 24, body: 2, acid: 3 },
  { id: 'haraz', n: '02', name: 'HARAZ', country: 'Yemen', lat: 15.10, ns: 'N', lon: 43.60, ew: 'E', variety: 'Udaini', process: 'Natural, sun-dried on rooftops', roast: 'Medium', alt: '1,900–2,400 m',
    line: 'In Yemen, coffee was first farmed and traded, and left for the world from the port of Mocha.', notes: 'Dried fig · Cinnamon · Cocoa', short: 'Dried fig, cocoa',
    bg: '#DDA866', ink: '#173A34', vf: [.5, .55], price: 34, body: 3, acid: 2 },
  { id: 'sumatra', n: '03', name: 'SUMATRA', country: 'Indonesia', lat: 2.60, ns: 'N', lon: 98.80, ew: 'E', variety: 'Typica', process: 'Wet-hulled', roast: 'Medium-dark', alt: '1,300–1,600 m',
    line: 'Dutch ships carried coffee to Indonesia in the late 1600s. Here it learned to taste like the forest.', notes: 'Cedar · Forest floor · Dark chocolate', short: 'Cedar, dark chocolate',
    bg: '#3D5A43', ink: '#F1E9DA', vf: [.5, .55], price: 22, body: 3, acid: 1 },
  { id: 'boquete', n: '04', name: 'BOQUETE', country: 'Panama', lat: 8.78, ns: 'N', lon: 82.43, ew: 'W', variety: 'Geisha', process: 'Washed', roast: 'Light', alt: '1,600–1,900 m',
    line: 'Geisha was collected in Ethiopia’s Gesha forest in the 1930s, and found its fame in Panama’s clouds. The route closes where it began.', notes: 'Jasmine · Bergamot · White peach', short: 'Jasmine, peach',
    bg: '#C9D1BD', ink: '#173A34', openInk: '#173A34', vf: [.5, .5], price: 46, body: 1, acid: 3 },
];
const GEAR = { grinder: { name: 'Hand Grinder', price: 89, img: 'assets/icons/icon-grinder.png' }, cup: { name: 'Stoneware Cup', price: 28, img: 'assets/icons/icon-cup.png' }, dripper: { name: 'Ceramic Dripper', price: 34, img: null } };
const GRINDS = ['Whole beans', 'Espresso', 'Moka', 'Pour-over', 'French press'];

/* a printed passport stamp as SVG (numbers in DM Mono: Parmyo has no 0, 7, 8, 9) */
function stampSVG(s, id) {
  const ring = `M100,100 m-77,0 a77,77 0 1,1 154,0 a77,77 0 1,1 -154,0`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="88" stroke-width="5"/><circle cx="100" cy="100" r="66" stroke-width="2.5"/></g><path id="${id}" d="${ring}" fill="none"/><text font-family="DM Mono, monospace" font-size="12.5" letter-spacing="2" fill="currentColor"><textPath href="#${id}">${s.name} · ${s.country.toUpperCase()} · ${s.lat.toFixed(2)}°${s.ns} ${s.lon.toFixed(2)}°${s.ew} · </textPath></text><text x="100" y="116" text-anchor="middle" font-family="DM Mono, monospace" font-weight="500" font-size="48" fill="currentColor">${s.n}</text></svg>`;
}

/* ---------------- bean sprites (shared) ---------------- */
let SPR = [];
async function loadSprites() {
  const list = await (await fetch('assets/beans/manifest.json')).json();
  const imgs = await Promise.all(list.map(f => load('assets/beans/' + f)));
  SPR = imgs.map(img => {
    const S = 180, k = S / Math.max(img.width, img.height);
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
    const pad = 26, mk = blur => { const o = document.createElement('canvas'); o.width = w + pad * 2; o.height = h + pad * 2; const x = o.getContext('2d'); x.filter = `blur(${blur}px)`; x.drawImage(c, pad, pad); return o; };
    const sh = mk(7); { const x = sh.getContext('2d'); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3a1f0c'; x.fillRect(0, 0, sh.width, sh.height); }
    return { c, sh, b2: mk(2.2), b6: mk(7), b12: mk(16), pad, w, h };
  });
}
/* draw one bean: size k = longest side in canvas px */
function drawBean(ctx, b, x, y, k, a, alpha = 1, layer = 'c', shadow = null) {
  const s = SPR[b]; if (!s) return;
  const sc = k / Math.max(s.w, s.h);
  ctx.save(); ctx.translate(x, y);
  if (shadow) {
    ctx.save(); ctx.translate(shadow[0] * k, shadow[1] * k); ctx.rotate(a); ctx.globalAlpha = alpha * shadow[2];
    const sw = s.sh.width * sc, sh = s.sh.height * sc; ctx.drawImage(s.sh, -sw / 2, -sh / 2, sw, sh); ctx.restore();
  }
  ctx.rotate(a); ctx.globalAlpha = alpha;
  if (layer === 'c') ctx.drawImage(s.c, -s.w * sc / 2, -s.h * sc / 2, s.w * sc, s.h * sc);
  else { const im = s[layer], w = im.width * sc, h = im.height * sc; ctx.drawImage(im, -w / 2, -h / 2, w, h); }
  ctx.restore();
}

/* ---------------- loader: beans drop into the O ---------------- */
const loader = { el: $('#loader'), cv: $('#ldBeans'), pct: $('#ldPct'), beans: [], done: false, progress: 0 };
function loaderFrame(now) {
  if (loader.done) return;
  const c = loader.cv, x = c.getContext('2d'), d = DPR();
  const W = c.clientWidth * d, H = c.clientHeight * d;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  x.clearRect(0, 0, W, H);
  if (SPR.length) {
    const ox = W * .5542, oy = H * .7928, ry = H * .194;            // center of the O, in the canvas
    if (Math.random() < .35 && loader.beans.length < 26) loader.beans.push({ x: ox + gauss() * W * .012, y: -20, v: 0, a: Math.random() * 6.3, va: (Math.random() - .5) * .12, s: Math.floor(Math.random() * SPR.length), k: W * (.03 + Math.random() * .015) });
    for (let i = loader.beans.length - 1; i >= 0; i--) {
      const b = loader.beans[i]; b.v += .55 * d; b.y += b.v; b.a += b.va;
      const into = seg(b.y, oy - ry * 1.4, oy);                       // shrinking as it falls into the bean
      if (into >= 1) { loader.beans.splice(i, 1); continue; }
      drawBean(x, b.s, b.x, b.y, b.k * (1 - into * .75), b.a, 1 - into * .9);
    }
  }
  loader.pct.textContent = String(Math.round(loader.progress * 100)).padStart(2, '0') + '%';
  requestAnimationFrame(loaderFrame);
}

/* ---------------- header tone, menu ---------------- */
const hdr = $('#hdr');
let jTone = null, secCache = [];
function cacheSections() { secCache = $$('main > section, footer').map(s => ({ s, top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight })); }
function headerTone() {
  const y = 34 + scrollY; let tone = '#173A34';
  for (const { s, top, h } of secCache) {
    if (top <= y && top + h > y) {
      if (s.id === 'journey') tone = jTone || '#173A34';
      else if (s.dataset.tone === 'light') tone = '#F1E9DA';
      break;
    }
  }
  hdr.style.setProperty('--tone', tone);
  // a solid bar once we leave the hero, so the header never sits on top of a headline; clear over the journey and the shelf photo
  let bg = '';
  if (scrollY > innerHeight * .85) {
    const inPhoto = secCache.some(({ s, top, h }) => s.id === 'journey' && top <= y && top + h > y);
    bg = inPhoto ? '' : tone === '#F1E9DA' ? 'dark' : 'light';
  }
  if (hdr.dataset.bg !== bg) hdr.dataset.bg = bg;
  // hide on the way down, back on the way up
  const sy = scrollY, dy = sy - (headerTone.y || 0);
  if (Math.abs(dy) > 6) { hdr.classList.toggle('away', dy > 0 && sy > innerHeight * .6 && !mnav.classList.contains('open')); headerTone.y = sy; }
}
const menuBtn = $('#menuBtn'), mnav = $('#mnav');
function menu(open) { mnav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); if (open) $('#menuX').focus(); else menuBtn.focus(); }
menuBtn.addEventListener('click', () => menu(true));
$('#menuX').addEventListener('click', () => menu(false));
$$('a', mnav).forEach(a => a.addEventListener('click', () => mnav.classList.remove('open')));

/* smooth anchors */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href').slice(1), t = id === 'top' ? document.body : document.getElementById(id); if (!t) return;
  e.preventDefault();
  const y = id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY + (id === 'shelf' ? innerHeight * .9 : 0);
  const far = Math.abs(y - scrollY) > innerHeight * 6;           // a long way (past the journey): glide, don't crawl
  if (lenis) lenis.scrollTo(y, { duration: far ? 1.3 : 1.5, easing: t => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  if (mnav.classList.contains('open')) menu(false);
  if (id !== 'top') history.replaceState(null, '', '#' + id);
});

/* ---------------- HERO: a road of beans between the two lines ---------------- */
const hero = { el: $('#hero'), back: $('#heroBack'), front: $('#heroFront'), beans: [], bokeh: [], W: 0, H: 0, bg: null, t0: 0, px: -1e4, py: -1e4 };
function bez(P, u) { const m = 1 - u; return [0, 1].map(i => m * m * m * P[0][i] + 3 * m * m * u * P[1][i] + 3 * m * u * u * P[2][i] + u * u * u * P[3][i]); }
function heroBuild() {
  const d = DPR(), r = hero.el.getBoundingClientRect();
  hero.W = Math.round(r.width * d); hero.H = Math.round(r.height * d);
  for (const c of [hero.back, hero.front]) { c.width = hero.W; c.height = hero.H; }
  const W = hero.W, H = hero.H, phone = W / d < 700;
  // background: parchment in one warm window light from the top right, soft mullion shadows
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
  g.fillStyle = '#F1E9DA'; g.fillRect(0, 0, W, H);
  const lg = g.createRadialGradient(W * .82, H * .08, 0, W * .82, H * .08, Math.hypot(W, H) * .75);
  lg.addColorStop(0, 'rgba(255,240,214,.95)'); lg.addColorStop(.45, 'rgba(255,236,205,.35)'); lg.addColorStop(1, 'rgba(206,180,140,.28)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.save(); g.filter = `blur(${Math.round(46 * d)}px)`; g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(178,140,96,.16)';
  g.translate(W * .5, H * .5); g.rotate(-.62);
  for (const [x, w] of [[-.55, .05], [-.12, .035], [.28, .05]]) g.fillRect(x * W, -H * 1.2, w * W, H * 2.4);
  g.fillRect(-W, -H * .02, W * 2, H * .05);
  g.restore();
  hero.bg = bg;
  hero.el.style.background = `#F1E9DA url(${bg.toDataURL('image/jpeg', .9)}) center/100% 100% no-repeat`;   // drawn once, not every frame
  hero.dirty = 2;
  // the road: a curve from the left edge to the top right corner, passing between the two lines
  const P = phone ? [[-.12, .64], [.28, .6], [.66, .46], [1.12, .36]] : [[-.06, .72], [.3, .64], [.6, .6], [1.06, .05]];
  const pts = P.map(p => [p[0] * W, p[1] * H]);
  const diag = Math.hypot(W, H);
  const text = $$('#hero h1 > span').map(s => { const q = s.getBoundingClientRect(); return [(q.left - r.left) * d, (q.top - r.top) * d, (q.right - r.left) * d, (q.bottom - r.top) * d]; });
  const inText = (x, y) => text.some(t => x > t[0] && x < t[2] && y > t[1] && y < t[3]);
  const keepOut = $$('#hero .lede, #hero .cue').map(s => { const q = s.getBoundingClientRect(), m = 18; return [(q.left - r.left - m) * d, (q.top - r.top - m) * d, (q.right - r.left + m) * d, (q.bottom - r.top + m) * d]; });
  const N = phone ? 170 : 330;
  hero.beans = [];
  for (let i = 0, tries = 0; i < N && tries < N * 6; tries++) {
    const u = Math.pow(Math.random(), .92);
    const [x, y] = bez(pts, u), [x2, y2] = bez(pts, Math.min(1, u + .001));
    const tx = x2 - x, ty = y2 - y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    const sig = (.012 + .026 * Math.sin(Math.PI * clamp(u * 1.1))) * diag * (phone ? 1.25 : 1);
    const off = gauss() * sig, along = gauss() * diag * .006;
    const bx = x + nx * off + tx / tl * along, by = y + ny * off + ty / tl * along;
    if (keepOut.some(t => bx > t[0] && bx < t[2] && by > t[1] && by < t[3])) continue;
    i++;
    let z = Math.random(), layer = z < .7 ? 'back' : 'front';
    if (layer === 'front' && inText(bx, by) && Math.random() < .8) layer = 'back';
    const css = layer === 'back' ? lerp(24, 40, z / .7) : lerp(42, 56, (z - .7) / .3);
    hero.beans.push({ u, x: bx, y: by, z, layer, k: css * d * (phone ? .82 : 1), s: Math.floor(Math.random() * SPR.length), a: Math.random() * 6.283, ph: Math.random() * 6.3,
      ox: 0, oy: 0, vx: 0, vy: 0, va: 0, da: 0, delay: u * .95 + Math.random() * .25, fd: Math.random() * .55, spin: (Math.random() - .5) * 5 });
  }
  hero.beans.sort((a, b) => a.z - b.z);
  // foreground beans: big, out of focus, at the edges
  const m = Math.min(W, H);
  hero.bokeh = phone
    ? [{ x: W * 1.02, y: H * .55, k: m * .42, a: 2.2, s: 1, l: 'b12' }, { x: -W * .06, y: H * .9, k: m * .3, a: .6, s: 4, l: 'b6' }]
    : [{ x: W * .995, y: H * .48, k: m * .2, a: 2.4, s: 6, l: 'b6' }, { x: W * .6, y: H * 1.07, k: m * .24, a: 4, s: 2, l: 'b12' }, { x: W * .03, y: -H * .04, k: m * .16, a: 1.2, s: 4, l: 'b12' }];
}
function heroFrame(now, dt) {
  const r = hero.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const W = hero.W, H = hero.H, d = DPR(), bx = hero.back.getContext('2d'), fx = hero.front.getContext('2d');
  const hp = clamp(-r.top / r.height), t = (now - hero.t0) / 1000;
  // sleep when nothing moves: the entry is over, the page is still and no bean is springing back
  const moved = hp !== hero.lastHp || hero.px !== hero.lastPx || hero.py !== hero.lastPy;
  hero.lastHp = hp; hero.lastPx = hero.px; hero.lastPy = hero.py;
  if (moved || t < 2.6 || hero.dirty > 0 || hero.springing) hero.dirty = Math.max(0, (hero.dirty || 0) - 1);
  else if (!reduce) { /* the idle breathing is so slight that a still frame is fine */ return; }
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, W, H); fx.clearRect(0, 0, W, H);
  const px = hero.px, py = hero.py, R = 150 * d;
  let springing = false;
  for (const b of hero.beans) {
    // pointer pushes beans aside, a spring brings them back
    if (!reduce) {
      const dx = b.x + b.ox - px, dy = b.y + b.oy - py, dd = Math.hypot(dx, dy);
      if (dd < R) { const f = Math.pow(1 - dd / R, 2) * 5200 * d; b.vx += dx / dd * f * dt; b.vy += dy / dd * f * dt; b.va += (Math.random() - .5) * f * dt * .004; }
      b.vx += (-b.ox * 46 - b.vx * 7.5) * dt; b.vy += (-b.oy * 46 - b.vy * 7.5) * dt; b.va += (-b.da * 30 - b.va * 6) * dt;
      b.ox += b.vx * dt; b.oy += b.vy * dt; b.da += b.va * dt;
      if (Math.abs(b.ox) + Math.abs(b.oy) > .3 || Math.abs(b.vx) + Math.abs(b.vy) > 2) springing = true;
    }
    const e = reduce ? 1 : easeOut(clamp((t - b.delay) / .9));
    if (e <= 0) continue;
    const fall = reduce ? 0 : Math.pow(clamp((hp * 1.7 - b.fd) / .75), 2);
    const y = b.y + b.oy - (1 - e) * (H * .55 + b.k * 3) + fall * H * 1.3;
    const a = b.a + b.da + (1 - e) * 1.6 + fall * b.spin + Math.sin(t * .5 + b.ph) * .015;
    const lay = b.layer === 'back' ? (b.z < .18 ? 'b2' : 'c') : 'c';
    drawBean(b.layer === 'back' ? bx : fx, b.s, b.x + b.ox, y, b.k, a, clamp(e * 2.5), lay, [-.13, .19, .42 * (1 - fall)]);
  }
  for (const k of hero.bokeh) drawBean(fx, k.s, k.x, k.y + hp * H * .5, k.k, k.a, .92 * clamp(t * 1.5), k.l);
  hero.springing = springing;
}
hero.el.addEventListener('pointermove', e => { const r = hero.el.getBoundingClientRect(), d = DPR(); hero.px = (e.clientX - r.left) * d; hero.py = (e.clientY - r.top) * d; });
hero.el.addEventListener('pointerleave', () => { hero.px = hero.py = -1e4; });

/* ---------------- THE BEAN, close up ---------------- */
const beanSec = $('#bean'), bigBean = $('#bigBean'), stage = $('#beanStage');
function beanLines() {
  const svg = $('#beanLines'), sr = stage.getBoundingClientRect(), br = bigBean.getBoundingClientRect();
  const cx = br.left + br.width / 2 - sr.left, cy = br.top + br.height / 2 - sr.top, rx = br.width * .34, ry = br.height * .34;
  const anchors = [[-1, -.7], [1, -.55], [-1, .65], [1, .75]];
  svg.innerHTML = $$('.note', stage).map((n, i) => {
    const q = n.getBoundingClientRect(), right = i % 2 === 1;
    const sx = right ? q.left - sr.left - 10 : q.right - sr.left + 10, sy = q.top - sr.top + q.height * .55;
    const ex = cx + anchors[i][0] * rx, ey = cy + anchors[i][1] * ry;
    const len = Math.hypot(ex - sx, ey - sy) * 1.2;
    return `<path style="--len:${len}" d="M${sx},${sy} C${(sx + ex) / 2},${sy} ${(sx + ex) / 2},${ey} ${ex},${ey}"/><circle cx="${ex}" cy="${ey}" r="3.5" fill="#A0471F"/>`;
  }).join('');
  if (stage.classList.contains('shown')) $$('path', svg).forEach(p => p.classList.add('in'));
}
function beanFrame() {
  const r = beanSec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp((innerHeight - r.top) / (r.height + innerHeight));
  bigBean.style.setProperty('--r', lerp(-38, 22, p) + 'deg');
}
new IntersectionObserver((es, o) => es.forEach(e => {
  if (!e.isIntersecting) return; o.disconnect(); stage.classList.add('shown');
  $$('.note', stage).forEach((n, i) => setTimeout(() => n.classList.add('in'), 200 + i * 260));
  setTimeout(() => $$('#beanLines path').forEach((p, i) => setTimeout(() => p.classList.add('in'), i * 260)), 300);
}), { threshold: .35 }).observe(stage);

/* ---------------- THE JOURNEY: four stops ---------------- */
const J = { sec: $('#journey'), scene: $('#jScene'), beansC: $('#jBeans'), W: 0, H: 0, beans: [], photos: {}, near: {}, target: 0, smooth: 0, cur: -1 };
const vids = Object.fromEntries(STOPS.map(s => [s.id, $('#v-' + s.id)]));
function jResize() { const d = JDPR(); J.W = Math.round(innerWidth * d); J.H = Math.round(innerHeight * d); for (const c of [J.scene, J.beansC]) { c.width = J.W; c.height = J.H; } }
async function buildStop(s) {
  const photo = await load(`assets/stops/${s.id}.jpg`); J.photos[s.id] = photo;
  const depth = await load(`assets/depth/${s.id}-depth.png`).catch(() => null); if (!depth) return;
  const w = photo.width, h = photo.height;
  const dc = document.createElement('canvas'); dc.width = w; dc.height = h; const dx = dc.getContext('2d');
  dx.filter = 'blur(2px)'; dx.drawImage(depth, 0, 0, w, h); dx.filter = 'none';
  let dd; try { dd = dx.getImageData(0, 0, w, h).data; } catch (e) { return; }
  const hist = new Uint32Array(256); for (let i = 0; i < dd.length; i += 4) hist[dd[i]]++;
  let acc = 0, t = 0; const target = w * h * .74; for (; t < 256; t++) { acc += hist[t]; if (acc >= target) break; }
  const n = document.createElement('canvas'); n.width = w; n.height = h; const nx = n.getContext('2d'); nx.drawImage(photo, 0, 0);
  let id; try { id = nx.getImageData(0, 0, w, h); } catch (e) { return; }
  const px = id.data; for (let i = 0; i < px.length; i += 4) px[i + 3] = Math.round(255 * clamp((dd[i] - (t - 10)) / 22));
  nx.putImageData(id, 0, 0); J.near[s.id] = n;
}
function cover(sw, sh, rx, ry, rw, rh, z = 1, fx = .5, fy = .5, ox = 0, oy = 0) { const k = Math.max(rw / sw, rh / sh) * z, dw = sw * k, dh = sh * k; return [rx + (rw - dw) * fx + ox, ry + (rh - dh) * fy + oy, dw, dh]; }
function archPath(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + r); c.arc(x + w / 2, y + r, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
function jLocal() { const P = clamp(J.smooth) * 4; const i = Math.min(3, Math.floor(P)); return [i, P - i]; }
function drawStop(i, p, now) {
  const s = STOPS[i], c = J.scene.getContext('2d'), W = J.W, H = J.H, phone = W / JDPR() < 700;
  const mx = PT.ex, my = PT.ey;                                     // the pointer moves the camera a little: far moves less than near
  const archIn = ease(seg(p, .035, .13)), open = ease(seg(p, .28, .42)), inside = seg(p, .42, .9), out = seg(p, .93, 1);
  const prevBg = i === 0 ? '#F1E9DA' : STOPS[i - 1].bg, nextBg = i === 3 ? '#173A34' : STOPS[i + 1].bg;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = mix(prevBg, s.bg, ease(seg(p, .0, .07))); c.fillRect(0, 0, W, H);
  const aw0 = Math.min(W * (phone ? .8 : .44), H * .62), ah0 = H * (phone ? .62 : .74), ax0 = (W - aw0) / 2, ay0 = H - ah0 - H * (phone ? .16 : .06);
  const ax = lerp(ax0, 0, open), ay = lerp(ay0, 0, open), aw = lerp(aw0, W, open), ah = lerp(ah0, H, open), ar = lerp(aw0 / 2, 0, open);
  // the name: fits the width, stands behind the arch, then between the far street and the near walls
  c.font = `100px Parmyo`; const mw = c.measureText(s.name).width || 400;
  const size = Math.min(H * .42, W * .9 / (mw / 100));
  const drawName = alpha => {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = alpha; c.font = `${size}px Parmyo`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = open < .5 ? s.ink : (s.openInk || '#F1E9DA');
    if (open >= .5 && !s.openInk) { c.shadowColor = 'rgba(15,8,3,.45)'; c.shadowBlur = size * .18; }
    c.fillText(s.name, W / 2 - mx * W * .012 * open, lerp(phone ? H * .5 : H * .62, H * .66, open) - lerp(0, H * .04, inside) - my * H * .01 * open); c.restore();
  };
  if (open < .5) drawName(archIn * (1 - open * 2) * (1 - out));
  const photo = J.photos[s.id], near = J.near[s.id], v = vids[s.id];
  if (archIn > 0) {
    c.save(); archPath(c, ax, ay + (1 - archIn) * H * .1, aw, ah, ar); c.clip();
    const alpha = Math.min(1, archIn * 1.4) * (1 - out);
    c.globalAlpha = alpha;
    const zFar = 1 + inside * .14, zNear = 1 + inside * .3, [vfx, vfy] = s.vf;
    if (photo) { c.drawImage(photo, ...cover(photo.width, photo.height, 0, 0, W, H, zFar + .03, vfx, vfy, -mx * W * .008, -my * H * .008)); }
    else { c.fillStyle = s.bg; c.fillRect(0, 0, W, H); }
    const vA = v && v.readyState >= 2 ? 1 - ease(seg(p, .32, .44)) : 0;
    if (vA > 0) { c.globalAlpha = alpha * vA; c.drawImage(v, ...cover(v.videoWidth, v.videoHeight, ax, ay, aw, ah, 1.02, .5, .55)); c.globalAlpha = alpha; }
    if (open >= .5) drawName(ease(seg(open, .5, 1)) * lerp(1, .38, ease(seg(p, .5, .62))) * (1 - out));
    if (near && open > .4) { c.globalAlpha = alpha * ease(seg(open, .4, .8)); c.drawImage(near, ...cover(near.width, near.height, 0, 0, W, H, zNear + .05, vfx, vfy, (vfx - .5) * -W * .02 * inside - mx * W * .02, -my * H * .016)); c.globalAlpha = alpha; }
    if (open > 0) {
      const bxp = W * (.2 + .25 * Math.sin(now * .00015)), g = c.createLinearGradient(bxp, 0, bxp + W * .35, H);
      g.addColorStop(0, 'rgba(255,214,160,0)'); g.addColorStop(.5, `rgba(255,214,160,${.16 * open})`); g.addColorStop(1, 'rgba(255,214,160,0)');
      c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
      const vg = c.createLinearGradient(0, H * .55, 0, H); vg.addColorStop(0, 'rgba(20,12,6,0)'); vg.addColorStop(1, `rgba(20,12,6,${.42 * open})`);
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
      const tg = c.createLinearGradient(0, 0, 0, H * .25); tg.addColorStop(0, `rgba(20,12,6,${.3 * open})`); tg.addColorStop(1, 'rgba(20,12,6,0)');
      c.fillStyle = tg; c.fillRect(0, 0, W, H);
      // a local shade under the story (bottom right) and the coordinates (bottom left), so white text never sits on fog or sunlit floor
      for (const [gx, gy, gr] of [[W * .9, H * .95, Math.max(W, H) * .42], [W * .08, H * .97, Math.max(W, H) * .3]]) {
        const rg = c.createRadialGradient(gx, gy, 0, gx, gy, gr); rg.addColorStop(0, `rgba(14,8,4,${.55 * open})`); rg.addColorStop(1, 'rgba(14,8,4,0)');
        c.fillStyle = rg; c.fillRect(0, 0, W, H);
      }
    }
    c.restore();
  }
  if (out > 0) { c.fillStyle = nextBg; c.globalAlpha = ease(seg(out, .35, 1)); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  return { open, out };
}
function jBeansFrame(i, p, dt) {
  const c = J.beansC.getContext('2d'), W = J.W, H = J.H, d = JDPR();
  // a short pour at each arrival and departure: the funnel opens and closes within a few wheel turns
  const dens = Math.max(i === 0 ? seg(p, 0, .015) * (1 - seg(p, .03, .055)) : 1 - seg(p, .01, .045), seg(p, .965, 1));
  // a funnel, not a curtain: wide at the top, narrowing into a stream that pours into the arch, so the place stays visible
  const want = reduce ? 0 : Math.round(dens * (W / d < 700 ? 55 : 110));
  const spread = () => clamp(gauss() * .5, -1, 1);
  while (J.beans.length < want && SPR.length) {
    const z = Math.random();
    J.beans.push({ u: spread(), y: -Math.random() * H * .3 - 40 * d, z, v: (1.1 + z * 1.4) * d, a: Math.random() * 6.3, va: (Math.random() - .5) * .04, s: Math.floor(Math.random() * SPR.length), k: (22 + z * 40) * d, ph: Math.random() * 6.3 });
  }
  c.clearRect(0, 0, W, H);
  if (!J.beans.length && !J.beansDrawn) return;
  J.beansDrawn = J.beans.length > 0;
  const cx = W / 2, top = W * .46, neck = Math.min(W, H) * .05;
  for (let n = J.beans.length - 1; n >= 0; n--) {
    const b = J.beans[n];
    const f = clamp(b.y / (H * .78));
    b.y += b.v * dt * 600 * (1 + f * .9); b.a += b.va * dt * 60;          // they speed up as the funnel narrows
    if (b.y > H + b.k) { if (J.beans.length > want) { J.beans.splice(n, 1); continue; } b.y = -b.k - Math.random() * H * .3; b.u = spread(); }
    const half = lerp(top, neck, Math.pow(f, .65));
    const x = cx + b.u * half + Math.sin(b.y * .004 + b.ph) * 6 * d;
    drawBean(c, b.s, x, b.y, b.k, b.a, .75 + b.z * .25, b.z < .2 ? 'b2' : b.z > .92 ? 'b6' : 'c');
  }
}
const H$ = { tl: $('#jTl'), coord: $('#jCoord'), label: $('#jLabel'), line: $('#jLine'), notes: $('#jNotes'), story: $('#jStory'), stamp: $('#jStamp'), hud: $('#hud'), dots: $$('#hud .route i') };
function jHud(i, p, st) {
  const s = STOPS[i];
  if (J.cur !== i) {
    J.cur = i;
    H$.tl.textContent = `Stop ${s.n} / 04 · ${s.country}`; H$.line.textContent = s.line; H$.notes.textContent = s.notes;
    H$.stamp.innerHTML = stampSVG(s, 'js' + s.id);
    H$.dots.forEach((d, k) => d.classList.toggle('on', k <= i));
    STOPS.forEach((o, k) => { const v = vids[o.id]; if (k === i || k === i + 1) { if (v.preload !== 'auto') v.preload = 'auto'; } if (k === i) v.play().catch(() => {}); else v.pause(); });
  }
  // the counter travels from the last stop to this one, so the numbers themselves tell the route
  const nav = ease(seg(p, .02, .28)), prev = STOPS[i - 1];
  const sLon = o => o.ew === 'W' ? -o.lon : o.lon;
  const lat = lerp(prev ? prev.lat : 0, s.lat, nav), lon = lerp(prev ? sLon(prev) : 0, sLon(s), nav);
  H$.coord.textContent = `${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'} ${Math.abs(lon).toFixed(2)}°${lon < 0 ? 'W' : 'E'}`;
  H$.label.textContent = nav < 1 ? 'Arriving' : `${s.name[0] + s.name.slice(1).toLowerCase()} · ${s.variety} · ${s.process.split(',')[0]}`;
  const col = st.open > .5 ? '#F1E9DA' : s.ink;
  const hudCol = st.out > .6 ? (i === 3 ? '#F1E9DA' : STOPS[i + 1].ink) : col;
  H$.hud.style.color = hudCol; jTone = hudCol;
  H$.story.style.opacity = ease(seg(p, .52, .6)) * (1 - seg(p, .86, .92));
  const sp = ease(seg(p, .8, .87));
  H$.stamp.style.opacity = sp * (1 - seg(p, .93, .98));
  H$.stamp.style.transform = `scale(${lerp(1.6, 1, sp)}) rotate(${lerp(-26, -10, sp)}deg)`;
  H$.hud.style.opacity = 1;
}
function jFrame(now, dt) {
  const r = J.sec.getBoundingClientRect();
  if (r.bottom < -50 || r.top > innerHeight + 50) { if (J.cur !== -1) { STOPS.forEach(o => vids[o.id].pause()); J.cur = -1; } return; }
  J.target = clamp(-r.top / (r.height - innerHeight));
  J.smooth += (J.target - J.smooth) * (reduce || lenis ? 1 : 1 - Math.exp(-dt * 6));   // Lenis already smooths: no second lag
  if (Math.abs(J.target - J.smooth) > .2) J.smooth = J.target;          // jumped (skip link)
  const [i, p] = jLocal();
  const st = drawStop(i, p, now); jBeansFrame(i, p, dt); jHud(i, p, st);
}

/* ---------------- THE ROUTE: passport ---------------- */
function buildPassport() {
  $('#pStamps').innerHTML = STOPS.map((s, i) => `<div class="pstamp" style="--rot:${[-8, 6, -4, 9][i]}deg">${stampSVG(s, 'ps' + s.id)}<span class="mono">${s.name[0] + s.name.slice(1).toLowerCase()} · ${s.country}</span></div>`).join('');
  // the route as a circle made of beans: ET → YE → ID → PA → back to ET
  const R = 150, cx = 200, cy = 200, ang = [-90, 0, 90, 180];
  let beans = '';
  for (let k = 0; k < 40; k++) {
    const a = (-90 + k * 9) * Math.PI / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), rot = k * 9 + 90 + (k % 2 ? 12 : -12);
    beans += `<image class="cb" href="assets/beans/bean-0${(k % 8) + 1}.png" x="-9" y="-11" width="18" height="22" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})" style="opacity:0;transition:opacity .4s ${(k * .045).toFixed(2)}s"/>`;
  }
  const pts = STOPS.map((s, i) => {
    const a = ang[i] * Math.PI / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), lx = cx + (R + 34) * Math.cos(a), ly = cy + (R + 34) * Math.sin(a);
    const anchor = i === 1 ? 'start' : i === 3 ? 'end' : 'middle';
    return `<circle cx="${x}" cy="${y}" r="9" fill="#F1E9DA" stroke="#A0471F" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="3.5" fill="#A0471F"/><text x="${lx}" y="${ly + (i === 0 ? -4 : i === 2 ? 14 : 4)}" text-anchor="${anchor}">${s.n} ${s.name}</text>`;
  }).join('');
  $('#pCircle').innerHTML = `<svg viewBox="-70 -10 540 420" role="img" aria-label="The route is a circle: Harar, Haraz, Sumatra, Boquete, and back to Ethiopia"><circle class="trail" cx="${cx}" cy="${cy}" r="${R}"/>${beans}${pts}<text x="200" y="196" text-anchor="middle" class="big">ET → ET</text><text x="200" y="222" text-anchor="middle">The route closes</text><text x="200" y="240" text-anchor="middle">where it began</text></svg>`;
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting) return; o.disconnect();
    $$('.pstamp').forEach((p, i) => setTimeout(() => p.classList.add('in'), 250 + i * 420));
    $$('#pCircle .cb').forEach(b => b.style.opacity = 1);
  }), { threshold: .3 }).observe($('#passport'));
}

/* ---------------- THE SHELF: the big pour into the four bags ---------------- */
const SH = { sec: $('#shelf'), img: $('#shelfImg'), cv: $('#pour'), beans: [], rest: [], W: 0, H: 0, acc: [0, 0, 0, 0], tagsShown: false };
const BAGS = [.2575, .411, .57, .731];                          // bag centers, as a share of the photo width
const BAG_TOP = .405, BAG_HALF = .064, SHELF_Y = .792;          // as a share of the photo height / width
function shResize() { const d = DPR(), r = SH.cv.getBoundingClientRect(); SH.W = Math.round(r.width * d); SH.H = Math.round(r.height * d); SH.cv.width = SH.W; SH.cv.height = SH.H; placeTags(); }
function photoBox() {   // where the photo really sits (object-fit: cover; object-position 50% 70%), in canvas px
  const d = DPR(), cr = SH.cv.getBoundingClientRect(), r = SH.img.getBoundingClientRect(), iw = 2400, ih = 1345;
  const k = Math.max(r.width / iw, r.height / ih), dw = iw * k, dh = ih * k;
  const x = r.left - cr.left + (r.width - dw) * .5, y = r.top - cr.top + (r.height - dh) * .7;
  return { x: x * d, y: y * d, w: dw * d, h: dh * d, css: { x, y, w: dw, h: dh } };
}
function placeTags() {
  const b = photoBox().css;
  $$('#tags .tag').forEach((t, i) => { t.style.left = b.x + BAGS[i] * b.w + 'px'; t.style.top = b.y + .82 * b.h + 'px'; });
}
function buildTags() {
  $('#tags').innerHTML = STOPS.map(s => `<a class="tag" href="#card-${s.id}" aria-label="${s.name}, ${s.country}, $${s.price}"><span><em>${s.n} · </em>$${s.price}</span></a>`).join('');
  placeTags();
}
function shFrame(now, dt) {
  const r = SH.sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const sp = clamp(-r.top / (r.height - innerHeight));
  const c = SH.cv.getContext('2d'), W = SH.W, H = SH.H, d = DPR(), box = photoBox();
  const pour = reduce ? 0 : seg(sp, .08, .2) * (1 - seg(sp, .66, .78));
  const top = box.y + BAG_TOP * box.h, shelfY = box.y + SHELF_Y * box.h, half = BAG_HALF * box.w, g = 2600 * d;
  const k0 = Math.max(16 * d, box.w * .0085);
  // spawn: four streams, one over each bag
  for (let b = 0; b < 4; b++) {
    SH.acc[b] += pour * dt * (W / d < 700 ? 80 : 150);
    while (SH.acc[b] >= 1) {
      SH.acc[b]--;
      const bx = box.x + BAGS[b] * box.w, miss = Math.random() < .09;
      SH.beans.push({ bag: b, x: bx + gauss() * half * (miss ? .9 : .22), y: -k0 * 2 - Math.random() * 60 * d, vx: gauss() * 12 * d, vy: (380 + Math.random() * 300) * d, a: Math.random() * 6.3, va: (Math.random() - .5) * 9, s: Math.floor(Math.random() * SPR.length), k: k0 * (.85 + Math.random() * .4), bounced: false });
    }
  }
  const idle = !SH.beans.length && !(SH.fg && SH.fg.length) && pour === 0;
  if (idle && SH.idleDrawn === SH.rest.length && !(sp < .05 && SH.rest.length)) { tagsToggle(sp); return; }
  SH.idleDrawn = idle ? SH.rest.length : -1;
  c.clearRect(0, 0, W, H);
  for (let n = SH.beans.length - 1; n >= 0; n--) {
    const b = SH.beans[n], bx = box.x + BAGS[b.bag] * box.w;
    b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    if (!b.bounced && b.y >= top && Math.abs(b.x - bx) < half * .86) { SH.beans.splice(n, 1); continue; }   // into the bag
    if (b.y >= shelfY - b.k * .3) {
      if (!b.bounced) { b.bounced = true; b.y = shelfY - b.k * .3; b.vy *= -.28; b.vx = (b.x < bx ? -1 : 1) * (40 + Math.random() * 80) * d; b.va *= .4; }
      else { SH.beans.splice(n, 1); if (SH.rest.length < 90) SH.rest.push({ x: b.x, y: shelfY - b.k * .28 + Math.random() * b.k * .25, a: b.a, s: b.s, k: b.k }); continue; }
    }
    if (b.y > H + 100) { SH.beans.splice(n, 1); continue; }
    drawBean(c, b.s, b.x, b.y, b.k, b.a, 1, 'c', [-.15, .18, .3]);
  }
  for (const b of SH.rest) drawBean(c, b.s, b.x, b.y, b.k, b.a, 1, 'c', [-.25, .12, .5]);
  // a few beans right in front of the camera, out of focus: the pour is happening here, in the room
  SH.fgAcc = (SH.fgAcc || 0) + pour * dt * 5;
  SH.fg = SH.fg || [];
  while (SH.fgAcc >= 1) { SH.fgAcc--; SH.fg.push({ x: Math.random() * W, y: -140 * d, vy: (900 + Math.random() * 500) * d, a: Math.random() * 6.3, va: (Math.random() - .5) * 3, s: Math.floor(Math.random() * SPR.length), k: (70 + Math.random() * 70) * d }); }
  for (let n = SH.fg.length - 1; n >= 0; n--) { const b = SH.fg[n]; b.y += b.vy * dt; b.a += b.va * dt; if (b.y > H + 200 * d) { SH.fg.splice(n, 1); continue; } drawBean(c, b.s, b.x, b.y, b.k, b.a, .95, 'b6'); }
  if (sp < .05 && SH.rest.length) { SH.rest.length = 0; SH.idleDrawn = -1; }   // scrolled back up: the shelf is clean again
  tagsToggle(sp);
}
function tagsToggle(sp) {
  const show = sp > .62;
  if (show !== SH.tagsShown) { SH.tagsShown = show; $$('#tags .tag').forEach((t, i) => setTimeout(() => t.classList.toggle('in', show), show ? i * 120 : 0)); }
}

/* ---------------- SHOP: cards + cart ---------------- */
function buildCards() {
  $('#cards').innerHTML = STOPS.map(s => `
  <article class="card rv" id="card-${s.id}">
    <div class="ph"><span class="pop" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => `<img src="assets/beans/bean-0${k}.png" alt="" style="--dx:${(k - 3.5) * 26}px;--dy:${-60 - (k % 3) * 26}px;--rz:${(k % 2 ? 1 : -1) * (120 + k * 30)}deg;--dl:${k * 35}ms">`).join('')}</span><span class="fr"><img class="bag" style="--cx:${{ harar: '49%', haraz: '50.5%', sumatra: '50.5%', boquete: '49.5%' }[s.id]}" src="assets/shelf/bag-${s.id}.jpg" alt="${s.name[0] + s.name.slice(1).toLowerCase()} coffee bag, ${s.country}" width="800" height="1000" loading="lazy"></span><div class="mini">${stampSVG(s, 'cs' + s.id)}</div></div>
    <div class="meta mono"><span>Stop ${s.n}</span><span>${s.country}</span></div>
    <h3 class="disp">${s.name}</h3>
    <p class="notes">${s.notes}</p>
    <div class="scale"><span>Body</span><span class="dots">${[1, 2, 3].map(k => `<i class="${k <= s.body ? 'on' : ''}"></i>`).join('')}</span><span>Acidity</span><span class="dots">${[1, 2, 3].map(k => `<i class="${k <= s.acid ? 'on' : ''}"></i>`).join('')}</span></div>
    <fieldset class="grinds"><legend>Grind</legend>${GRINDS.map((g, k) => `<label><input type="radio" name="g-${s.id}" value="${g}" ${k === 0 ? 'checked' : ''}><span>${g}</span></label>`).join('')}</fieldset>
    <div class="buy"><span class="price"><small>250g</small>$${s.price}</span><button class="btn" data-add="${s.id}">Add to cart <span class="arr">→</span></button></div>
  </article>`).join('');
}
const CART_KEY = 'detour-cart';
let cart = []; try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { cart = []; }
const itemInfo = id => { const s = STOPS.find(o => o.id === id); return s ? { name: s.name[0] + s.name.slice(1).toLowerCase(), price: s.price, img: `assets/shelf/bag-${s.id}.jpg` } : GEAR[id]; };
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} renderCart(); }
function renderCart() {
  const n = cart.reduce((a, c) => a + c.q, 0), sum = cart.reduce((a, c) => a + c.q * itemInfo(c.id).price, 0);
  $('#cartCount').textContent = n;
  $('#cartItems').innerHTML = cart.length ? cart.map((c, i) => { const it = itemInfo(c.id); return `<div class="it">${it.img ? `<img src="${it.img}" alt="">` : '<span></span>'}<div><div class="nm">${it.name}</div><div class="sub">${c.g ? c.g : 'Gear'}</div><div class="qty"><button data-q="${i}" data-d="-1" aria-label="One less ${it.name}">−</button><span>${c.q}</span><button data-q="${i}" data-d="1" aria-label="One more ${it.name}">+</button></div></div><span class="pr">$${it.price * c.q}</span></div>`; }).join('')
    : `<div class="empty"><p>Your cart is empty.</p><a class="btn" href="#shelf" data-close>Start the route <span class="arr">→</span></a></div>`;
  $('#cartSum').textContent = '$' + sum;
  $('#cartShip').textContent = sum >= 60 ? 'Shipping is free.' : sum > 0 ? `$${60 - sum} more for free shipping · $6 below $60` : 'Free shipping over $60';
  $('#cartNote').textContent = '';
}
let lastFocus = null;
function drawer(open) {
  $('#drawer').classList.toggle('on', open); $('#scrim').classList.toggle('on', open); $('#drawer').setAttribute('aria-hidden', !open);
  if (open) { lastFocus = document.activeElement; setTimeout(() => $('#cartX').focus(), 50); } else if (lastFocus) lastFocus.focus();
}
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) {
    const id = add.dataset.add, card = add.closest('.card'), g = card ? $('input:checked', card).value : '';
    const found = cart.find(c => c.id === id && c.g === g); if (found) found.q++; else cart.push({ id, g, q: 1 });
    saveCart(); const cb = $('#cartBtn'); cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); drawer(true); return;
  }
  const q = e.target.closest('[data-q]');
  if (q) { const c = cart[+q.dataset.q]; c.q += +q.dataset.d; if (c.q <= 0) cart.splice(+q.dataset.q, 1); saveCart(); return; }
  if (e.target.closest('[data-close]')) drawer(false);
});
$('#cartBtn').addEventListener('click', () => drawer(true));
$('#cartX').addEventListener('click', () => drawer(false));
$('#scrim').addEventListener('click', () => drawer(false));
$('#checkout').addEventListener('click', () => { $('#cartNote').textContent = cart.length ? 'Payment isn’t active in this store. Your order details are saved, and nothing has been charged.' : 'Add a coffee first.'; });
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#drawer').classList.contains('on')) drawer(false); if (mnav.classList.contains('open')) menu(false); } });

/* ---------------- GRIND helper: a dial and the grounds it makes ---------------- */
const METHODS = [['Espresso', 'fine', 'Fine', -60], ['Moka', 'fine-medium', 'Fine-medium', -30], ['Pour-over', 'medium', 'Medium', 0], ['French press', 'coarse', 'Coarse', 30], ['Grinding at home', 'whole beans', 'Whole beans', 60]];
const grounds = { cv: $('#grounds'), parts: [], t: 0, from: [] };
function buildGrind() {
  $('#methods').innerHTML = METHODS.map((m, i) => `<button type="button" aria-pressed="${i === 0}" data-m="${i}">${m[0]}</button>`).join('');
  $('#ticks').innerHTML = METHODS.map(m => `<span style="--t:${m[3]}deg">${m[2]}</span>`).join('');
  $('#methods').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMethod(+b.dataset.m); });
  setMethod(0, true);
}
function setMethod(i, first) {
  const m = METHODS[i];
  $$('#methods button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $$('#ticks span').forEach((s, k) => s.classList.toggle('on', k === i));
  $('#gMethod').textContent = m[0] === 'Grinding at home' ? 'my own grinder' : m[0].toLowerCase();
  $('#gGrind').textContent = m[1];
  $('#needle').style.setProperty('--a', m[3] + 'deg');
  // grounds: particle size from the grind
  const sizes = [1.1, 1.8, 2.8, 4.6, 0], count = [1500, 900, 520, 260, 18];
  grounds.from = grounds.parts.map(p => ({ ...p }));
  grounds.parts = Array.from({ length: count[i] }, () => { const r = Math.sqrt(Math.random()) * .46, a = Math.random() * 6.283; return { x: .5 + Math.cos(a) * r, y: .5 + Math.sin(a) * r, s: i === 4 ? 0 : sizes[i] * (.6 + Math.random() * .8), c: Math.random(), bean: i === 4 ? Math.floor(Math.random() * 8) : -1, a: Math.random() * 6.3 }; });
  grounds.t = first || reduce ? 1 : 0;
}
function groundsFrame(dt) {
  const c = grounds.cv, r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const d = DPR(), W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (c.width !== W) { c.width = W; c.height = H; }
  if (grounds.t >= 1 && grounds.drawn) return;
  grounds.t = Math.min(1, grounds.t + dt * 1.6);
  const x = c.getContext('2d'), e = easeOut(grounds.t);
  x.clearRect(0, 0, W, H);
  const bgr = x.createRadialGradient(W * .4, H * .35, 0, W * .5, H * .5, W * .55); bgr.addColorStop(0, '#F6EFE2'); bgr.addColorStop(1, '#E2D3B8');
  x.fillStyle = bgr; x.beginPath(); x.arc(W / 2, H / 2, W / 2, 0, 6.283); x.fill();
  if (grounds.t < 1) { x.globalAlpha = 1 - e; for (const p of grounds.from) dot(x, p, W, H, d); }
  x.globalAlpha = e; for (const p of grounds.parts) dot(x, p, W, H, d, (1 - e) * .08);
  x.globalAlpha = 1; grounds.drawn = grounds.t >= 1;
}
function dot(x, p, W, H, d, lift = 0) {
  if (p.bean >= 0) { drawBean(x, p.bean, p.x * W, (p.y - lift) * H, W * .13, p.a, 1, 'c', [-.12, .16, .35]); return; }
  x.fillStyle = p.c < .5 ? '#5a3219' : p.c < .85 ? '#7a4826' : '#3a1f0e';
  x.beginPath(); x.ellipse(p.x * W, (p.y - lift) * H, p.s * d, p.s * d * .78, p.c * 3, 0, 6.283); x.fill();
}

/* ---------------- NEXT STOP: the boarding pass tears ---------------- */
$('#nextForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#email').value.trim(), msg = $('#nextMsg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg.textContent = 'That email looks incomplete. Check it and try again.'; $('#email').focus(); return; }
  try { localStorage.setItem('detour-next', '1'); } catch (er) {}
  $('#ticket').classList.add('torn'); msg.textContent = 'You’re on the list. We’ll write when stop 05 opens.';
});

/* ---------------- reveal on scroll ---------------- */
const rvObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
const watchReveal = () => $$('.rv:not(.in)').forEach(el => rvObs.observe(el));

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (lenis) lenis.raf(now);
  const k = 1 - Math.exp(-dt * 4); PT.ex += (PT.nx - PT.ex) * k; PT.ey += (PT.ny - PT.ey) * k;
  heroFrame(now, dt); beanFrame(); jFrame(now, dt); shFrame(now, dt); groundsFrame(dt); headerTone(); hoverFrame(dt);
  requestAnimationFrame(frame);
}
function resizeAll() { heroBuild(); jResize(); shResize(); beanLines(); cacheSections(); }

/* ---------------- HOVER: cursor, magnets, tilt ---------------- */
const cur = { el: null, x: 0, y: 0, s: 1, label: '' };
if (finePointer && !reduce) {
  cur.el = document.createElement('div'); cur.el.className = 'cursor'; cur.el.innerHTML = '<i></i><span></span>'; document.body.appendChild(cur.el);
  document.documentElement.classList.add('has-cursor');
}
function hoverFrame(dt) {
  // hero lines drift against the pointer, the bean close-up leans toward it
  if (!reduce) {
    $('#hero .h-top').style.transform = `translate(${PT.ex * -10}px,${PT.ey * -6}px)`;
    $('#hero .h-bot').style.transform = `translate(${PT.ex * 12}px,${PT.ey * 8}px)`;
    bigBean.style.setProperty('--mx', PT.ex * 14 + 'px'); bigBean.style.setProperty('--my', PT.ey * 10 + 'px'); bigBean.style.setProperty('--mr', PT.ex * 8 + 'deg');
  }
  if (!cur.el) return;
  const k = 1 - Math.exp(-dt * 18);
  cur.x += (PT.x - cur.x) * k; cur.y += (PT.y - cur.y) * k;
  const t = document.elementFromPoint(PT.x, PT.y);
  const hot = t && t.closest('a,button,label,summary,input,[data-cursor]');
  const zone = t && t.closest('[data-cursor]');
  const label = hot && hot.dataset && hot.dataset.cursor ? hot.dataset.cursor : (!hot && zone ? zone.dataset.cursor : '');
  cur.el.classList.toggle('hot', !!hot && !label); cur.el.classList.toggle('lab', !!label);
  if (label !== cur.label) { cur.label = label; $('span', cur.el).textContent = label; }
  cur.el.style.transform = `translate(${cur.x}px,${cur.y}px)`;
  cur.el.style.setProperty('--c', hdr.style.getPropertyValue('--tone') || '#173A34');
}
/* magnetic buttons: they lean toward the pointer */
if (finePointer && !reduce) {
  document.addEventListener('pointermove', e => {
    for (const b of $$('.btn, .cartb, .tag span, .methods button')) {
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * .9;
      if (d < R) { const f = (1 - d / R) * .32; b.style.transform = `translate(${dx * f}px,${dy * f}px)`; b.dataset.mag = 1; }
      else if (b.dataset.mag) { b.style.transform = ''; delete b.dataset.mag; }
    }
  }, { passive: true });
  // cards: the bag tilts toward the pointer
  document.addEventListener('pointermove', e => {
    const ph = e.target.closest && e.target.closest('.card .ph, .gitem .vis'); if (!ph) return;
    const r = ph.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    ph.style.setProperty('--tx', (x * 10).toFixed(2) + 'deg'); ph.style.setProperty('--ty', (-y * 8).toFixed(2) + 'deg');
  }, { passive: true });
  document.addEventListener('pointerout', e => { const ph = e.target.closest && e.target.closest('.card .ph, .gitem .vis'); if (ph && !ph.contains(e.relatedTarget)) { ph.style.setProperty('--tx', '0deg'); ph.style.setProperty('--ty', '0deg'); } });
}
/* the big footer word: each letter lifts on its own */
function buildFooterWord() {
  const sym = $('#logo'), ps = $$('path', sym), svg = $('.foot .huge');
  const groups = [[0], [1], [2], [3, 6], [4], [5]];
  svg.setAttribute('viewBox', '12 26 494 90');
  svg.innerHTML = groups.map(g => `<g class="L">${g.map(i => `<path d="${ps[i].getAttribute('d')}"/>`).join('')}</g>`).join('');
}
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resizeAll, 120); });

/* ---------------- boot ---------------- */
(async () => {
  requestAnimationFrame(loaderFrame);
  const t0 = performance.now(); let done = 0;
  // the loader waits only for what the first screen needs: the bean photos and the fonts (never more than a few seconds)
  const tick = p => p.finally(() => { done++; loader.progress = done / 2; });
  const timeout = ms => new Promise(r => setTimeout(r, ms));
  const fontP = Promise.race([Promise.all([document.fonts.load('100px Parmyo'), document.fonts.load('500 12px "DM Mono"'), document.fonts.load('400 16px "Instrument Sans"')]).catch(() => {}), timeout(5000)]);
  await Promise.all([tick(loadSprites().catch(() => {})), tick(fontP)]);
  buildPassport(); buildCards(); buildTags(); buildGrind(); renderCart(); watchReveal(); buildFooterWord();
  resizeAll();
  const wait = Math.max(0, (reduce ? 300 : 1900) - (performance.now() - t0));
  setTimeout(() => {
    loader.done = true; loader.el.classList.add('done');
    document.documentElement.classList.remove('loading'); document.documentElement.classList.add('ready');
    hero.t0 = performance.now(); last = hero.t0; requestAnimationFrame(frame);
    if (lenis) lenis.start();
    cacheSections(); setTimeout(cacheSections, 1500);
    setTimeout(() => loader.el.remove(), 1300);
    // everything else loads behind the hero, in the order the visitor will meet it
    (async () => { for (const s of STOPS) await buildStop(s).catch(() => {}); })();
    setTimeout(() => { vids.harar.preload = 'auto'; vids.harar.load(); }, 1200);
    if (location.hash && location.hash.length > 1) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }
  }, wait);
  window.__detour = { J, SH, hero, STOPS, show: p => { const r = J.sec; scrollTo(0, r.offsetTop + (r.offsetHeight - innerHeight) * p); } };
})();
})();
