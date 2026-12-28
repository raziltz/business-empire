// 장면: 거리, 일터, 공원, 흥정 손님, 내 방, 세계지도, 땅 지도
import * as THREE from './three.min.js';
import { TILT, SIN, COS } from './view.js';
import { Build, U, rnd, keep, drop, group, atV, board, putBoard, sign, fx, fxMat, fxQuad, dot, lampLight, human, walk, car } from './kit.js';
import { house, gadgets, awnings, tree, lamp, backdrop, isPalm } from './town.js';
const { PI, sin, cos, abs, max, min, round, floor, random } = Math;
const SHIRT = ['#e0524f', '#2483ad', '#39966a', '#fbc36b', '#7a2f7c', '#eef3ff', '#f49ac1'], HAIR = ['#3b2a2a', '#6b4636', '#1b1736', '#9c6b47', '#5f5aa6'];
export const seasonOf = day => floor(((floor(day / 30) % 12) + 10) % 12 / 3);
const ease = u => { u = min(1, max(0, u)) - 1; return u * u * (2.7 * u + 1.7) + 1; };

// 튀어 오르는 동전, 꽃잎, 폭죽
class Sparks {
  constructor(n) { this.g = new THREE.Group(); this.a = []; this.free = []; for (let i = 0; i < n; i++) { const m = keep('coin', b => b.tube(0, 0, 0, 5, 1.8, '#fbc36b', 2, PI / 2).tube(0, 0, 0, 2.6, 2.2, '#f58a5b', 2, PI / 2)); m.visible = false; m.castShadow = false; this.g.add(m); this.free.push(m); } }
  pop(x, y, z, big) { const m = this.free.pop(); if (!m) return; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(big ? 1.35 : 1); this.a.push({ m, vx: (random() - .5) * 90, vy: 60 + random() * 70, vz: 8 + random() * 26, t: 0, s: 6 + random() * 9 }); }
  step(dt) {
    this.a = this.a.filter(p => {
      p.t += dt; p.vy -= 260 * dt; const q = p.m.position; q.x += p.vx * dt; q.y += p.vy * dt; q.z += p.vz * dt; p.m.rotation.y += p.s * dt;
      if (q.y < 2 && p.vy < 0) { q.y = 2; p.vy *= -.45; p.vx *= .6; p.vz *= .4; }
      if (p.t < 1.15) return true; p.m.visible = false; this.free.push(p.m); return false;
    });
  }
}
const petalMat = [new THREE.MeshBasicMaterial({ color: '#f49ac1' }), null, new THREE.MeshBasicMaterial({ color: '#f58a5b' }), new THREE.MeshBasicMaterial({ color: '#eef3ff' })];

