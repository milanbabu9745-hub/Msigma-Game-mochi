'use strict';
// ===== Mochi – The Little Companion =====
const W = 320, H = 180, LW = 2620, FEED_Y = 40;
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const K = '#000', WH = '#fff', G1 = '#d6d6d6', G2 = '#8c8c8c';

// ---------- Mochi sprite: body never changes, only the face ----------
const BODY = [
  '.....kkk..kkk.....', '.....kwwkkwwk.....', '......kwkkwk......', '.......kkkk.......',
  '........kk........', '......kkkkkk......', '....kkwwwwwwkk....', '...kwwwwwwwwwwk...',
  '..kwwwwwwwwwwwwk..', '..kwwwwwwwwwwwwk..', '.kwwwwwwwwwwwwwwk.', '.kwwwwwwwwwwwwwwk.',
  'kkwwwwwwwwwwwwwwkk', 'kwkwwwwwwwwwwwwkwk', '.kkwwwwwwwwwwwwkk.', '..kggwwwwwwwwggk..',
  '...kkkkkkkkkkkk...'];
const bodyCv = document.createElement('canvas'); bodyCv.width = 18; bodyCv.height = 17;
{ const b = bodyCv.getContext('2d');
  BODY.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { b.fillStyle = c === 'k' ? K : c === 'w' ? WH : G1; b.fillRect(x, y, 1, 1); } })); }
const FACE = {
  neutral: [[5,9,2,2],[11,9,2,2],[8,12,2,1]],
  happy: [[5,10,1,1],[6,9,1,1],[7,10,1,1],[11,10,1,1],[12,9,1,1],[13,10,1,1],[7,12,4,1],[8,13,2,1]],
  sad: [[5,10,2,2],[11,10,2,2],[4,9,1,1],[13,9,1,1],[8,13,2,1],[7,14,1,1],[10,14,1,1]],
  surprised: [[5,8,2,3],[11,8,2,3],[8,12,2,1],[7,13,1,1],[10,13,1,1],[8,14,2,1]],
  angry: [[4,8,2,1],[6,9,1,1],[12,8,2,1],[11,9,1,1],[5,10,2,1],[11,10,2,1],[8,12,2,1],[7,13,1,1],[10,13,1,1]],
  eatO: [[5,10,1,1],[6,9,1,1],[7,10,1,1],[11,10,1,1],[12,9,1,1],[13,10,1,1],[7,12,4,2]],
  eatC: [[5,10,1,1],[6,9,1,1],[7,10,1,1],[11,10,1,1],[12,9,1,1],[13,10,1,1],[8,12,2,1]]
};
const IND = { happy: '♪', sad: '~', surprised: '!?', angry: '#' };
// x,y = hitbox top-left (14x14). o: emo, sx, sy, step, bob, eat, t, ox
function drawMochi(c, x, y, o) {
  c.save(); c.translate(Math.round(x + 7 + (o.ox || 0)), Math.round(y + 14)); c.scale(o.sx || 1, o.sy || 1); c.translate(-9, -19);
  const s = o.step || 0, bob = o.bob || 0;
  c.fillStyle = K; c.fillRect(4, 17 - (s > 0 ? 1 : 0), 3, 2); c.fillRect(11, 17 - (s < 0 ? 1 : 0), 3, 2);
  c.drawImage(bodyCv, 0, bob); c.translate(0, bob);
  c.fillStyle = G1; c.fillRect(3, 11, 2, 1); c.fillRect(13, 11, 2, 1);
  const f = o.eat ? (Math.floor(o.t * 8) % 2 ? FACE.eatO : FACE.eatC) : (FACE[o.emo] || FACE.neutral);
  c.fillStyle = K; f.forEach(r => c.fillRect(r[0], r[1], r[2], r[3]));
  if (o.emo === 'sad' && !o.eat) { c.fillStyle = G2; c.fillRect(13, 11, 1, 2); }
  const ind = !o.eat && IND[o.emo];
  if (ind) { c.fillStyle = K; c.font = 'bold 7px monospace'; c.fillText(ind, o.emo === 'sad' ? -6 : 17, 6); }
  c.restore();
}

