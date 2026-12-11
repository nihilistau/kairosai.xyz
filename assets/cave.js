// Out of the cave: an HTML-in-Canvas experiment for kairosai.xyz (cave.html).
{
const cv = document.getElementById('cave');
const ctx = cv.getContext('2d');
const cardsBox = document.getElementById('cards');
const cards = [...document.querySelectorAll('.card')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// gear shapes for the Clockwork Dark silhouette
function gear(r, teeth) {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.22;
    d += (i ? 'L' : 'M') + (Math.cos(a0) * rr).toFixed(1) + ' ' + (Math.sin(a0) * rr).toFixed(1) +
      'L' + (Math.cos(a1) * rr).toFixed(1) + ' ' + (Math.sin(a1) * rr).toFixed(1);
  }
  return `<path d="${d}Z"/><circle r="${(r * .32).toFixed(1)}" fill="#1a0f0a"/>`;
}
document.getElementById('g1').innerHTML = gear(44, 12);
document.getElementById('g2').innerHTML = gear(26, 8);

// --- mode detection: live HTML-in-canvas, or a CSS fallback ---
function supportsDrawable() {
  const c = document.createElement('canvas');
  c.setAttribute('content', 'drawable');
  return c.content === 'drawable' || typeof c.getContext('2d').drawElementImage === 'function';
}
let live = supportsDrawable();
const modeEl = document.getElementById('mode');
function enterLive() {
  cv.setAttribute('content', 'drawable');
  cv.setAttribute('layoutsubtree', '');
  cards.forEach(c => { c.setAttribute('drawable', ''); cv.appendChild(c); });
  modeEl.textContent = 'Live: the shadows are real HTML drawn into the canvas (HTML-in-Canvas).';
}
function enterFallback() {
  live = false;
  domCard = -1;
  cards.forEach(c => { c.removeAttribute('drawable'); c.style.filter = ''; cardsBox.appendChild(c); });
  modeEl.textContent = 'Preview mode: your browser has no HTML-in-Canvas yet, so these shadows are CSS. In Chrome 157+ they are the real panels drawn live into the scene.';
  requestAnimationFrame(loop);
}

// --- scene state ---
let W = 0, H = 0, dpr = 1, rock = null;
let focus = -1, fp = 0, outside = false, domCard = -1;
const parts = [];
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const cw = W < 640 ? W * 0.36 : Math.max(160, Math.min(250, W * 0.21));
  document.documentElement.style.setProperty('--cw', cw + 'px');
  rock = makeRock();
  if (live && cv.requestPaint) cv.requestPaint();
}
function makeRock() {
  const o = document.createElement('canvas');
  o.width = Math.round(W * dpr / 2); o.height = Math.round(H * dpr / 2);
  const g = o.getContext('2d'), w = o.width, h = o.height;
  g.fillStyle = '#3b2617'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 4 + Math.random() * w * 0.05;
    const l = 14 + Math.random() * 22;
    g.fillStyle = `hsla(${22 + Math.random() * 14},${30 + Math.random() * 20}%,${l}%,.07)`;
    g.beginPath(); g.ellipse(x, y, r * (1 + Math.random()), r, Math.random() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(10,5,3,.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    let x = Math.random() * w, y = Math.random() * h * 0.8;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (Math.random() - .5) * w * .05; y += Math.random() * h * .04; g.lineTo(x, y); }
    g.stroke();
  }
  const fl = g.createLinearGradient(0, h * .72, 0, h);
  fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = fl; g.fillRect(0, 0, w, h);
  return o;
}
function flick(t, k = 0) {
  if (reduce) return 0.92;
  return 0.86 + 0.07 * Math.sin(t * 7.3 + k) + 0.04 * Math.sin(t * 13.7 + k * 2) + 0.03 * Math.sin(t * 23.1 + k * 3);
}
function wallPos(i) {
  if (W < 640) return [[W * .27, H * .5], [W * .73, H * .5], [W * .5, H * .7]][i];
  return [W * (0.2 + 0.3 * i), H * 0.56];
}