// ============================================================ 거리
const WANT = [['.xxxx.', 'xxxxxx', 'x.xx.x', 'xxxxxx', 'xx..xx'], ['xxxxx.', 'xxxxxx', 'xxxx.x', 'xxxxxx', '.xxx..'], ['.xxx..', 'xxxxx.', 'xxxxx.', '.xxxx.', '....xx'], ['..xxxx', '..x..x', '..x..x', 'xxx.xx', 'xx..xx'], ['..xx..', '..xx..', 'xxxxxx', '..xx..', '..xx..']];
const SHOPC = ['#2483ad', '#9c6b47', '#f58a5b', '#c2559f', '#39966a'];
const bubble = (w, called) => board('want' + w + called, 12, 13, x => {
  x.fillStyle = '#1b1736'; x.fillRect(0, 0, 12, 11); x.fillRect(5, 11, 2, 2); x.fillStyle = '#eef3ff'; x.fillRect(1, 1, 10, 9);
  if (called) { x.fillStyle = '#e0524f'; x.fillRect(5, 2, 2, 4); x.fillRect(5, 7, 2, 2); return; }
  x.fillStyle = SHOPC[w]; WANT[w].forEach((r, j) => [...r].forEach((c, i) => c === 'x' && x.fillRect(3 + i, 3 + j, 1, 1)));
});
const flash = fxMat('#fbe39a', 0);
export class Street {
  constructor() {
    const g = this.g = new THREE.Group();
    const b = new Build();
    b.box(0, -160, -40, 620, 160, 108, '#8389cf').box(0, -160, 14.6, 620, 160.6, 1.6, '#b3bde8').box(0, -170, 40, 620, 168, 50, '#443a7c').box(0, -160, 66, 620, 160, 6, '#8389cf');
    for (let i = -16; i < 17; i++) b.box(i * 18, .02, 3, .9, .2, 22, '#5f5aa6');
    for (let i = -10; i < 11; i++) b.box(i * 28, -2, 40, 13, .3, 2, '#fdeba8');
    this.road = b.mesh(false); g.add(this.road);
    this.snow = new Build().box(0, .1, -20, 620, 1.2, 66, '#eef3ff').mesh(false); g.add(this.snow);
    this.car = [car('#e0524f'), car('#fbc36b'), car('#2483ad')]; this.car.forEach(c => { c.position.set(400, -2, 30); g.add(c); });
    this.far = [car('#39966a'), car('#c2559f')]; this.far.forEach(c => { c.position.set(400, -2, 52); c.rotation.y = PI; g.add(c); });
    this.sp = new Sparks(46); g.add(this.sp.g);
    this.petals = new THREE.Group(); this.pt = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(dot, petalMat[0]); m.layers.set(1); this.petals.add(m); this.pt.push([m, random() * 190, random(), 7 + random() * 6]); } g.add(this.petals);
    this.rays = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = fx(fxQuad, flash, 0, 0, 0, 5, 300); m.rotation.z = i * PI / 9; this.rays.add(m); } this.rays.position.set(0, 50, -60); g.add(this.rays);
    this.ppl = []; this.key = this.bkey = ''; this.pulse = this.burst = 0; this.taps = this.fulls = null; this.fill = 0; this.cam = 0; this.crowd = 0;
    this.ev = { truck: car('', 'truck'), limo: car('', 'limo'), dove: this.doves(), ufo: this.saucer() };
    this.star = new Build(-.4); for (let i = 0; i < 5; i++) { const a = i * PI * .4; this.star.add(PYR, -sin(a) * 4.4, cos(a) * 4.4, -2, 8, 12.5, 2, '#a8324a', 2, a); } for (let i = 0; i < 5; i++) { const a = i * PI * .4; this.star.add(PYR, -sin(a) * 4, cos(a) * 4, 0, 5, 9, 4, '#fdeba8', 2, a); } this.star = this.star.ball(0, 0, 0, 7, 7, 5, '#fbc36b', 2).mesh(false); this.star.visible = false; g.add(this.star); this.lift = 0; this.hurt = 0;
    for (const k in this.ev) { this.ev[k].visible = false; g.add(this.ev[k]); }
  }
  saucer() {
    const b = new Build(-.25); b.ball(0, 0, 0, 58, 13, 34, '#8389cf').ball(0, 6, 0, 26, 20, 20, '#a6ecec', .8).ball(0, -4, 0, 36, 7, 22, '#443a7c').ball(-4, 8, 6, 6, 7, 6, '#7cc576', 1).ball(5, 8, 6, 6, 7, 6, '#7cc576', 1);
    for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; b.ball(cos(a) * 25, 0, sin(a) * 15, 5, 4, 5, i & 1 ? '#fbc36b' : '#f49ac1', 2); }
    const g = group(b.mesh()), m = fxMat('#7fd6c0', .3), c = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-12, 0, 0, 12, 0, 0, 40, -150, 0, -12, 0, 0, 40, -150, 0, -40, -150, 0], 3)); c.userData.keep = true; g.userData.beam = fx(c, m, 0, -5, 4); g.add(g.userData.beam); return g;
  }
  doves() { const g = new THREE.Group(); g.userData.b = []; for (let i = 0; i < 6; i++) { const m = keep('dove', b => { b.em = -.3; b.ball(0, 0, 0, 9, 7, 6, '#eef3ff').ball(4, 4, 0, 5, 5, 5, '#b3bde8').box(7, 3, 0, 2, 1.4, 1.4, '#f58a5b').box(-5, 0, 0, 4, 1.4, 4, '#b3bde8').box(6, -3, 0, 5, 4, .8, '#fdeba8'); }), w = [1, -1].map(s => { const a = keep('wing' + s, b => b.box(-.5, 0, s * 4, 5, 1.2, 8, '#b3bde8', -.3)); m.add(a); return a; }); g.add(m); g.userData.b.push([m, w]); } return g; }
  build(s, vh) {
    const bk = s.id + '|' + s.season + '|' + s.seed;
    if (bk !== this.bkey) {
      this.bkey = bk; if (this.bg) drop(this.bg); if (this.deco) drop(this.deco);
      this.g.add(this.bg = backdrop(s.id, s.seed));
      const d = this.deco = new THREE.Group(), palm = isPalm(s.id);
      for (const x of [-70, 66, -126, 122]) { const t = tree(s.season, palm); t.position.set(x, 0, 5); d.add(t); }
      for (const x of [-52, 46, -104, 98]) { const l = lamp(); l.position.set(x, 0, 12); d.add(l); }
      const b = keep('bench', b => b.box(0, 4, 0, 18, 1.6, 6, '#c99a6b').box(0, 7, -3, 18, 5, 1.4, '#9c6b47').box(-7, 0, 0, 1.6, 4, 5, '#443a7c').box(7, 0, 0, 1.6, 4, 5, '#443a7c')); b.position.set(-88, 0, 8); d.add(b);
      const m = keep('mail', b => b.box(0, 0, 0, 8, 11, 7, '#e0524f').box(0, 11, 0, 9, 2.4, 8, '#a8324a').box(0, 8, 3.6, 5, 1.2, .8, '#1b1736')); m.position.set(82, 0, 9); d.add(m);
      this.g.add(d); this.snow.visible = s.season === 3; this.petals.visible = s.season !== 1; this.pt.forEach(p => { p[0].material = petalMat[s.season] || petalMat[0]; });
    }
    const key = [s.id, s.lv, s.mark, s.seed, s.shops, s.full, s.tools.map((v, i) => i === 2 ? floor(v / 5) + (v > 0) : i === 0 ? (v > 0) + (v > 9) : v > 0), vh].join();
    if (key === this.key) return;
    this.key = key; if (this.town) drop(this.town);
    const T = this.town = new THREE.Group(), H = house(s.lv, s.mark, s.seed, true), want = (vh - 24) * (s.lv >= 7 ? .97 : .42 + (s.lv + s.floor / 14) * .076);
    const k = min(1.7, max(.2, min((want - 8) / (H.h * COS + 10), 124 / H.w)));
    this.mine = group(H.g); this.mine.userData.ticks = H.g.userData.ticks;
    const gd = gadgets(s.tools, H.w, H.h, s.lv >= 7); this.mine.add(gd); this.gd = gd;
    this.mine.scale.setScalar(k); this.mine.position.z = -6; this.k = k; this.top = H.h * k; this.half = H.w * k / 2;
    T.add(this.mine);
    if (s.shops.length) { const a = awnings(s.shops, SHOPC); a.position.z = -4; T.add(a); }
    if (s.lv < 7) { const f = new Build(-.2); f.post(0, 0, 0, 1.6, 20, '#eef3ff'); this.pole = f.mesh(); this.flag = new Build(-.35).box(6.5, 0, 0, 12, 7.4, 1, '#e0524f').box(6, 2.6, .4, 5, 2, 1, '#fdeba8').mesh(); T.add(this.pole, this.flag); } else this.pole = this.flag = null;
    const r = rnd(s.seed + 77); // 이웃 건물: 동네가 찰수록 늘어난다
    let L = -this.half - 9, R = this.half + 9;
    for (let i = 0; i < 6; i++) { const left = i & 1, lv = 1 + floor(r() * 5), n = house(lv, 0, s.seed + i * 13, false), q = (.5 + r() * .14) * min(1, max(.42, (vh - 24) / 92)) * (s.lv >= 7 ? .72 : 1), w = n.w * q; if (i / 6 < s.full + .2) { n.g.scale.setScalar(q); n.g.position.set(left ? L - w / 2 : R + w / 2, 0, -22 - (i >> 1) * 4); T.add(n.g); } if (left) L -= w + 6; else R += w + 6; }
    this.dots = []; for (let i = 0; i < 10; i++) { const d = keep('floor' + (s.lv >= 7 || i < s.floor), b => s.lv >= 7 || i < s.floor ? b.box(0, 0, 0, 5, 3, 3, '#fbc36b', 2) : b.box(0, 0, 0, 5, 3, 3, '#443a7c')); d.position.set(-36 + i * 8, 0, 12); T.add(d); }
    this.g.add(T);
  }
  update(s, t, dt, vh, cols) {
    s.season = seasonOf(s.day);
    if (this.lvf !== undefined && s.lv * 20 + s.floor === this.lvf + 1) { this.pulse = 1.5; for (let i = 0; i < 8; i++) this.sp.pop((random() - .5) * this.half * 2, 4, 10); } this.lvf = s.lv * 20 + s.floor;
    const fk = s.lv + '/' + s.floor + s.seed; if (fk !== this.fk) { this.fk = fk; this.key = ''; }
    this.build(s, vh);
    if (this.taps !== null && s.taps > this.taps) { const n = min(4, s.taps - this.taps); this.pulse = 1; for (let i = 0; i < n + (s.crit ? 6 : 0); i++) this.sp.pop((random() - .5) * this.half * 1.6, this.top * (.25 + random() * .6), 6, s.crit); }
    if (this.fulls !== null && s.fulls > this.fulls) { this.burst = 1; for (let i = 0; i < 34; i++) this.sp.pop((random() - .5) * this.half * 1.8, this.top * (.4 + random() * .7), 4, true); }
    this.taps = s.taps; this.fulls = s.fulls;
    this.pulse = max(0, this.pulse - dt * 6); this.burst = max(0, this.burst - dt * 1.1);
    const q = this.pulse * this.pulse, hop = abs(sin(this.burst * PI * 3)) * this.burst * 9;
    const rise = s.since < 1.4 ? ease(s.since / 1.4) : 1;
    this.mine.scale.set(this.k * (1 + q * .055), this.k * (1 + s.floor * .016) * max(.03, rise) * (1 - q * .07 + this.burst * .05), this.k * (1 + q * .04)); 
    // UFO가 건물을 들어 올린다. 맞을수록 내려온다
    const up = s.ev?.k === 'ufo'; this.lift += ((up ? 9 + 15 * s.ufo : 0) - this.lift) * min(1, dt * (up ? 3 : 14)); if (this.ufo0 !== undefined && s.ufo < this.ufo0) this.hurt = 1; this.ufo0 = s.ufo; this.hurt = max(0, this.hurt - dt * 5);
    this.mine.position.y = hop + this.lift + (up ? sin(t * 5) * 1.2 : 0); this.mine.rotation.z = up ? sin(t * 3) * .05 : 0;
    this.star.visible = !!s.star; if (s.star) { this.sx = [s.star[0] * this.half * .8, this.top * s.star[1]]; this.star.position.set(this.sx[0], this.sx[1], 22); this.star.rotation.z = t * 2; this.star.scale.setScalar(1.75 + sin(t * 11) * .3); }
    this.fill += (s.fill - this.fill) * min(1, dt * 14); U.fill.value = this.burst > 0 ? 1.1 : this.fill; U.flash.value = this.burst > 0 ? (floor(this.burst * 14) % 2) * .8 : q * .35;
    const mt = this.mine.userData.ticks; for (const f of mt) f(t); for (const f of this.gd.userData.ticks) f(t);
    if (this.pole) { const y = this.top * this.mine.scale.y / this.k + hop; const fx0 = s.tools[3] ? -this.half * .3 : 0; this.pole.position.set(fx0, y - 2, -14); this.flag.position.set(fx0, y + 10, -14); this.flag.rotation.y = sin(t * 5) * .5; }
    flash.opacity = this.burst * .3 + (s.fever ? .1 + .05 * sin(t * 9) : 0); this.rays.rotation.z = t * .3; this.rays.position.y = this.top * .5;
    this.cam = this.shake = sin(t * .23) * 9 * (cols >= 170 ? 1 : .6); // 카메라가 천천히 좌우로 둘러본다
    this.bg.userData.tick(this.cam, t, vh - 20);
    this.car.concat(this.far).forEach(c => { c.visible = !s.ev || s.ev.k === 'dove' || s.ev.k === 'ufo'; }); // 트럭과 리무진을 가리지 않게
    this.car.forEach((c, i) => { c.position.x = ((t * 34 + i * 260) % 780) - 260; }); this.far.forEach((c, i) => { c.position.x = 260 - ((t * 27 + i * 330) % 660); });
    // 행인
    const want = s.walkers.length; while (this.ppl.length < want) this.ppl.push(null);
    this.ppl.forEach((p, i) => { if (i >= want && p) { drop(p.h); if (p.b) drop(p.b); this.ppl[i] = null; } }); this.ppl.length = want;
    s.walkers.forEach(([id, x, look, w, called, left], i) => {
      let p = this.ppl[i];
      if (!p || p.id !== id || p.called !== called) { if (p) { drop(p.h); if (p.b) drop(p.b); } const h = human({ shirt: SHIRT[look % 7], hair: HAIR[floor(look / 7) % 5], long: look % 3 === 0 ? 1 : 0 }); h.scale.setScalar(.64); const b = called || w >= 0 ? bubble(max(0, w), called) : null; this.g.add(h); if (b) this.g.add(b); p = this.ppl[i] = { id, h, b, called, x }; }
      p.x += (x - p.x) * min(1, dt * 12); const z = 6 + look % 3 * 2.4;
      p.h.position.set(p.x, .6, z); p.h.rotation.y = left ? -1.05 : 1.05; walk(p.h, t * (called ? 1.7 : 1) + look);
      if (p.b) putBoard(p.b, p.x, 19 - z * SIN + 8, z + 4);
    });
    // 지나가는 것
    for (const k in this.ev) this.ev[k].visible = s.ev?.k === k;
    this.evx = null;
    if (s.ev) {
      const e = this.ev[s.ev.k], u = s.ev.u; let x = 0;
      if (s.ev.k === 'truck') { x = -120 + u * 240; e.position.set(x, -2 + abs(sin(t * 12)) * .8, 27); if (floor(t * 9) !== this.dr) { this.dr = floor(t * 9); this.sp.pop(x - 14, 22, 27); } }
      else if (s.ev.k === 'limo') { x = u < .15 ? -140 + ease(u / .15) * 172 : u > .9 ? 32 + (u - .9) * 1300 : 32; e.position.set(x, -2, 25); }
      else if (s.ev.k === 'ufo') { const y = min(this.top * this.mine.scale.y / this.k + this.lift + 16, (vh - 30) / COS) + (u < .1 ? (1 - u / .1) * 90 : u > .93 ? (u - .93) * 1500 : 0); e.position.set(sin(t * 1.1) * 8 + (this.hurt > 0 ? sin(t * 70) * 5 * this.hurt : 0), y + sin(t * 2.6) * 2, 6); e.rotation.z = sin(t * 1.7) * .1 + this.hurt * .2; e.userData.beam.material.opacity = .22 + sin(t * 13) * .06; }
      else { x = sin(u * PI * 4) * 46; e.position.set(x, 0, 14); e.userData.b.forEach(([m, w], i) => { m.position.set(cos(t * 1.2 + i * 1.05) * 24, 44 + sin(t * 1.9 + i * 2) * 11 + i * 2, sin(i) * 5); m.rotation.y = i & 1 ? PI : 0; const f = sin(t * 17 + i) * .9; w[0].rotation.x = -f; w[1].rotation.x = f; }); }
      this.evx = s.ev.k === 'ufo' ? null : [x, s.ev.k === 'dove' ? 46 : 12];
    }
    this.sp.step(dt);
    if (this.petals.visible) this.pt.forEach(([m, x, u, v], i) => { const y = vh - ((t * v + u * vh) % vh); m.position.set(((x + t * 6 + sin(t + i) * 5) % 200) - 100 + this.cam, y / COS, 30); });
    return { ground: 21, x: this.cam };
  }
  // 누른 곳에 무엇이 있는지 (px, v는 도트)
  hit(px, v) {
    if (this.star.visible && Math.hypot(px - this.sx[0], v - this.sx[1] * COS + 22 * SIN) < 17) return 'star';
    if (this.evx) { const [x, y] = this.evx; if (abs(px - x) < 38 && abs(v - y) < (y > 30 ? 30 : 22)) return 'ev'; }
    let best = 'tap', bd = 13; this.ppl.forEach(p => { const d = abs(p.x - px); if (p && !p.called && d < bd && v < 32 && v > -10) { bd = d; best = 'w' + p.id; } }); return best;
  }
}