// ---------- Level ----------
const PL = [[0,160,440,20],[150,130,40,8],[210,100,40,8],[270,70,40,8],[330,40,56,8],[480,160,380,20],[560,128,40,8],[660,118,50,8],
  [920,160,210,20],[1150,135,40,8],[1220,110,40,8],[1290,135,40,8],[1360,160,340,20],[1470,40,60,8],[1610,118,50,8],
  [1730,140,32,8],[1800,118,32,8],[1870,96,32,8],[1940,118,32,8],[2010,140,32,8],[2070,160,550,20],
  [2300,128,40,8],[2360,96,40,8],[2420,66,40,8],[2480,38,60,8]];
const SPIKES = [[620,152,24,8],[1560,152,32,8],[2180,152,24,8],[2240,152,24,8]];
const SPRINGS = [[1420,152]];
const BOWLS = [[352,40],[1494,40],[2504,38]];
const CHIPS0 = [[680,100],[1630,100],[1881,78]];
const AREAS = [0, 900, 1720], CPS = [[30,140],[930,140],[1660,140]];
const GOAL = [2590,112,16,48];

// ---------- State ----------
let state = 'menu', t = 0, cam = 0, P, seeds, chips, hunger, area, cp, emo, emoT, manT, parts, toastMsg, toastT, bannerT, hungryWarned, time, runTick;
const keys = {}; let spaceRun = false, mx = -99, my = -99, hover = false;
function reset() {
  P = { x: 30, y: 140, vx: 0, vy: 0, on: false, face: 1, coy: 0, jb: 0, sq: 0, anim: 0, eat: 0, hurt: 0, feedCd: 0, sur: 0 };
  seeds = []; PL.forEach(p => { for (let x = p[0] + 16; x < p[0] + p[2] - 8; x += 60) seeds.push({ x, y: p[1] - 12, got: false }); });
  chips = CHIPS0.map(c => ({ x: c[0], y: c[1], got: false }));
  hunger = 100; area = 0; cp = CPS[0]; cam = 0; emo = 'neutral'; emoT = 0; manT = 0; parts = [];
  toastMsg = ''; toastT = 0; bannerT = 2; hungryWarned = false; time = 0; runTick = 0; spaceRun = false;
  updateHud(); markBtns();
}

// ---------- Emotion system ----------
function emote(e, d, force) {
  if (manT > 0 && !force) return;
  if (force) manT = 0;
  emo = e; emoT = d; if (e === 'surprised') P.sur = .25; markBtns();
}
function manual(e) { emo = e; manT = 5; emoT = 0; if (e === 'surprised') P.sur = .25; snd(660, .08, 'triangle'); markBtns(); }
function markBtns() { document.querySelectorAll('[data-emo]').forEach(b => b.classList.toggle('on', manT > 0 && b.dataset.emo === emo)); }

// ---------- Sound (Web Audio, no files needed) ----------
let AC = null, muted = false;
function snd(f, d = .1, type = 'square', f2) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
    g.gain.setValueAtTime(.05, n); g.gain.exponentialRampToValueAtTime(.001, n + d);
    o.connect(g).connect(AC.destination); o.start(n); o.stop(n + d);
  } catch (e) { /* audio unavailable */ }
}
const tune = a => a.forEach((f, i) => setTimeout(() => snd(f, .12), i * 90));

// ---------- Helpers ----------
const over = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const hitPl = () => PL.find(p => over(P.x, P.y, 14, 14, p[0], p[1], p[2], p[3]));
function puff(x, y, type, n, sp = 40) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp, life: .6 + Math.random() * .4, type }); }
function toast(m, d = 2.5) { toastMsg = m; toastT = d; }
function superHappy() { emote('happy', 2.5, true); if (P.on) P.vy = -150; puff(P.x + 7, P.y, 'heart', 6, 50); tune([660, 880, 1100]); }
function interact() { emote('happy', 1.2); puff(P.x + 7, P.y - 4, 'heart', 2); snd(880, .1, 'triangle'); }
function updateHud() {
  $('lvl').textContent = `Area ${area + 1} of 3`;
  $('seeds').textContent = seeds.filter(s => s.got).length;
  $('chips').textContent = chips.filter(c => c.got).length;
  $('hunger').style.width = Math.max(0, hunger) + '%';
}