// --- drawing ---
function drawScene(t) {
  const fx = W / 2, fy = H - Math.min(118, H * 0.16), f = flick(t);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(rock, 0, 0, W, H);
  // darkness, lifted by the fire
  const r = Math.max(W, H) * 0.95 * f;
  const dark = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
  dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(.45, 'rgba(6,3,2,.35)'); dark.addColorStop(1, 'rgba(6,3,2,.94)');
  ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const warm = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * .8);
  warm.addColorStop(0, `rgba(255,120,40,${.22 * f})`); warm.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return { fx, fy };
}
function cardPose(i, t, fx) {
  const el = cards[i], w = el.offsetWidth || parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')) || 230, h = el.offsetHeight || w * 1.25;
  const [x, y] = wallPos(i), f = flick(t, i * 1.7);
  const s = (W < 640 ? 1.0 : 1.15) + (f - 0.86) * 0.9, sway = (x - fx) * 0.05 * (f - 0.8) * 4, skew = (x - fx) / W * 0.35;
  let p = i === focus ? fp : 0;
  const ts = Math.min(1.15, (W * 0.88) / w, (H * 0.66) / h);
  const ease = p * p * (3 - 2 * p);
  return {
    el, w, h,
    x: x + sway + (W / 2 - x - sway) * ease, y: y + (H * 0.47 - y) * ease,
    s: s + (ts - s) * ease, skew: skew * (1 - ease), sy: 1.08 - 0.08 * ease,
    bright: ease, blur: (1 - ease) * (reduce ? 3 : 4 + 3 * (1 - f)),
    alpha: focus >= 0 && i !== focus ? 0.22 : 0.78 + 0.22 * ease
  };
}
function drawFire(t, fx, fy) {
  const n = reduce ? 40 : 150;
  while (parts.length < n) parts.push({ x: fx + (Math.random() - .5) * 60, y: fy, vx: (Math.random() - .5) * .4, vy: -(.8 + Math.random() * 1.6), life: 0, max: 40 + Math.random() * 50, sz: 10 + Math.random() * 18 });
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#140a05';
  ctx.save(); ctx.translate(fx, fy + 12);
  ctx.rotate(.18); ctx.fillRect(-70, -8, 140, 16); ctx.rotate(-.36); ctx.fillRect(-70, -8, 140, 16);
  ctx.restore();
  const eg = ctx.createRadialGradient(fx, fy + 6, 0, fx, fy + 6, 90);
  eg.addColorStop(0, `rgba(255,150,50,${.55 * flick(t, 4)})`); eg.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = eg; ctx.fillRect(fx - 100, fy - 90, 200, 140);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life++; p.x += p.vx + Math.sin(t * 3 + p.y * .05) * .35; p.y += p.vy; p.vy *= .995;
    const k = p.life / p.max;
    if (k >= 1) { parts.splice(i, 1); continue; }
    const r = p.sz * (1 - k * .7), a = (1 - k) * .55;
    const hue = 48 - k * 38;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `hsla(${hue},100%,${70 - k * 25}%,${a})`); g.addColorStop(1, `hsla(${hue},100%,40%,0)`);
    ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.font = '600 11px Figtree, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255,170,90,${.35 + .25 * flick(t, 9)})`;
  ctx.fillText('RTX 2060 · 12 GB', fx, fy + 40);
}

// live mode: draw the real HTML panels into the canvas inside the paint event
let errors = 0;
function paintLive() {
  const t = performance.now() / 1000;
  stepFocus();
  const { fx, fy } = drawScene(t);
  if (focus < 0 && domCard >= 0 && fp < 0.03) toCanvas(domCard);
  const order = [0, 1, 2].filter(i => i !== domCard);
  const drawCard = i => {
      const q = cardPose(i, t, fx);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(q.x, q.y);
      ctx.transform(q.s, 0, q.skew * q.s, q.s * q.sy, 0, 0);
      ctx.globalAlpha = q.alpha;
      ctx.filter = `brightness(${q.bright}) blur(${q.blur.toFixed(1)}px)`;
      const m = ctx.drawElementImage(q.el, -q.w / 2, -q.h / 2);
      if (m && typeof m.toString === 'function' && !cv.updateElementGeometry) q.el.style.transform = m.toString();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  };
  let bad = 0;
  if (!outside) order.forEach(i => { try { drawCard(i); } catch (e) { bad++; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; } });
  drawFire(t, fx, fy);
  if (domCard >= 0) poseDom(domCard, t, fx);
  errors = bad ? errors + 1 : 0;
  if (errors > 90) { enterFallback(); return; }
  if (cv.requestPaint) cv.requestPaint(); else requestAnimationFrame(() => cv.requestPaint && cv.requestPaint());
}