// ============================================================ 방 안 공통: 창문 구멍이 뚫린 벽
function wall(b, col, stripe, [wx, wy, ww, wh], frame, H = 150) {
  const L = -170, R = 170, z = -42;
  const p = (x0, x1, y0, y1) => { if (x1 > x0 && y1 > y0) b.box((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, 4, col); };
  p(L, wx - ww / 2, 0, H); p(wx + ww / 2, R, 0, H); p(wx - ww / 2, wx + ww / 2, 0, wy); p(wx - ww / 2, wx + ww / 2, wy + wh, H);
  for (let i = -14; i < 15; i++) { const x = i * 12; if (abs(x - wx) > ww / 2 + 2) b.box(x, 0, z + 2, 5, H, .5, stripe); }
  b.box(wx, wy - 3, z + 3, ww + 8, 3, 8, frame).box(wx, wy + wh, z + 2, ww + 8, 3, 5, frame).box(wx - ww / 2 - 2, wy, z + 2, 4, wh, 5, frame).box(wx + ww / 2 + 2, wy, z + 2, 4, wh, 5, frame);
}
function planks(b, c, c2, z1 = 60) { b.box(0, -80, (z1 - 42) / 2 - 1, 360, 80, z1 + 42, c); for (let i = -12; i < 13; i++) b.box(i * 14, -.1, (z1 - 42) / 2, .9, .3, z1 + 40, c2); }
const farView = (seed, v, n) => { const g = new THREE.Group(); g.add(backdrop('gangnam', seed)); g.userData.t = g.children[0].userData.tick; g.position.y = v; return g; };

// ============================================================ 일터
export class Office {
  constructor() {
    const g = this.g = new THREE.Group(), b = new Build(), W = [-46, 34, 52, 44];
    wall(b, '#b3bde8', '#a6ecec', W, '#eef3ff'); planks(b, '#c99a6b', '#9c6b47');
    b.box(0, 0, -39, 340, 5, 1.6, '#5f5aa6').box(-46, 34, -41, 2.4, 44, 3, '#eef3ff');
    // 책장과 화분, 정수기
    b.box(-86, 0, -32, 24, 62, 14, '#9c6b47'); for (let j = 0; j < 4; j++) { b.box(-86, 4 + j * 15, -25.6, 20, 11, 2, '#6b4636'); for (let i = 0; i < 5; i++) b.box(-94 + i * 4, 4 + j * 15, -24.6, 3.2, 8 + (i * 7 + j) % 3, 2, ['#e0524f', '#2483ad', '#39966a', '#fbc36b', '#c2559f'][(i + j * 2) % 5]); }
    b.post(24, 0, -28, 11, 10, '#e0524f').ball(24, 18, -28, 17, 18, 13, '#39966a').ball(20, 26, -27, 10, 11, 9, '#7cc576').ball(29, 25, -27, 9, 9, 9, '#1f6358');
    g.add(b.mesh());
    this.view = farView(12, -18); g.add(this.view);
    this.sign = putBoard(sign('성실 근면', '#a8324a', '#fdeba8'), 12, 71, -30); g.add(this.sign);
    // 벽시계
    g.add(new Build().tube(12, 42, -38, 15, 2, '#1b1736', 0, PI / 2).tube(12, 42, -37.4, 12.6, 2, '#eef3ff', 0, PI / 2).mesh()); this.hands = [6, 4].map(l => { const m = new Build().box(0, 0, 0, 1.4, l, 1, '#1b1736').mesh(false); m.position.set(12, 42, -35.6); g.add(m); return m; });
    // 문
    g.add(new Build().box(64, 0, -40, 38, 62, 6, '#6b4636').box(64, 0, -38, 30, 58, 4, '#1b1736').mesh());
    this.door = group(new Build().box(15, 0, 0, 30, 58, 2.6, '#c99a6b').box(15, 32, 1.4, 20, 18, 1, '#9c6b47').box(15, 7, 1.4, 20, 18, 1, '#9c6b47').ball(26, 28, 2.6, 4, 4, 4, '#fbc36b').mesh()); this.door.position.set(49, 0, -35); g.add(this.door);
    // 책상
    const d = new Build(); d.box(-14, 25, 14, 82, 4, 26, '#c99a6b').box(-50, 0, 14, 5, 25, 22, '#6b4636').box(22, 0, 14, 5, 25, 22, '#6b4636').box(-14, 8, 6, 72, 17, 2, '#9c6b47');
    d.box(-15, 29, 15, 24, 1.6, 12, '#443a7c').box(-15, 30, 20, 26, 15, 1.8, '#5f5aa6', 0, 0, .12).ball(-15, 38, 21.6, 4, 4, 1.4, '#eef3ff', 1).post(-44, 29, 16, 6.4, 8, '#e0524f').box(-40, 31, 16, 2, 4, 2, '#e0524f').box(-34, 29, 20, 12, .8, 9, '#fdeba8'); g.add(d.mesh());
    // 의자
    g.add(new Build().box(-15, 16, -14, 24, 34, 4, '#2c2456').box(-15, 16, -6, 22, 3, 16, '#443a7c').mesh());
    this.papers = new THREE.Group(); g.add(this.papers); this.np = -1; this.stamp = new Build(-.2).post(0, 0, 0, 9, 5, '#a8324a').post(0, 5, 0, 5, 9, '#6b4636').mesh(); this.stamp.position.set(12, 80, 16); g.add(this.stamp);
    this.steam = [0, 1].map(() => { const m = fx(dot, new THREE.MeshBasicMaterial({ color: '#eef3ff' }), 0, 0, 0, 1.6, 2.4, 1.6); g.add(m); return m; });
    this.sp = new Sparks(20); g.add(this.sp.g); this.taps = null; this.pulse = 0; this.done = null; this.slam = 0; this.open = 0;
    this.sweat = [0, 1, 2].map(() => { const m = new Build().ball(0, 0, 0, 2.6, 5, 2.6, '#4fc0d6', 2).mesh(false); g.add(m); return m; });
    this.bang = new Build().box(0, 5, 0, 5, 12, 5, '#e0524f', 2).box(0, 0, 0, 5, 3.6, 5, '#e0524f', 2).mesh(); g.add(this.bang);
  }
  update(s, t, dt) {
    const st = s.hot + '|'; if (st !== this.mk) { this.mk = st; if (this.me) drop(this.me); this.me = human({ shirt: '#eef3ff', hair: '#3b2a2a', tie: 1, red: s.hot ? 1 : 0 }); this.me.scale.setScalar(1.62); this.me.position.set(-15, 5, -2); this.g.add(this.me); }
    if (s.rank !== this.rk) { this.rk = s.rank; for (const k of ['boss', 'shade']) if (this[k]) drop(this[k]); this.boss = human({ shirt: '#443a7c', pants: '#1b1736', hair: '#8389cf', tie: 1, bald: s.rank % 2, angry: 1 }); this.boss.scale.setScalar(1.75); this.shade = human({ shirt: '#1b1736', pants: '#1b1736', hair: '#0d0b1e', skin: '#2c2456', angry: 1 }); this.shade.scale.setScalar(1.6); this.shade.position.set(64, 0, -36); this.g.add(this.boss, this.shade); }
    if (s.papers !== this.np) { this.np = s.papers; for (const c of [...this.papers.children]) drop(c); const b = new Build(); for (let i = 0; i <= s.papers; i++) b.box(12 + (i * 7 % 3) - 1, 29 + i * 1.7, 14, 14, 1.7, 11, i & 1 ? '#fdeba8' : '#eef3ff'); this.papers.add(b.mesh()); }
    if (this.taps !== null && s.taps > this.taps) { this.pulse = 1; if (s.boss === 2) this.sp.pop(-15 + random() * 20, 50, 10); }
    if (this.done !== null && s.done > this.done) { this.slam = 1; for (let i = 0; i < 14; i++) this.sp.pop(12 + random() * 12, 46, 14); }
    this.taps = s.taps; this.done = s.done; this.pulse = max(0, this.pulse - dt * 5); this.slam = max(0, this.slam - dt * 1.7);
    const top = 29 + s.papers * 1.7; this.stamp.visible = this.slam > 0; this.stamp.position.y = top + 1.5 + 34 * max(0, this.slam > .55 ? (this.slam - .55) / .45 : (.3 - this.slam) / .3);
    const { arms, body, legs } = this.me.userData, busy = s.boss === 2 || this.pulse > 0; legs[0].visible = legs[1].visible = false;
    arms[0].rotation.x = -1.15 + sin(t * (busy ? 26 : 5)) * .16; arms[1].rotation.x = -1.15 + cos(t * (busy ? 26 : 5)) * .16 - this.pulse * .5; body.position.y = -this.pulse * 1.2 + sin(t * 2) * .3; this.me.rotation.y = s.boss === 1 ? .5 : sin(t * .5) * .12;
    this.open += ((s.boss > 0 ? 1 : 0) - this.open) * min(1, dt * 9); this.door.rotation.y = -this.open * 1.9;
    this.shade.visible = this.bang.visible = s.boss === 1; this.bang.position.set(64, 48 + abs(sin(t * 9)) * 4, -28); this.boss.visible = s.boss === 2;
    if (s.boss === 2) { this.boss.position.set(56, 0, 2); this.boss.rotation.y = -.55; const a = this.boss.userData.arms; a[0].rotation.x = -1.4 + sin(t * 9) * .12; a[1].rotation.z = .5; this.boss.userData.body.position.y = sin(t * 3) * .5; }
    this.sweat.forEach((m, i) => { m.visible = !!s.hot; const u = (t * 1.6 + i / 3) % 1; m.position.set(-15 + (i - 1) * 15, 60 - u * 14, 6); });
    this.steam.forEach((m, i) => { const u = (t * .6 + i / 2) % 1; m.position.set(-44 + sin(u * 6) * 1.6, 38 + u * 12, 16); m.visible = u < .8; });
    this.hands[0].rotation.z = -t * .8; this.hands[1].rotation.z = -t * .07; this.view.userData.t(0, t, 110); this.sp.step(dt);
    return { ground: 24, x: sin(t * .3) * 3, inside: 1 };
  }
}

// ============================================================ 공원 (무직)
export class Park {
  constructor() {
    const g = this.g = new THREE.Group(), b = new Build();
    b.box(0, -160, -10, 620, 160, 130, '#7cc576').box(0, -160, 24, 620, 160.5, 18, '#ecc9a0').box(0, -160, 33.4, 620, 161, 1.4, '#c99a6b'); const r = rnd(4);
    for (let i = 0; i < 46; i++) { const x = r() * 260 - 130, z = r() * 70 - 58; b.box(x, 0, z, 1.6, 2 + r() * 2, 1.6, r() < .25 ? ['#fdeba8', '#f49ac1', '#eef3ff'][i % 3] : '#39966a'); }
    b.ball(62, 0, -34, 66, 3, 34, '#4fc0d6', .15).ball(62, .4, -34, 56, 3, 27, '#a6ecec', .1); for (let i = 0; i < 9; i++) b.ball(62 + cos(i * .7) * 34, 1, -34 + sin(i * .7) * 17, 8, 5, 6, '#8389cf');
    b.box(0, 11, -1, 52, 3, 13, '#c99a6b').box(0, 11, 5, 52, 3, 1.4, '#ecc9a0').box(0, 18, -8, 52, 4, 2, '#c99a6b').box(0, 24, -8.6, 52, 4, 2, '#c99a6b'); for (const x of [-21, 21]) b.box(x, 0, -1, 3, 11, 11, '#443a7c').box(x, 11, -9, 3, 18, 2, '#443a7c').box(x, 19, -1, 3, 2, 12, '#443a7c');
    b.box(40, 0, 4, 11, 14, 10, '#1f6358').box(40, 14, 4, 13, 2, 12, '#39966a'); g.add(b.mesh());
    for (const [x, z, k] of [[-62, -12, 1.5], [-98, -30, 1.7], [96, -14, 1.4], [-34, -44, 1.1]]) { const m = tree(1); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m); } const l = lamp(); l.position.set(-40, 0, -4); l.scale.setScalar(1.5); g.add(l);
    this.bg = backdrop('nowon', 5); g.add(this.bg);
    this.me = human({ shirt: '#8389cf', hair: '#3b2a2a', pants: '#443a7c' }); this.me.scale.setScalar(1.45); this.me.position.set(-6, 3, 0); g.add(this.me); this.me.userData.legs.forEach(l => { l.rotation.x = -1.35; });
    this.news = new Build(-.15).box(-6, 0, 0, 11, 14, .8, '#eef3ff', undefined, 0, 0, .25).box(5, 0, 0, 11, 14, .8, '#eef3ff', undefined, 0, 0, -.25).box(-6, 10, 1, 8, 2, .6, '#e0524f').box(-6, 6, 1, 8, 1.2, .6, '#5f5aa6').box(-6, 3, 1, 6, 1.2, .6, '#5f5aa6').box(5, 8, 1, 7, 4, .6, '#8389cf').box(5, 3, 1, 7, 1.2, .6, '#5f5aa6').mesh(); this.news.position.set(-6, 21, 13); g.add(this.news);
    this.birds = [0, 1, 2].map(i => { const m = keep('pigeon', b => b.ball(0, 5, 0, 10, 7, 6, '#8389cf').ball(4, 9, 0, 5, 5, 5, '#5f5aa6').box(7, 7.6, 0, 2, 1.4, 1.4, '#f58a5b').box(-1, 0, 1, 1, 2.4, 1, '#e0524f').box(1, 0, -1, 1, 2.4, 1, '#e0524f')); m.position.set(20 + i * 17, 0, 24 + i * 4); g.add(m); return m; });
  }
  update(s, t) {
    const { arms, body } = this.me.userData; arms[0].rotation.x = arms[1].rotation.x = -1.2; body.position.y = sin(t * 1.5) * .3; this.me.rotation.y = sin(t * .4) * .1; this.news.rotation.z = sin(t * .9) * .03;
    this.birds.forEach((m, i) => { m.rotation.z = -max(0, sin(t * 3 + i * 2)) * .5; m.position.x = 20 + i * 17 + sin(t * .4 + i) * 5; m.rotation.y = cos(t * .4 + i) > 0 ? 0 : PI; });
    const x = sin(t * .22) * 7; this.bg.userData.tick(x, t, 96); return { ground: 26, x };
  }
}