// ---------- Update ----------
function update(dt) {
  t += dt; time += dt;
  const L = keys.a || keys.arrowleft, R = keys.d || keys.arrowright;
  let dir = (R ? 1 : 0) - (L ? 1 : 0);
  if (spaceRun && !dir) dir = P.face;
  const running = spaceRun || keys.shift;
  if (dir) P.face = dir;
  if (P.eat > 0) { P.eat -= dt; dir = 0; if (P.eat <= 0) emote('happy', 1.5, true); }
  P.vx += (dir * (running ? 140 : 80) - P.vx) * Math.min(1, dt * (P.on ? 14 : 6));
  P.jb -= dt; P.coy -= dt; P.hurt -= dt; P.feedCd -= dt; P.sur -= dt; P.sq *= Math.pow(.002, dt);
  if (P.jb > 0 && P.coy > 0 && P.eat <= 0) { P.vy = -265; P.jb = 0; P.coy = 0; P.sq = -.2; snd(520, .1, 'square', 820); }
  P.vy = Math.min(P.vy + 760 * dt, 380);
  if (P.vy < 0 && !(keys.w || keys.arrowup) && P.hurt <= 0) P.vy += 900 * dt;
  // move X then Y with platform collision
  P.x += P.vx * dt; let p = hitPl();
  if (p) { P.x = P.vx > 0 ? p[0] - 14 : p[0] + p[2]; P.vx = 0; }
  P.x = Math.max(0, Math.min(LW - 14, P.x));
  const wasOn = P.on; P.on = false; P.y += P.vy * dt; p = hitPl();
  if (p) {
    if (P.vy > 0) { P.y = p[1] - 14; P.on = true; P.coy = .1; if (!wasOn && P.vy > 150) { P.sq = .25; snd(140, .08, 'triangle'); puff(P.x + 7, P.y + 14, 'dust', 4, 25); } }
    else P.y = p[1] + p[3];
    P.vy = 0;
  }
  // walking / running animation + dust
  if (P.on && Math.abs(P.vx) > 10) { P.anim += dt * Math.abs(P.vx) / 8; if (running && (runTick -= dt) < 0) { runTick = .14; snd(200, .03, 'square'); puff(P.x + 7 - P.face * 6, P.y + 14, 'dust', 1, 15); } }
  // hazards
  for (const s of SPIKES) if (P.hurt <= 0 && over(P.x + 2, P.y + 4, 10, 10, s[0], s[1] + 2, s[2], s[3])) {
    P.hurt = 1; P.vy = -230; P.vx = -P.face * 160; emote('angry', 1.6); snd(90, .25, 'sawtooth', 50); toast('Ouch! Spikes make Mochi angry');
  }
  for (const s of SPRINGS) if (P.vy >= 0 && over(P.x, P.y, 14, 14, s[0], s[1] - 2, 16, 10)) {
    P.vy = -430; P.y = s[1] - 16; emote('surprised', 1.3); snd(300, .25, 'triangle', 900);
  }
  if (P.y > H + 30) { // fell into a pit: setback
    P.x = cp[0]; P.y = cp[1]; P.vx = P.vy = 0; emote('sad', 2); snd(400, .4, 'triangle', 120); toast('Mochi fell... try again from the checkpoint');
  }
  // feeding: reach the top of the window
  if (P.y < FEED_Y && P.feedCd <= 0 && P.eat <= 0) {
    P.eat = 1.4; P.feedCd = 4; hunger = 100; hungryWarned = false;
    puff(P.x + 7, P.y + 10, 'crumb', 10, 30); tune([520, 660, 520, 780]); toast('Yum! Mochi is eating');
  }
  hunger -= dt * 2.2;
  if (hunger <= 0 && !hungryWarned) { hungryWarned = true; emote('sad', 2.5); toast('Mochi is hungry! Take him to the top of the window', 3.5); }
  // collectibles
  for (const s of seeds) if (!s.got && over(P.x, P.y, 14, 14, s.x - 3, s.y - 3, 6, 6)) { s.got = true; snd(990, .06); puff(s.x, s.y, 'spark', 3, 30); }
  for (const c of chips) if (!c.got && over(P.x, P.y, 14, 14, c.x - 5, c.y - 5, 10, 10)) {
    c.got = true; emote('happy', 2); tune([780, 990, 1320]); puff(c.x, c.y, 'spark', 10, 60); toast('A special chip! Mochi loves it');
  }
  // areas & checkpoints
  const a = AREAS.reduce((n, x, i) => P.x >= x ? i : n, 0);
  if (a > area) { area = a; cp = CPS[a]; bannerT = 2; emote('surprised', 1.2); tune([440, 660]); }
  if (over(P.x, P.y, 14, 14, GOAL[0], GOAL[1], GOAL[2], GOAL[3])) win();
  // emotion timers
  if (manT > 0) { manT -= dt; if (manT <= 0) { emo = hunger <= 0 ? 'sad' : 'neutral'; markBtns(); } }
  else if (emoT > 0) { emoT -= dt; if (emoT <= 0) emo = hunger <= 0 ? 'sad' : 'neutral'; }
  // particles, camera, hover
  parts = parts.filter(q => (q.life -= dt) > 0);
  parts.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.type === 'heart' ? -20 : 120) * dt; });
  cam += (P.x - 130 - cam) * Math.min(1, dt * 5); cam = Math.max(0, Math.min(LW - W, cam));
  toastT -= dt; bannerT -= dt;
  hover = over(mx + cam, my, 1, 1, P.x - 3, P.y - 6, 20, 22);
  cv.style.cursor = hover ? 'pointer' : 'default';
}