// fallback mode: same poses, applied to the DOM panels with CSS
function loop() {
  if (live) return;
  const t = performance.now() / 1000;
  stepFocus();
  const { fx, fy } = drawScene(t);
  drawFire(t, fx, fy);
  for (let i = 0; i < cards.length; i++) poseDom(i, t, fx);
  requestAnimationFrame(loop);
}
function poseDom(i, t, fx) {
  const q = cardPose(i, t, fx), sk = Math.atan(q.skew) * 180 / Math.PI;
  q.el.style.transform = `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - q.h / 2).toFixed(1)}px) skewX(${sk.toFixed(2)}deg) scale(${q.s.toFixed(3)},${(q.s * q.sy).toFixed(3)})`;
  q.el.style.filter = q.bright > .995 ? 'none' : `brightness(${q.bright.toFixed(3)}) blur(${q.blur.toFixed(1)}px)`;
  q.el.style.opacity = outside ? 0 : q.alpha.toFixed(3);
}
// In live mode the lit panel leaves the canvas and is shown as the real page, so its text is sharp.
function toDom(i) { const el = cards[i]; el.removeAttribute('drawable'); cardsBox.appendChild(el); domCard = i; }
function toCanvas(i) { const el = cards[i]; el.style.transform = el.style.filter = el.style.opacity = ''; el.setAttribute('drawable', ''); cv.appendChild(el); domCard = -1; }

let last = performance.now();
function stepFocus() {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  const target = focus >= 0 ? 1 : 0;
  fp += (target - fp) * Math.min(1, dt * (reduce ? 30 : 3.2));
  if (focus >= 0 && fp > .985) fp = 1;
}

// --- interaction ---
const back = document.getElementById('back'), hint = document.getElementById('hint'), lead = document.getElementById('lead');
function setFocus(i) {
  if (live && i >= 0) { if (domCard >= 0 && domCard !== i) toCanvas(domCard); toDom(i); }
  focus = i;
  cards.forEach((c, k) => { c.classList.toggle('lit', k === i); c.setAttribute('aria-expanded', k === i); });
  back.style.display = i >= 0 ? 'block' : 'none';
  hint.style.display = i >= 0 ? 'none' : 'flex';
  lead.style.opacity = i >= 0 ? 0 : 1;
}
cards.forEach((c, i) => {
  c.addEventListener('click', e => { if (focus !== i) { e.preventDefault(); setFocus(i); } });
  c.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && focus !== i) { e.preventDefault(); setFocus(i); } });
});
back.addEventListener('click', () => setFocus(-1));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (focus >= 0) setFocus(-1); else if (outside) goIn(); } });
const day = document.getElementById('day');
document.getElementById('out').addEventListener('click', () => { setFocus(-1); outside = true; day.classList.add('on'); day.setAttribute('aria-hidden', 'false'); });
function goIn() { outside = false; day.classList.remove('on'); day.setAttribute('aria-hidden', 'true'); }
document.getElementById('in').addEventListener('click', goIn);

addEventListener('resize', resize);
if (live) {
  enterLive();
  cv.addEventListener('paint', paintLive);
  resize();
  if (cv.requestPaint) cv.requestPaint(); else enterFallback();
  setTimeout(() => { if (live && errors > 0) enterFallback(); }, 2500);
} else {
  resize();
  enterFallback();
}
}