// ============================================================ 손님 얼굴 (가로 40, 세로 52칸). 카메라를 똑바로 본다
const INK = '#1b1736', WH = '#eef3ff', mixc = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export function bust(p, face, frame, la) {
  const b = new Build(-.34), R = (x, y, w, h, c, z0, z1, em) => b.mid(x + w / 2 - 20, 52 - y - h / 2, (z0 + z1) / 2, w, h, z1 - z0, c, em), O = (x, y, z, w, h, d, c) => b.ball(x - 20, 52 - y, z, w, h, d, c);
  const sk = p.skin, dk = mixc(sk, '#6b2340', .3), hr = p.hairC, cl = p.cloth, cd = mixc(cl, INK, .35), H = p.hair, red = face === 5 ? '#e0524f' : sk, shut = face === 4 || face === 6;
  if (H === 9 || H === 8) {                               // 고양이, 코알라
    const cat = H === 9;
    O(20, 49, 0, 40, 22, 22, sk); O(20, 50, 6, 18, 18, 14, WH); O(20, 25, 2, 38, 32, 26, sk);
    if (cat) { for (const s of [-1, 1]) { b.add(PYR, s * 11, 45, 2, 11, 13, 6, sk, -.34, -s * .15); b.add(PYR, s * 11, 44, 4.6, 6, 8, 3, '#f49ac1', -.34, -s * .15); } for (const i of [15, 19, 23]) R(i, 9, 2, 7, hr, 8, 13); O(20, 32, 12, 17, 10, 8, WH); }
    else for (const x of [4, 36]) { O(x, 13, 0, 16, 16, 9, sk); O(x, 13, 4, 9, 9, 5, '#f49ac1'); }
    for (const e of cat ? [9, 25] : [9, 26]) { if (shut) R(e, 24, 6, 1.4, INK, 12, 17); else { R(e, 20, 6, 7, face === 5 ? '#e0524f' : cat ? '#c9e68b' : INK, 11, 16.4); if (cat) R(e + 2, 20, 2, 7, INK, 12, 17); else R(e + 1, 21, 2, 2, WH, 12, 17); } }
    if (cat) { R(18, 28, 4, 2, '#e0524f', 14, 18); R(15, 32, 4, 1.2, INK, 14, 17.4); R(21, 32, 4, 1.2, INK, 14, 17.4); R(19.4, 30, 1.2, 2.4, INK, 14, 17.4); for (const y of [27, 31]) { R(-1, y, 8, 1, INK, 10, 11); R(33, y, 8, 1, INK, 10, 11); } }
    else { O(20, 26, 14, 9, 13, 9, INK); R(17, 21, 2, 3, '#8389cf', 17, 19); R(15, 34, 10, 1.2, INK, 12, 16); R(25, 32 + frame % 2, 11, 2, '#39966a', 13, 17); }
    return b;
  }
  O(20, 50, -2, 44, 24, 22, cl); R(2, 45, 36, 9, cl, -10, 7); O(3, 50, 2, 11, 18, 14, cd); O(37, 50, 2, 11, 18, 14, cd); b.tube(0, 14, 1, 10, 9, dk);
  if (H === 5) { R(15, 40, 10, 14, WH, 6, 10); R(18, 40, 4, 14, '#e0524f', 9, 11.4); } else { O(20, 42, 5, 15, 7, 11, sk); R(9, 44, 2, 9, cd, 6, 9.6); R(29, 44, 2, 9, cd, 6, 9.6); }
  R(8, 9, 24, 27, red, -8, 11); R(6, 13, 28, 18, red, -7, 9); O(20, 32, 3, 23, 12, 19, red); O(5, 23, 0, 6, 9, 6, red); O(35, 23, 0, 6, 9, 6, red);
  const cap = () => { R(5, 8, 4, 11, hr, -8, 9); R(31, 8, 4, 11, hr, -8, 9); R(6, 6, 28, 22, hr, -11, -6); };
  if (H === 0) { O(20, 9, 1, 32, 15, 25, hr); cap(); R(9, 9, 12, 3, hr, 8, 13); }
  else if (H === 1) { O(20, 9, 0, 34, 16, 26, hr); R(3, 9, 6, 33, hr, -10, 7); R(31, 9, 6, 33, hr, -10, 7); R(8, 9, 14, 4, hr, 8, 13.4); }
  else if (H === 2) { for (let i = 0; i < 6; i++) { O(5 + i * 6, 6 - (i % 5 ? 2 : 0), 3, 11, 11, 12, hr); O(5 + i * 6, 8, -6, 12, 13, 11, hr); } for (const x of [4, 36]) { O(x, 14, 0, 10, 11, 13, hr); O(x, 21, -1, 8, 9, 11, hr); } O(20, 1, -1, 12, 9, 11, hr); }
  else if (H === 3) { O(21, 7, 1, 31, 13, 24, hr); O(26, 3, 5, 20, 8, 12, hr); cap(); R(13, 28, 14, 2.4, hr, 9, 13.4); }
  else if (H === 4) { O(20, 9, 0, 33, 18, 27, cl); R(5, 10, 26, 3, cd, 5, 20); R(16, 3, 8, 5, WH, 10, 13); R(5, 13, 3, 6, hr, -6, 8); R(32, 12, 3, 7, hr, -6, 8); }
  else if (H === 5) { O(20, 9, 0, 31, 13, 25, hr); cap(); R(9, 9, 15, 3.4, hr, 8, 12.6); }
  else if (H === 7) { O(20, 6, 0, 24, 18, 21, cd); b.tube(0, 42, 1, 42, 2.6, cd); R(9, 7, 22, 2.4, hr, -8, 11.4); R(5, 12, 3, 8, hr, -6, 8); R(32, 12, 3, 8, hr, -6, 8); }
  else if (H === 10) { O(20, 9, 0, 33, 17, 27, hr); O(37, 13, -2, 8, 7, 7, hr); R(35, 15, 4, 8, hr, -5, 1); for (const [x, y] of [[11, 7], [20, 9], [28, 6]]) R(x, y, 3, 2, mixc(hr, WH, .6), 10, 14.4); }
  else if (H === 11) { O(20, 9, 0, 36, 18, 28, cl); R(2, 9, 6, 31, cl, -11, 8); R(32, 9, 6, 31, cl, -11, 8); R(5, 10, 30, 2.4, hr, 6, 14.4); R(12, 27, 16, 3, hr, 9, 13.4); }
  else if (H === 12) { R(8, 4, 24, 7, WH, -9, 12); O(20, 0, 1, 34, 13, 26, WH); O(12, -1, 4, 14, 11, 14, WH); O(28, -1, 4, 14, 11, 14, WH); R(5, 11, 4, 9, hr, -7, 8); R(31, 11, 4, 9, hr, -7, 8); }
  else if (H === 6) { O(20, 9, -1, 30, 12, 24, hr); for (let i = 0; i < 5; i++) b.add(PYR, -12 + i * 6, 48 + (i % 2) * 3, 3, 8, 15, 9, hr, -.34, (2 - i) * .16); cap(); }
  const br = mixc(hr, INK, .55), brow = face === 5 ? 1 : face === 3 || face === 2 ? -1 : 0;
  for (const e of [11, 23]) {
    const s = e === 11 ? 1 : -1;
    b.mid(e + 3 - 20, 52 - 17 + (brow === 1 ? -1 : brow ? .6 : 0), 12.6, 7, 1.7, 2, br, -.2, brow === 1 ? -s * .34 : brow ? s * .3 : 0);
    if (la) { R(e - 1, 18, 8, 8, INK, 10, 14.4); R(e + 1, 20, 3, 2, shut ? WH : '#8389cf', 13, 15); }
    else if (face === 4) R(e, 23, 6, 1.4, INK, 10, 13); else if (face === 6) { R(e, 22, 1.2, 2.2, INK, 10, 13); R(e + 1, 21, 4, 1.4, INK, 10, 13); R(e + 4.8, 22, 1.2, 2.2, INK, 10, 13); }
    else { R(e, 20, 6, 5.4, WH, 10, 12.4); R(e + (face === 1 ? 3 : 2), 21, 2.4, 4.4, INK, 11, 13.2); }
    if (H === 5 && !la) { R(e - 1, 18.6, 8, 1.1, INK, 12, 14.4); R(e - 1, 25.4, 8, 1.1, INK, 12, 14.4); R(e - 1, 18.6, 1.1, 7.6, INK, 12, 14.4); R(e + 6, 18.6, 1.1, 7.6, INK, 12, 14.4); }
  }
  if (la) R(6, 18, 28, 2, INK, 9, 14);
  R(18.4, 24, 3.4, 4.4, dk, 10, 14.6);
  if (face === 5) { R(14, 31, 12, 4, INK, 10, 13); R(15, 31, 10, 1.4, WH, 11, 13.6); }
  else if (face === 6) { R(14, 30, 12, 1.2, INK, 10, 13); R(15, 31, 10, 3.4, '#a8324a', 10, 13); R(15, 31, 10, 1.2, WH, 11, 13.6); }
  else if (face === 3) for (let i = 0; i < 5; i++) R(14 + i * 2.4, 31 + (i + frame) % 2, 2.4, 1.3, INK, 10, 13);
  else if (face === 2) { R(15, 32, 10, 1.3, INK, 10, 13); R(14, 33, 2, 1.3, INK, 10, 13); R(24, 33, 2, 1.3, INK, 10, 13); }
  else if (face === 1) R(17, 32, 7, 1.3, INK, 10, 13);
  else { R(15, 31, 10, 1.3, INK, 10, 13); R(14, 30, 1.3, 1.3, INK, 10, 13); R(24.8, 30, 1.3, 1.3, INK, 10, 13); }
  return b;
}
const PYR = new THREE.ConeGeometry(.5, 1, 5);
const WALLC = ['#fbc36b', '#4fc0d6', '#f58a5b', '#fbc36b', '#8389cf', '#f49ac1', '#b3bde8', '#ecc9a0', '#a6ecec', '#f58a5b', '#f49ac1', '#5f5aa6', '#7cc576', '#a6ecec', '#ecc9a0', '#fdeba8'];
export class Deal {
  constructor() {
    const g = this.g = new THREE.Group(); this.f = new THREE.Group(); this.f.rotation.x = -TILT; g.add(this.f); this.who = new THREE.Group(); this.f.add(this.who);
    this.rays = new THREE.Group(); this.rm = fxMat('#c98a3c', .5); for (let i = 0; i < 7; i++) { const m = fx(fxQuad, this.rm, 0, 0, 0, 8, 190); m.rotation.z = i * PI / 7; this.rays.add(m); } this.rays.position.z = -26; this.f.add(this.rays);
    this.sweat = [0, 1, 2].map(() => { const m = new Build().ball(0, 0, 0, 3, 6, 3, '#4fc0d6', 2).ball(0, 1, 1, 1.4, 2, 1.4, '#eef3ff', 2).mesh(false); this.who.add(m); return m; });
    this.clock = group(new Build().tube(0, 0, 0, 17, 3, '#1b1736', 0, PI / 2).tube(0, 0, 1, 14, 3, '#eef3ff', .3, PI / 2).mesh()); this.hand = new Build().box(0, 0, 0, 1.6, 6, 1.4, '#e0524f', 1).mesh(false); this.hand.position.z = 3.6; this.clock.add(this.hand); this.clock.position.set(36, 40, -4); this.f.add(this.clock);
    this.bang = new Build().box(0, 5, 0, 4, 11, 4, '#e0524f', 2).box(0, 0, 0, 4, 3.4, 4, '#e0524f', 2).mesh(); this.bang.position.set(28, 40, 12); this.f.add(this.bang);
    this.fogM = fxMat('#8e98b4', 0, false); this.fog = [0, 1, 2, 3, 4, 5].map(() => { const m = fx(fxQuad, this.fogM, 0, 0, 30, 74, 11); this.f.add(m); return m; });
    this.windM = new THREE.MeshBasicMaterial({ color: '#eef3ff' }); this.wind = [0, 1, 2, 3, 4].map(() => { const m = fx(fxQuad, this.windM, 0, 0, 32, 22, 1.2); this.f.add(m); return m; });
    this.sp = new Sparks(30); g.add(this.sp.g); this.won = false;
  }
  update(s, t, dt, vh) {
    if (s.wall + '|' + s.lv !== this.wk) {
      this.wk = s.wall + '|' + s.lv; if (this.room) drop(this.room);
      const b = new Build(), c = WALLC[s.wall]; b.box(0, -20, -62, 340, 240, 4, c); for (let i = -9; i < 10; i++) b.box(i * 20, -20, -59.8, 9, 240, .6, mixc(c, WH, .4)); b.box(0, 0, -59, 340, 22, 3, mixc(c, '#6b4636', .55)).box(0, 22, -58, 340, 2, 4, '#6b4636');
      for (const x of [-60, 60]) for (let j = 0; j < 3; j++) { const y = 34 + j * 20; b.box(x, y, -52, 44, 2.4, 13, '#6b4636'); for (let i = 0; i < min(5, 2 + (s.lv >> 1) + j); i++) { const X = x - 17 + i * 8.4, k = ['#e0524f', '#2483ad', '#39966a', '#fbc36b', '#c2559f'][(i + j * 2) % 5]; (i + j) % 3 ? b.post(X, y + 2.4, -51, 6, 9, k).post(X, y + 11, -51, 3, 2.4, WH) : b.box(X, y + 2.4, -51, 6.4, 10, 6, k).box(X, y + 6, -47.8, 4, 3, .8, WH); } }
      b.box(0, -60, 34, 340, 76, 34, '#9c6b47').box(0, 16, 34, 344, 3, 38, '#c99a6b'); for (let i = -7; i < 8; i++) b.box(i * 22, -10, 51.4, 16, 20, 1, '#6b4636');
      b.box(-52, 19, 36, 24, 13, 14, '#443a7c').box(-52, 30, 33, 18, 8, 3, '#1b1736').box(-52, 32, 34.8, 14, 4, .6, '#7cc576', 2).post(50, 19, 38, 8, 3, '#fbc36b').ball(50, 24, 38, 8, 7, 8, '#fbc36b').box(26, 19, 40, 14, .8, 11, WH).box(26, 19.6, 40, 9, .6, 1, '#5f5aa6'); this.room = b.mesh(); this.g.add(this.room);
    }
    const S = vh > 128 ? 1.5 : vh > 114 ? 1.25 : 1; this.f.position.set(0, 4, 0); this.f.scale.setScalar(S);
    const d = s.g; this.who.visible = !!d; this.clock.visible = this.bang.visible = this.rays.visible = false; this.fogM.opacity = 0; this.wind.forEach(m => { m.visible = false; });
    let dark = 0, red = 0;
    if (d) {
      const fr = d.face === 3 ? floor(d.t * 12) % 2 : floor(d.t * 2) % 2, k = [d.n, d.face, d.face === 3 || d.hair === 8 ? fr : 0, d.la].join();
      if (k !== this.fk) { this.fk = k; if (this.head) drop(this.head); this.head = bust(d, d.face, fr, d.la).mesh(); this.who.add(this.head); }
      const inn = d.ph === 0 ? (1 - min(1, d.t / .45)) ** 2 * 130 : 0, out = d.ph === 4 && !d.won && d.t > .7 ? (d.t - .7) * 190 : 0, shake = d.ph === 2 && d.face === 3 ? (floor(d.t * 24) % 2 ? 1 : -1) : 0;
      this.who.position.set(round(inn + shake - out), round(8 + (d.ph === 1 ? (floor(d.t * 3) % 2) : d.ph === 4 && d.won ? abs(sin(d.t * 11)) * 5 : 0)), 0);
      this.who.rotation.set(0, d.ph === 0 ? -.5 * (inn / 130) : d.ph === 1 ? sin(t * 1.6) * .16 : out ? .9 : 0, 0);
      if (d.rule === 'sydney') { this.who.rotation.z = PI; this.who.position.y += 58; }
      this.sweat.forEach((m, i) => { m.visible = (d.face === 2 && i === 0) || d.face === 3; const u = (d.t * 1.3 + i * .37) % 1; m.position.set([17, -18, 13][i], 42 - u * 14, 14); });
      if (d.big) { this.rays.visible = true; this.rays.position.y = 34; this.rays.rotation.z = d.t * .3; }
      if (d.tell === 3 && d.ph !== 4) { this.clock.visible = true; this.hand.rotation.z = -d.t * 6; }
      if (d.mercy && d.ph === 2) { this.bang.visible = true; this.bang.position.y = 40 + abs(sin(d.t * 8)) * 3; }
      if (d.rule === 'london' && d.ph !== 4) { this.fogM.opacity = max(0, min(.94, .5 + .75 * sin(d.t * 2.1))); this.fog.forEach((m, i) => { m.position.set(((i * 17 + d.t * 6) % 40) - 20, 14 + i * 8, 30); }); }
      if (d.slide >= 0 && d.rule === 'jeju') this.wind.forEach((m, i) => { m.visible = true; m.position.set(((d.t * 260 + i * 41) % 220) - 110, 18 + i * 10, 32); });
      if (d.rule === 'hongkong' && d.ph === 2 && d.held % 1.7 > 1) dark = .95; if (d.face === 5 && d.ph === 4 && d.t < .3) red = .3;
      const w = d.ph === 4 && d.won; if (w && !this.won) for (let i = 0; i < (d.perfect ? 26 : 12); i++) this.sp.pop((random() - .5) * 60, 40, 46, d.perfect); this.won = w;
    }
    this.sp.step(dt); return { ground: 6, x: 0, inside: 1, dark, red, shop: 1 };
  }
}