// ---------- Render ----------
function render() {
  ctx.fillStyle = WH; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = G1; // parallax hills
  for (let x = 0; x < W; x += 2) { const h = 26 + 16 * Math.sin((x + cam * .3) * .02) + 8 * Math.sin((x + cam * .3) * .053); ctx.fillRect(x, H - 30 - h, 2, h + 30); }
  for (let i = 0; i < 8; i++) { const x = ((i * 170 - cam * .5) % 1360 + 1360) % 1360 - 60; cloud(x, 52 + (i % 3) * 14); }
  // feed zone at the top of the window
  const hungry = hunger < 40 && Math.floor(t * 3) % 2;
  ctx.fillStyle = hungry ? K : G2;
  for (let x = 0; x < W; x += 8) ctx.fillRect(x, FEED_Y, 4, 1);
  ctx.font = 'bold 7px monospace'; ctx.fillText(hungry ? '▲ Mochi is hungry: feed zone ▲' : 'feed zone', 4, FEED_Y - 3);
  ctx.save(); ctx.translate(-Math.round(cam), 0);
  for (const p of PL) if (p[0] + p[2] > cam && p[0] < cam + W) plat(p);
  ctx.fillStyle = K;
  for (const s of SPIKES) for (let x = s[0]; x < s[0] + s[2]; x += 8) { ctx.beginPath(); ctx.moveTo(x, s[1] + 8); ctx.lineTo(x + 4, s[1]); ctx.lineTo(x + 8, s[1] + 8); ctx.fill(); }
  for (const s of SPRINGS) { ctx.fillRect(s[0], s[1] + 6, 16, 2); ctx.fillRect(s[0] + 2, s[1], 12, 2); for (let i = 0; i < 3; i++) ctx.fillRect(s[0] + 4 + (i % 2) * 6, s[1] + 2 + i, 2, 1); }
  for (const b of BOWLS) { ctx.fillStyle = K; ctx.fillRect(b[0] - 7, b[1] - 6, 14, 6); ctx.fillStyle = WH; ctx.fillRect(b[0] - 6, b[1] - 6, 12, 4); ctx.fillStyle = G2; ctx.fillRect(b[0] - 5, b[1] - 8, 10, 2); }
  for (const s of seeds) if (!s.got) { const y = s.y + Math.round(Math.sin(t * 4 + s.x) * 1); ctx.fillStyle = K; ctx.fillRect(s.x - 1, y - 1, 3, 3); ctx.fillRect(s.x + 1, y - 3, 2, 1); ctx.fillRect(s.x - 2, y - 3, 2, 1); }
  for (const c of chips) if (!c.got) { const y = c.y + Math.round(Math.sin(t * 3) * 2); ctx.fillStyle = K; ctx.fillRect(c.x - 5, y - 5, 10, 10); ctx.fillStyle = G2; ctx.fillRect(c.x - 3, y - 3, 6, 6); ctx.fillStyle = K; for (let i = -3; i < 4; i += 3) { ctx.fillRect(c.x + i, y - 7, 1, 2); ctx.fillRect(c.x + i, y + 5, 1, 2); } }
  ctx.fillStyle = K; ctx.fillRect(GOAL[0], GOAL[1], 2, 48); ctx.fillRect(GOAL[0] + 2, GOAL[1], 14, 8); ctx.fillStyle = WH; ctx.fillRect(GOAL[0] + 4, GOAL[1] + 2, 10, 4);
  // Mochi
  if (!(P.hurt > 0 && Math.floor(t * 20) % 2)) {
    let sx = 1 + P.sq, sy = 1 - P.sq, bob = 0, step = 0, ox = 0;
    if (!P.on) { if (P.vy < 0) { sx *= .92; sy *= 1.1; } else { sx *= .96; sy *= 1.05; } }
    else if (Math.abs(P.vx) > 10) { step = Math.sin(P.anim) > 0 ? 1 : -1; bob = step > 0 ? 1 : 0; }
    else bob = Math.sin(t * 3) > .7 ? 1 : 0; // idle breathing
    if (emo === 'happy' && P.on && !P.eat) bob = Math.floor(t * 6) % 2;
    if (emo === 'sad') sy *= .94;
    if (P.sur > 0) sy *= 1.1;
    if (emo === 'angry') ox = Math.floor(t * 24) % 2 ? .5 : -.5;
    drawMochi(ctx, P.x, P.y, { emo, sx, sy, bob, step, ox, eat: P.eat > 0, t });
    if (hover && state === 'play') { ctx.fillStyle = K; ctx.font = 'bold 6px monospace'; ctx.fillText('space: run', P.x - 8, P.y - 9); }
  }
  for (const q of parts) {
    ctx.fillStyle = q.type === 'dust' ? G1 : q.type === 'crumb' ? G2 : K;
    if (q.type === 'heart') { ctx.font = '8px monospace'; ctx.fillText('♥', q.x, q.y); } else ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
  }
  ctx.restore();
  ctx.fillStyle = K; ctx.font = 'bold 10px monospace';
  if (bannerT > 0 && state === 'play') ctx.fillText(['Area 1: Sprout Meadow', 'Area 2: Spring Hills', 'Area 3: Chip Valley'][area], 90, 24);
  if (toastT > 0) { ctx.font = 'bold 8px monospace'; const w = ctx.measureText(toastMsg).width; ctx.fillStyle = WH; ctx.fillRect(160 - w / 2 - 4, 164, w + 8, 12); ctx.fillStyle = K; ctx.fillText(toastMsg, 160 - w / 2, 173); }
}
function plat(p) {
  ctx.fillStyle = K; ctx.fillRect(p[0], p[1], p[2], p[3]);
  ctx.fillStyle = WH; ctx.fillRect(p[0] + 1, p[1] + 1, p[2] - 2, p[3] - 1);
  ctx.fillStyle = G1;
  for (let x = p[0] + 2; x < p[0] + p[2] - 2; x += 2) ctx.fillRect(x, p[1] + 1 + (x % 4 ? 1 : 0), 1, 1);
  if (p[3] > 8) for (let y = p[1] + 6; y < p[1] + p[3]; y += 6) for (let x = p[0] + ((y / 6) % 2) * 6; x < p[0] + p[2]; x += 12) ctx.fillRect(x, y, 8, 1);
}
function cloud(x, y) { ctx.fillStyle = K; ctx.fillRect(x + 2, y, 20, 1); ctx.fillRect(x, y + 1, 2, 5); ctx.fillRect(x + 22, y + 1, 2, 5); ctx.fillRect(x + 2, y + 6, 20, 1); ctx.fillStyle = WH; ctx.fillRect(x + 2, y + 1, 20, 5); }