// ============================================================ 내 방
export class Room {
  constructor() { this.g = new THREE.Group(); this.key = ''; }
  build(s) {
    if (this.r) drop(this.r); const g = this.r = new THREE.Group(), b = new Build(), k = s.home, it = s.items, h = i => it[i] >= 4 ? '#fbc36b' : it[i] >= 2 ? '#8389cf' : '#9c6b47'; this.g.add(g); this.ticks = [];
    const c = [['#8389cf', '#5f5aa6', '#5f5aa6', '#443a7c'], ['#ecc9a0', '#c99a6b', '#39966a', '#1f6358'], ['#a6ecec', '#4fc0d6', '#c99a6b', '#9c6b47'], ['#fdeba8', '#ecc9a0', '#9c6b47', '#6b4636'], ['#443a7c', '#5f5aa6', '#2c2456', '#1b1736'], ['#eef3ff', '#fdeba8', '#ecc9a0', '#fbc36b']][k], win = [[0, 62, 56, 15], [0, 34, 58, 42], [0, 32, 66, 46], [0, 30, 88, 50], [0, 20, 128, 66], [0, 14, 150, 76]][k];
    wall(b, c[0], c[1], win, k >= 4 ? '#fbc36b' : WH); planks(b, c[2], c[3]); if (k > 0) b.box(0, win[1], -41, 2.4, win[3], 3, k >= 4 ? '#fbc36b' : WH); if (k > 2) for (const x of [-1, 1]) b.box(x * win[2] / 4, win[1], -41, 1.6, win[3], 3, k >= 4 ? '#fbc36b' : WH);
    b.box(0, 0, -39, 340, 4, 1.6, c[3]);
    if (k === 0) { b.tube(0, 84, -36, 5, 340, '#443a7c', 0, 0, PI / 2).post(-66, 0, -36, 5, 86, '#443a7c').ball(52, 40, -40, 26, 18, 3, '#5f5aa6').ball(60, 30, -40, 14, 12, 3, '#443a7c'); const f = [0, 1].map(() => { const m = new Build().box(-3, 0, 0, 5, 26, 5, '#2c2456').box(-1.6, 0, 0, 8, 4, 6, '#e0524f').mesh(false); g.add(m); return m; }); this.ticks.push(t => f.forEach((m, i) => m.position.set(((t * 16 + i * 11) % 120) - 60, 60 + max(0, sin(t * 6 + i * PI)) * 2.4, -58))); g.add(new Build().box(0, 58, -70, 200, 3, 40, '#8389cf').mesh(false)); }
    else if (k < 5) { const v = farView(20 + k, [0, -26, -30, -46, -62][k]); g.add(v); this.ticks.push(t => v.userData.t(0, t, 130)); }
    else { const cl = [0, 1, 2, 3, 4, 5].map(i => { const m = new Build().ball(0, 0, 0, 46, 20, 18, WH).ball(12, 9, 0, 26, 17, 14, WH).ball(-14, 6, 0, 24, 13, 12, '#b3bde8').mesh(false); g.add(m); return m; }); this.ticks.push(t => cl.forEach((m, i) => m.position.set(((i * 44 + t * 3) % 250) - 125, 8 + (i % 2) * 9, -70 - i * 8))); for (const x of [-86, 86]) b.post(x, 0, -30, 9, 110, WH).box(x, 0, -30, 14, 5, 14, '#fbc36b'); }
    b.ball(2, .2, 22, 104, 1.6, 44, '#a8324a').ball(2, .9, 22, 92, 1.4, 36, '#e0524f').ball(2, 1.5, 22, 50, 1.2, 18, '#fbc36b');
    // 침대
    if (it[5]) b.box(-62, 4, -10, 50, 7, 30, h(5)).box(-86, 0, -10, 4, 26, 32, h(5)).box(-36, 0, -10, 3, 14, 32, h(5)).box(-61, 11, -10, 48, 5, 28, WH).box(-52, 13, -9, 32, 5, 30, '#2483ad').box(-37, 13.4, -9, 3, 5, 30.4, '#4fc0d6').ball(-78, 18, -10, 12, 7, 20, '#fdeba8'); else b.box(-60, 0, 6, 44, 3, 20, '#5f5aa6').ball(-78, 4, 6, 10, 6, 16, WH);
    if (it[1]) b.box(-26, 0, -34, 20, 56, 4, h(1)).box(-26, 5, -31.6, 14, 46, 1, '#a6ecec', .2).box(-29, 14, -31, 2, 26, .8, WH); // 거울
    if (it[0]) b.post(80, 0, -24, 2.4, 52, INK).box(80, 0, -24, 14, 2, 12, INK).box(80, 24, -23, 21, 26, 8, it[0] >= 4 ? '#164a75' : '#443a7c').box(80, 32, -18.6, 6, 18, 1, WH).box(80, 34, -18, 2.2, 14, 1, '#e0524f').box(72, 20, -23, 6, 24, 7, it[0] >= 4 ? '#164a75' : '#443a7c').box(88, 20, -23, 6, 24, 7, it[0] >= 4 ? '#164a75' : '#443a7c'); // 정장
    b.box(42, 19, -14, 54, 3, 20, '#c99a6b'); for (const x of [18, 66]) b.box(x, 0, -14, 3, 19, 16, '#6b4636'); // 탁자
    if (it[3]) { b.box(24, 22, -16, 13, 17, 11, h(3)).box(24, 24, -10.4, 7, 7, 1, INK).box(24, 24, -9.6, 4, 4, 3, WH).box(24, 34, -10, 8, 2, 1, '#e0524f', 2); const p = [0, 1].map(() => { const m = fx(dot, new THREE.MeshBasicMaterial({ color: WH }), 0, 0, 0, 1.6, 2.4, 1.6); g.add(m); return m; }); this.ticks.push(t => p.forEach((m, i) => { const u = (t * .7 + i / 2) % 1; m.position.set(24 + sin(u * 6) * 1.6, 41 + u * 12, -10); })); }
    if (it[4]) { b.box(43, 22, -13, 14, 6, 11, '#e0524f').tube(43, 27, -8, 7, 1.6, WH, 0, 1); const m = new Build().box(0, 0, 0, 18, 3, 4, INK).box(-8, -2.4, 0, 4, 4, 5, INK).box(8, -2.4, 0, 4, 4, 5, INK).mesh(); g.add(m); this.ticks.push(t => m.position.set(43, 31 + (t % 6 < .7 ? floor(t * 22) % 2 * 1.6 : 0), -14)); }
    if (it[2]) { b.box(61, 22, -14, 11, 2, 8, h(2)).cone(61, 24, -14, 8, 8, '#fbc36b').box(61, 38, -14, 11, 2, 8, h(2)); b.add(CONEU, 61, 34, -14, 8, 8, 8, '#a6ecec', -.2, PI); }
    if (it[6]) { const q = it[6] >= 4 ? '#fbc36b' : '#5f5aa6'; b.box(92, 0, 8, 24, 24, 20, q).box(92, 3, 18.4, 18, 18, 1, it[6] >= 4 ? '#f58a5b' : '#443a7c').tube(92, 12, 19.6, 8, 2, WH, 0, PI / 2).box(92, 11.4, 21, 10, 1.4, 1, INK).box(92, 7, 21, 1.4, 10, 1, INK); } // 금고
    if (it[7]) { b.box(-98, 0, 14, 22, 15, 18, h(7)).box(-98, 15, 14, 18, 2, 15, INK); b.add(CONEU, -100, 32, 10, 20, 20, 20, '#fbc36b', -.15, PI - .5).post(-96, 17, 12, 2, 10, INK); const n = [0, 1].map(() => { const m = new Build().ball(0, 0, 0, 5, 4, 3, '#c2559f', 1).box(2, 0, 0, 1.2, 9, 1.2, '#c2559f', 1).mesh(false); g.add(m); return m; }); this.ticks.push(t => n.forEach((m, i) => { const u = (t * .45 + i / 2) % 1; m.position.set(-88 + sin(u * 9) * 5 + i * 7, 44 + u * 26, 14); m.visible = u < .85; })); }
    b.post(-104, 0, -26, 2.4, 58, '#6b4636').cone(-104, 54, -26, 20, 13, '#fbc36b', 1); g.add(b.mesh());
    if (s.cat) { const c = human ? new THREE.Group() : 0, body = new Build(-.15).ball(0, 6, 0, 18, 10, 9, '#f58a5b').ball(9, 12, 0, 11, 10, 9, '#f58a5b').add(PYR, 6.4, 18, 0, 4, 6, 3, '#f58a5b').add(PYR, 11.6, 18, 0, 4, 6, 3, '#f58a5b').box(-2, 9, 0, 2, 2.4, 9.4, '#9c6b47').box(3, 9, 0, 2, 2.4, 9.4, '#9c6b47').box(8, 12, 4.4, 1.6, 2, 1, INK).box(12, 12, 4.4, 1.6, 2, 1, INK).box(-6, 0, 2, 3, 4, 3, '#f58a5b').box(5, 0, 2, 3, 4, 3, '#f58a5b').mesh(), tail = new Build(-.15).box(0, 0, 0, 2.6, 13, 2.6, '#f58a5b').mesh(); tail.position.set(-8, 7, 0); c.add(body, tail); c.position.set(-20, 1, 34); g.add(c); this.ticks.push(t => { tail.rotation.z = .6 + sin(t * 3) * .4; }); }
    this.me = human({ shirt: it[0] ? '#443a7c' : '#2483ad', hair: '#3b2a2a', tie: it[0] ? 1 : 0 }); this.me.scale.setScalar(1.45); g.add(this.me);
  }
  update(s, t) {
    const k = [s.home, s.items, s.cat].join(); if (k !== this.key) { this.key = k; this.build(s); }
    this.ticks.forEach(f => f(t)); const go = abs(cos(t * .4)) > .3; walk(this.me, t * .8, go ? 1 : 0); this.me.position.set(6 + sin(t * .4) * 34, 2, 20); this.me.rotation.y = go ? (cos(t * .4) > 0 ? 1.1 : -1.1) : 0;
    return { ground: 24, x: sin(t * .3) * 4, inside: 1 };
  }
}
const CONEU = new THREE.ConeGeometry(.5, 1, 14);