// ---------- Screens ----------
function show(id) { document.querySelectorAll('.ov').forEach(o => o.classList.toggle('show', o.id === id)); }
function petCanvas(id, e) { const c = $(id).getContext('2d'); c.clearRect(0, 0, 40, 28); drawMochi(c, 13, 9, { emo: e }); }
function start() { reset(); state = 'play'; show(null); }
function win() {
  state = 'win'; emo = 'happy'; manT = 0;
  $('winTxt').textContent = `Seeds ${seeds.filter(s => s.got).length} of ${seeds.length}, chips ${chips.filter(c => c.got).length} of 3, time ${Math.round(time)} s`;
  petCanvas('winMochi', 'happy'); show('win'); tune([520, 660, 780, 1040]);
}
function togglePause() {
  if (state === 'play') { state = 'pause'; show('pause'); }
  else if (state === 'pause') { state = 'play'; show(null); }
}
function setMute(m) { muted = m; document.querySelectorAll('[data-act=sound]').forEach(b => b.textContent = muted ? 'Sound off' : 'Sound on'); }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; b.blur();
  if (b.dataset.emo) { if (state === 'play') manual(b.dataset.emo); return; }
  ({ play: start, restart: start, resume: togglePause, pause: togglePause,
     help: () => show('help'), credits: () => show('credits'), back: () => show('menu'),
     menu: () => { state = 'menu'; reset(); show('menu'); }, sound: () => setMute(!muted) }[b.dataset.act] || (() => {}))();
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (k === 'escape') return togglePause();
  if (state !== 'play') return;
  if (!keys[k]) {
    if (k === 'w' || k === 'arrowup') P.jb = .12;
    if (k === ' ') { if (hover) { spaceRun = true; snd(330, .08, 'square', 660); } else toast('Put the cursor on Mochi, then press Space to run'); }
    if (k === 'e') interact();
  }
  keys[k] = true;
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ') spaceRun = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; spaceRun = false; });
cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; });
cv.addEventListener('mouseleave', () => { mx = my = -99; });
cv.addEventListener('dblclick', e => { e.preventDefault(); if (state === 'play' && hover) superHappy(); });

// ---------- Loop (requestAnimationFrame + delta time, physics sub-steps) ----------
let last = 0;
function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  if (state === 'play') { const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) update(dt / n); updateHud(); }
  else if (state === 'menu') { t += dt; }
  render(); requestAnimationFrame(loop);
}
ctx.imageSmoothingEnabled = false;
reset(); petCanvas('menuMochi', 'happy'); requestAnimationFrame(loop);

// ---------- Touch controls (phones and tablets) ----------
document.querySelectorAll('[data-key]').forEach(b => {
  const send = type => dispatchEvent(new KeyboardEvent(type, { key: b.dataset.key }));
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('on'); send('keydown'); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { if (b.classList.contains('on')) { b.classList.remove('on'); send('keyup'); } }));
});
let lastTap = 0;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || state !== 'play') return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (!over(x + cam, y, 1, 1, P.x - 6, P.y - 9, 26, 28)) return;
  if (e.timeStamp - lastTap < 400) { superHappy(); lastTap = 0; } else lastTap = e.timeStamp;
});