// ============================================================ 지도 (돋을새김. 카메라를 똑바로 본다)
const LAND = [[6, 6, 22, 4], [8, 10, 20, 4], [10, 14, 16, 4], [13, 18, 8, 3], [16, 21, 4, 3], [30, 2, 7, 5], [20, 24, 9, 3], [20, 27, 13, 4], [22, 31, 10, 4], [22, 35, 6, 4], [22, 39, 3, 3], [44, 8, 10, 4], [43, 12, 9, 3], [41, 8, 2, 4], [48, 4, 6, 4], [42, 17, 14, 4], [42, 21, 16, 4], [47, 25, 10, 5], [48, 30, 8, 5], [50, 35, 4, 2], [54, 4, 34, 6], [55, 10, 30, 5], [56, 15, 7, 6], [65, 15, 7, 5], [67, 20, 3, 3], [73, 15, 8, 4], [76, 19, 4, 4], [81, 14, 3, 4], [87, 10, 2, 3], [86, 13, 2, 3], [76, 25, 11, 2], [78, 30, 12, 4], [79, 34, 10, 3], [93, 37, 2, 3]];
export class World {
  constructor() {
    const g = this.g = new THREE.Group(), f = this.f = new THREE.Group(), b = new Build(); f.rotation.x = -TILT; g.add(f); const r = rnd(9), on = (x, y) => LAND.some(([a, c, w, h]) => x >= a && x < a + w && y >= c && y < c + h);
    b.mid(0, 0, -6, 400, 300, 4, '#2483ad'); for (const [x, y, w, h] of LAND) b.mid(x + w / 2 - 49, 22 - y - h / 2, -4, w + 1.6, h + 1.6, 2, '#4fc0d6');
    for (const [x, y, w, h] of LAND) { const c = y < 7 && x > 28 && x < 40 ? WH : x >= 42 && x < 64 && y >= 15 && y < 25 ? '#ecc9a0' : x > 74 && y >= 29 && x < 92 ? '#c99a6b' : '#7cc576'; b.mid(x + w / 2 - 49, 22 - y - h / 2, -2, w, h, 5, c); }
    for (let i = 0; i < 150; i++) { const x = r() * 98, y = r() * 44; if (!on(x, y)) { if (i % 4 === 0) b.mid(x - 49, 22 - y, -3.6, 4, .7, 1, '#4fc0d6'); continue; } const desert = x >= 42 && x < 64 && y >= 15 && y < 25; desert ? b.ball(x - 49, 22 - y, 1, 3, 1.4, 2, '#c99a6b') : y < 8 ? b.add(CONEU, x - 49, 22.6 - y, 1, 2.2, 2.8, 2, '#1f6358') : i % 5 ? b.ball(x - 49, 22 - y, 1, 2.4, 2, 2, '#39966a') : b.add(CONEU, x - 49, 22.6 - y, 1.4, 4, 4, 3, '#8389cf'); }
    f.add(b.mesh()); this.pins = {}; this.cl = [0, 1, 2].map(i => { const m = new Build().ball(0, 0, 0, 11, 4, 4, WH).ball(2, 1.6, 0, 6, 4, 4, WH).mesh(); f.add(m); return m; }); this.ship = new Build().box(0, 0, 0, 4, 1.4, 2, '#a8324a').box(.4, 1.4, 0, 2, 2.4, 1, WH).mesh(); f.add(this.ship);
  }
  update(s, t, dt, vh, cols, vis) {
    const S = vis / 98; this.f.scale.setScalar(S);
    for (const [id, x, y, done, here] of s.pins) { let p = this.pins[id]; const k = done ? 2 : here; if (!p || p.k !== k) { if (p) drop(p.m); const c = ['#eef3ff', '#e0524f', '#fbc36b'][k], b = new Build(-.35).mid(0, 2, 7, 1, 4, 1, INK).ball(0, 6, 8, 5.4, 5.4, 4, INK).ball(0, 6, 9.4, 4, 4, 3, c); if (done) b.mid(0, 6, 11, 1.6, 1.6, 1, WH); this.f.add((p = this.pins[id] = { m: b.mesh(), k }).m); } p.m.position.set(x - 49, 22 - y + (here ? abs(sin(t * 3.4)) * 1.8 : 0), 0); }
    this.cl.forEach((m, i) => m.position.set(((i * 40 + t * 1.6) % 124) - 62, 14 - i * 13, 4)); this.ship.position.set(34 - ((t * 1.5) % 74), -2 + sin(t) * .3 - 14, 0); return { ground: vh / 2, x: 0, map: 1 };
  }
}
export class Lots {
  constructor() { this.g = new THREE.Group(); this.f = new THREE.Group(); this.f.rotation.x = -TILT; this.g.add(this.f); this.sel = new Build(-.5); for (const [q, z, c] of [[.44, 0, '#1b1736'], [.26, .3, '#e0524f']]) this.sel.mid(0, .62, z, 1.24 + q, q, .3, c, 2).mid(0, -.62, z, 1.24 + q, q, .3, c, 2).mid(.62, 0, z, q, 1.24 + q, .3, c, 2).mid(-.62, 0, z, q, 1.24 + q, .3, c, 2); this.sel = this.sel.mesh(false); this.f.add(this.sel); this.key = ''; }
  update(s, t, dt, vh, cols, vis) {
    const S = vis / s.cols, rows = Math.ceil(s.cells.length / s.cols), X = i => (i % s.cols) - s.cols / 2 + .5, Y = i => rows / 2 - floor(i / s.cols) - .5;
    if (s.cells !== this.key) {
      this.key = s.cells; if (this.m) { drop(this.m); drop(this.mine); this.mine = null; } const b = new Build(); b.mid(0, 0, -.3, s.cols + 40, rows + 40, .4, '#5f5aa6');
      [...s.cells].forEach((c, i) => {
        const x = X(i), y = Y(i), q = (i * 7919) % 5, big = c === 'b' || c === 'd' || c === 'r';
        if (c === 'e') b.mid(x, y, 0, .86, .86, .3, '#7cc576', -.15); else if (c === 'p') b.mid(x, y, 0, .86, .86, .3, '#fdeba8', -.2);
        else if (c === 's') b.mid(x, y, .2, .94, .94, .8, '#164a75').mid(x, y, .7, .56, .56, .3, WH, -.3);
        else if (big) { const k = c === 'd' ? '#f58a5b' : c === 'r' ? '#c2559f' : ['#8389cf', '#8389cf', '#b3bde8'][q % 3], h = .5 + q * .16; b.mid(x, y, 0, .92, .92, .2, '#443a7c').mid(x, y, h / 2, .74, .74, h, k).mid(x, y + .14, h, .4, .26, .22, WH); }
        else if (c === 'm') b.mid(x, y, 0, .96, .96, .4, '#a8324a');
      }); this.f.add(this.m = b.mesh());
      const i = s.cells.indexOf('m'); if (i >= 0) { this.mine = new Build(-.4).mid(0, 0, .8, .8, .8, 1.4, '#e0524f').mid(.0, .9, 1.4, .12, 1.4, .1, WH).mid(.42, 1.36, 1.4, .8, .5, .1, '#fbc36b', 2).mesh(); this.mine.position.set(X(i), Y(i), 0); this.f.add(this.mine); }
    }
    this.f.scale.setScalar(S); this.sel.visible = s.sel >= 0; if (s.sel >= 0) { this.sel.position.set(X(s.sel), Y(s.sel), .9); this.sel.scale.setScalar(1 + .16 * sin(t * 6)); } if (this.mine) this.mine.scale.setScalar(1 + .1 * abs(sin(t * 4))); return { ground: vh / 2, x: 0, map: 1 };
  }
}
