// 노원 배달왕: 왼쪽 누르면 점프, 오른쪽 누르면 던지기
import * as THREE from './three.min.js';
import { PixelView, VW, SIN, COS, PALETTE } from './render.js';
import * as W from './world.js';

const canvas = document.getElementById('c'), msg = document.getElementById('msg');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 게임은 된다 */ } } };
const C = Object.fromEntries(['ink', 'night', 'violet', 'indigo', 'peri', 'lav', 'pale', 'white', 'wine', 'maroon', 'red', 'coral', 'orange', 'gold', 'cream', 'bark', 'brown', 'tan', 'sand', 'skin', 'deep', 'pine', 'green', 'leaf', 'lime', 'navy', 'blue', 'cyan', 'ice', 'purple', 'magenta', 'pink'].map((n, i) => [n, '#' + PALETTE[i]]));

try { await document.fonts.load('12px Galmuri11', '노원 배달왕'); } catch { /* 기본 글꼴로 */ }
let view;
try { view = new PixelView(canvas); } catch { msg.textContent = '이 기기에서는 3D 그림을 켤 수 없어요. 크롬에서 열어 보세요.'; throw new Error('no webgl'); }
msg.remove();

// ---------- 소리 ----------
let ac, mute = store.get('ride_mute') === '1';
function beep(notes, len = .07, type = 'square', vol = .045) {
  if (mute) return;
  try {
    ac ??= new AudioContext(); ac.resume();
    let t = ac.currentTime;
    for (const f of notes) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); t += len * .8;
    }
  } catch { /* 소리 없이 */ }
}

// ---------- 장면 ----------
const scene = new THREE.Scene(), r = W.rnd(20261228);
const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .6;
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -110, near: 10, far: 700 });
scene.add(sun, sun.target, hemi);
const lampLights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb050', 0, 90, 1.1); scene.add(l); return l; });
const roadM = W.road(), bits = W.roadBits(), via = W.viaduct(), train = W.train();
scene.add(roadM, bits, via, train);
train.visible = false;
const layers = [                                      // f: 카메라를 얼마나 덜 따라오는지
  { f: .5, span: 330, m: [0, 330].map(() => W.farApts(77, 330, 40, 92, '#2c2456', '#1b1736', -200)) },
  { f: .25, span: 330, m: [0, 330].map(() => W.farApts(191, 330, 74, 128, '#443a7c', '#2c2456', -300)) },
  { f: .1, span: 460, m: [0, 460].map(() => W.mountain(460, -430)) },
];
for (const l of layers) for (const m of l.m) scene.add(m);
const clouds = [0, 1, 2, 3].map(i => { const m = W.cloud(r); m.userData = { x: i * 80 + r() * 30, y: 236 + r() * 60, v: 2 + r() * 3 }; scene.add(m); return m; });
const hero = W.rider(); scene.add(hero);
const parcels = [], puffs = [];
// 꽃잎과 불똥 (한 점이 한 픽셀)
const N = 110, dots = new Float32Array(N * 3), dotV = [], dotC = new Float32Array(N * 3);
for (let i = 0; i < N; i++) dotV.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, life: 0, petal: i < 46 });
const dotG = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)).setAttribute('color', new THREE.Float32BufferAttribute(dotC, 3));
const dotM = new THREE.Points(dotG, new THREE.PointsMaterial({ size: 1, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
dotM.frustumCulled = false; dotM.layers.set(1); scene.add(dotM);
let nextDot = 46;
const tmpC = new THREE.Color();
function spark(x, y, z, n, cols, sp = 60) {
  for (let i = 0; i < n; i++) {
    const d = dotV[nextDot]; nextDot = nextDot + 1 >= N ? 46 : nextDot + 1;
    const a = r() * 6.28, v = sp * (.3 + r() * .8);
    Object.assign(d, { x, y, z, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v + 20, life: .35 + r() * .45, c: cols[Math.floor(r() * cols.length)] });
  }
}

// ---------- 하루: 노을 → 밤 → 새벽 → 낮 ----------
const TIMES = [
  { top: '#443a7c', mid: '#dd5a86', low: '#fbc36b', haze: '#7a2f7c', sun: '#fdeba8', light: '#ffb27a', li: 2.3, sky: '#c99ad0', gnd: '#6b4060', amb: 1.5, night: .55, sx: 147, sy: .70, dir: [-.75, .75, .75] },
  { top: '#0d0b1e', mid: '#1b1736', low: '#443a7c', haze: '#2c2456', sun: '#eef3ff', light: '#8fa4ff', li: 1.15, sky: '#6d74c8', gnd: '#2a2350', amb: 1.25, night: 1, sx: 138, sy: .80, dir: [.5, 1, .6] },
  { top: '#443a7c', mid: '#8389cf', low: '#f49ac1', haze: '#8389cf', sun: '#fbc36b', light: '#ffc4b0', li: 1.9, sky: '#b9b2e8', gnd: '#5d4a72', amb: 1.5, night: .4, sx: 52, sy: .66, dir: [-.85, .65, .7] },
  { top: '#2483ad', mid: '#4fc0d6', low: '#a6ecec', haze: '#4fc0d6', sun: '#fdeba8', light: '#fff4dc', li: 2.7, sky: '#cfeeff', gnd: '#7a7a92', amb: 1.75, night: 0, sx: 60, sy: .84, dir: [-.45, 1, .7] },
].map(t => ({ ...t, ...Object.fromEntries(['top', 'mid', 'low', 'haze', 'sun', 'light', 'sky', 'gnd'].map(k => [k, new THREE.Color(t[k])])) }));
const now = { night: .5, dir: new THREE.Vector3() };
function daylight(p) {
  const i = Math.floor(p) % 4, a = TIMES[i], b = TIMES[(i + 1) % 4], q = p % 1, t = q < .62 ? 0 : (q - .62) / .38, k = t * t * (3 - 2 * t), u = view.look.uniforms, mixN = n => a[n] + (b[n] - a[n]) * k;
  u.uTop.value.lerpColors(a.top, b.top, k); u.uMid.value.lerpColors(a.mid, b.mid, k); u.uLow.value.lerpColors(a.low, b.low, k); u.uSunC.value.lerpColors(a.sun, b.sun, k); u.uHaze.value.lerpColors(a.haze, b.haze, k);
  // 해와 달은 바뀌는 동안 산 뒤로 졌다가 떠오른다
  const s = k < .5 ? a : b, dip = Math.sin(k * Math.PI);
  u.uSun.value.set(s.sx, view.h * (s.sy - dip * .5), s === TIMES[1] ? 10 : 14);
  sun.color.lerpColors(a.light, b.light, k); sun.intensity = mixN('li');
  hemi.color.lerpColors(a.sky, b.sky, k); hemi.groundColor.lerpColors(a.gnd, b.gnd, k); hemi.intensity = mixN('amb');
  now.night = mixN('night'); u.uNight.value = now.night;
  now.dir.set(...a.dir).lerp(new THREE.Vector3(...b.dir), k).normalize();
  W.setGlow(.12 + now.night * .88);
  W.FX.beam.opacity = now.night * .2; W.FX.pool.opacity = now.night * .5; W.FX.head.opacity = now.night * .34;
}

// ---------- 게임 상태 ----------
let S, mode = 'title', best = +(store.get('ride_best') || 0), time = 0, camX = 0, camY = 0, shake = 0, builtTo, lampTo, propTo, trainX = 1e9, trainWait = 6;
let street = [];
function drop(a) {                                    // 치울 때 손님처럼 새로 만든 모양은 메모리에서도 지운다
  scene.remove(a.m);
  if (!a.ring) return;
  scene.remove(a.ring);
  for (const g of [a.m, a.ring]) g.traverse(o => o.geometry?.dispose());
}
function clearRun() {
  for (const a of S ? [...S.obs, ...S.coins, ...S.cust] : []) drop(a);
  for (const p of parcels.splice(0)) scene.remove(p.m);
  S = { x: 0, y: 0, vy: 0, air: false, hold: false, v: 92, hp: 3, hurt: 0, cash: 0, combo: 0, top: 0, done: 0, obs: [], coins: [], cust: [], next: 210, pops: [], cool: 0, t: 0, coyote: 0, buffer: 0, over: 0, pitch: 0 };
}
function resetStreet() {
  for (const m of street) scene.remove(m.g);
  street = []; builtTo = -130; lampTo = -120; propTo = -100;
}
function grow() {
  while (builtTo < camX + 170) {
    const g = W.building(r, builtTo);
    scene.add(g); street.push({ g, x: builtTo + g.userData.w + 6 });
    builtTo += g.userData.w + (r() < .22 ? 22 + Math.floor(r() * 20) : 3);
  }
  while (lampTo < camX + 170) { const g = W.lamp(lampTo); scene.add(g); street.push({ g, x: lampTo + 40, lamp: lampTo + 11 }); lampTo += 104; }
  while (propTo < camX + 170) { const g = r() < .62 ? W.tree(r, propTo) : W.prop(r, propTo); scene.add(g); street.push({ g, x: propTo + 26 }); propTo += 52; }
  street = street.filter(s => {
    if (s.x > camX - 130) return true;
    scene.remove(s.g);
    s.g.traverse?.(o => { if (o.isMesh && o.material === W.MAT) o.geometry.dispose(); });
    return false;
  });
}
const CARS = ['#2483ad', '#e0524f', '#eef3ff', '#39966a', '#fbc36b'];
function addObs(kind, x) {
  const m = W.obstacle(kind, kind === 'car' ? CARS[Math.floor(r() * CARS.length)] : '');
  m.position.set(x, 0, 0); scene.add(m);
  S.obs.push({ ...W.OBST[kind], kind, x, m });
}
function addCoins(x, n, arc) { for (let i = 0; i < n; i++) { const m = W.coin(), k = n > 1 ? i / (n - 1) : .5; m.position.set(x + i * 12, 16 + (arc ? Math.sin(k * Math.PI) * 38 : 0), 0); scene.add(m); S.coins.push({ x: x + i * 12, y: m.position.y, m }); } }
function addCust(x) {
  const m = W.customer(r), ring = W.mark();
  m.position.set(x, 3, -23); ring.position.set(x, 0, 0); scene.add(m, ring);
  S.cust.push({ x, m, ring, got: 0, sad: 0 });
}
function plan() {                                     // 앞쪽에 놓을 것들
  while (S.next < S.x + 260) {
    const x = S.next, lv = S.done, k = r();
    if (k < .40) { addCust(x); if (r() < .4 && lv > 5) { addObs('cone', x + 74); S.next += 70; } S.next += 92; }
    else if (k < .55) { addObs('cone', x); if (lv > 3 && r() < .5) addObs('cone', x + 13); addCoins(x - 18, 4, true); S.next += 96; }
    else if (k < .67) { addObs('fence', x); S.next += 98; }
    else if (k < .80 && lv > 1) { addObs('crates', x); if (r() < .5) { addCoins(x - 5, 1); S.coins.at(-1).y = S.coins.at(-1).m.position.y = 36; } S.next += 104; }
    else if (k < .92 && lv > 2) { addObs('car', x + 16); addCoins(x - 2, 4); for (const c of S.coins.slice(-4)) c.y = c.m.position.y = 38; if (r() < .5) addCust(x + 16); S.next += 150; }
    else { addCoins(x, 5, false); S.next += 86; }
    S.next += 10 + r() * 34 + (S.v - 92) * .5;
  }
}
const pop = (text, x, y, col, big) => S.pops.push({ text, x, y, col, t: 0, big });

function jump() {
  if (mode !== 'run') return;
  if (S.air && S.coyote <= 0) { S.buffer = .12; return; }
  S.vy = 236; S.air = true; S.hold = true; S.coyote = 0; S.buffer = 0;
  spark(S.x - 12, S.y + 3, 4, 5, [C.pale, C.lav], 34);
  beep([330, 494], .05);
}
function toss() {
  if (mode !== 'run' || S.cool > 0) return;
  let hit = null;
  for (const c of S.cust) if (!c.got && Math.abs(c.x - S.x) < 44 && (!hit || Math.abs(c.x - S.x) < Math.abs(hit.x - S.x))) hit = c;
  S.cool = .3;
  const m = W.parcel(); scene.add(m);
  const d = hit ? Math.abs(hit.x - S.x) : 99;
  if (hit) hit.got = d < 9 ? 2 : 1;
  parcels.push({ m, x: S.x, y: S.y + 28, t: 0, c: hit, tx: hit ? hit.x : S.x + 40, perfect: d < 9 });
  beep([587, 440], .04, 'triangle', .07);
}
function start() {
  clearRun(); resetStreet(); mode = 'run'; camX = 0; trainWait = 5;
  grow(); beep([392, 523, 659, 784], .09);
}
function hurt(o) {
  S.hp--; S.hurt = 1.5; S.combo = 0; shake = calm ? 0 : 1; S.v = Math.max(78, S.v * .72);
  view.look.uniforms.uFlash.value = calm ? 0 : .4;
  spark(S.x + 14, S.y + 14, 6, 16, [C.gold, C.coral, C.white], 100);
  pop(['으악!', '쿵!', '어이쿠!'][Math.floor(r() * 3)], S.x + 6, S.y + 52, C.coral, true);
  beep([196, 147, 98], .1, 'sawtooth', .06);
  if (o.kind === 'cone' || o.kind === 'fence') o.fly = { vx: S.v + 60, vy: 150, a: 0 };
  if (S.hp <= 0) { mode = 'over'; S.over = 0; if (S.cash > best) { best = S.cash; S.record = true; store.set('ride_best', best); } beep([392, 330, 262, 196], .16); }
}

function step(dt) {
  time += dt; S.t += dt;
  const run = mode === 'run';
  if (mode === 'title') S.x += 44 * dt;
  else if (run) { S.v = Math.min(176, S.v + dt * (S.v < 92 ? 14 : 1.05)); S.x += S.v * dt; }
  else { S.v = Math.max(0, S.v - 150 * dt); S.x += S.v * dt; S.over += dt; }
  S.hurt = Math.max(0, S.hurt - dt); S.cool -= dt; S.coyote -= dt; S.buffer -= dt; shake = Math.max(0, shake - dt * 3);
  view.look.uniforms.uFlash.value = Math.max(0, view.look.uniforms.uFlash.value - dt * 2.4);
  if (run) plan();
  // 점프와 바닥
  let floor = 0;
  for (const o of S.obs) if (o.top && !o.fly && Math.abs(o.x - S.x) < (o.kind === 'car' ? 17 : o.w / 2) + 9 && S.y >= o.h - 7) floor = Math.max(floor, o.h);
  if (S.air) {
    S.vy -= (S.vy > 0 && !S.hold ? 1250 : 640) * dt; S.y += S.vy * dt;
    if (S.y <= floor && S.vy <= 0) { S.y = floor; S.air = false; S.vy = 0; spark(S.x, S.y + 2, 6, 5, [C.pale, C.lav], 30); if (S.buffer > 0) jump(); }
  } else if (S.y > floor) { S.air = true; S.coyote = .1; S.vy = 0; }
  S.pitch += ((S.air ? Math.max(-.42, Math.min(.34, S.vy / 620)) : 0) - S.pitch) * Math.min(1, dt * 12);
  // 부딪힘
  for (const o of S.obs) {
    if (o.fly) { o.fly.vy -= 500 * dt; o.fly.a += dt * 11; o.m.position.x += o.fly.vx * dt; o.m.position.y += o.fly.vy * dt; o.m.position.z += 60 * dt; o.m.rotation.z = -o.fly.a; continue; }
    if (run && !S.hurt && Math.abs(o.x - S.x) < o.w / 2 + 9 && S.y < o.h - 8) { hurt(o); break; }
  }
  for (const c of S.coins) if (!c.got && Math.abs(c.x - S.x) < 15 && Math.abs(c.y - S.y - 18) < 23) { c.got = 1; c.m.visible = false; S.cash += 100; spark(c.x, c.y, 4, 5, [C.gold, C.cream], 46); beep([988, 1319], .04, 'square', .03); }
  // 손님
  for (const c of S.cust) {
    const [a, b] = c.m.userData.arms, near = !c.got && !c.sad;
    c.m.position.y = 3 + (c.joy ? Math.abs(Math.sin(time * 13)) * 6 * Math.max(0, 1 - (time - c.joy) / 1.6) : 0);
    a.rotation.z = c.joy ? .5 : near ? .5 + Math.sin(time * 9 + c.x) * .35 : 2.7; b.rotation.z = c.joy ? -.5 : near ? -.3 : -2.7;
    c.ring.visible = near && run; c.ring.scale.setScalar(1 + Math.sin(time * 8) * .06);
    if (near && run && S.x - c.x > 46) { c.sad = time; if (S.combo) pop('연속 끊김', S.x, S.y + 54, C.pale); S.combo = 0; pop('내 치킨...', c.x + 6, 48, C.lav); beep([262, 208], .1, 'triangle', .06); }
  }
  for (const p of parcels) {
    p.t += dt / .34;
    const k = Math.min(1, p.t), y1 = p.c ? 22 : 3;
    p.m.position.set(p.x + (p.tx - p.x) * k, p.y + (y1 - p.y) * k + Math.sin(k * Math.PI) * 24, -23 * k); p.m.rotation.z = -k * 6;
    if (k === 1 && !p.done) {
      p.done = 1;
      if (p.c) {
        S.combo++; S.done++; S.top = Math.max(S.top, S.combo); p.c.joy = time;
        const won = (p.perfect ? 2000 : 1000) * Math.min(5, 1 + Math.floor(S.combo / 4)); S.cash += won;
        pop((p.perfect ? '딱! ' : '') + '+' + won.toLocaleString('en-US'), p.c.x, 50, p.perfect ? C.gold : C.white, p.perfect);
        spark(p.c.x, 26, -18, p.perfect ? 18 : 8, p.perfect ? [C.gold, C.cream, C.pink] : [C.cream, C.leaf], p.perfect ? 90 : 60);
        beep(p.perfect ? [784, 988, 1319, 1568] : [659, 880], .06);
        p.m.visible = false;
      } else { p.gone = 1.2; beep([160], .06, 'triangle', .07); }
    }
    if (p.done && !p.c) p.gone -= dt;
  }
  for (let i = parcels.length - 1; i >= 0; i--) if (parcels[i].done && (parcels[i].c || parcels[i].gone < 0)) scene.remove(parcels.splice(i, 1)[0].m);
  const keep = a => a.filter(o => { if ((o.fly ? o.m.position.x : o.x) > S.x - 150 && o.m.position.y > -90) return true; drop(o); return false; });
  S.obs = keep(S.obs); S.coins = keep(S.coins); S.cust = keep(S.cust);
  for (const c of S.coins) c.m.rotation.y = time * 5 + c.x;
  for (const p of S.pops) p.t += dt;
  S.pops = S.pops.filter(p => p.t < 1.1);

  // 카메라: 부드럽게 따라가고, 격자 맞추기는 view.aim이 한다
  const ahead = mode === 'title' ? 12 : 46;
  camX += (S.x + ahead - camX) * Math.min(1, dt * 7);
  if (Math.abs(S.x + ahead - camX) > 90) camX = S.x + ahead;
  camY += (view.vh * .5 - 62 + S.y * .22 - camY) * Math.min(1, dt * 6);
  const sh = shake * shake * 4;
  view.aim(camX + Math.sin(time * 70) * sh, camY + Math.cos(time * 57) * sh);
  grow(); animate(dt);
}

function animate(dt) {
  const { body, wheels, scarf } = hero.userData, gx = view.gx;
  hero.position.set(S.x, S.y, 0);
  hero.visible = !(S.hurt > 0 && mode === 'run' && Math.floor(time * 16) % 2);
  body.rotation.z = S.pitch + (mode === 'over' ? -Math.min(.2, S.over) : 0);
  body.position.y = S.air ? 0 : Math.abs(Math.sin(S.x * .11)) * .9;
  for (const w of wheels) w.rotation.z = -S.x / 5.5;
  scarf.rotation.z = Math.sin(time * 14) * .22 - S.vy / 700;
  if (!S.air && S.v > 20 && r() < dt * 9) spark(S.x - 20, S.y + 7, 2, 1, [C.lav, C.peri], 14);
  // 되풀이되는 바닥
  roadM.position.x = gx; bits.position.x = Math.floor(gx / 40) * 40; via.position.x = Math.floor(gx / 56) * 56;
  for (const l of layers) {
    const o = Math.round(gx * (1 - l.f)), rel = gx - o;
    l.m.forEach((m, i) => { m.position.x = o + (Math.floor((rel - 165) / l.span) + i) * l.span; });
  }
  for (const c of clouds) { c.userData.x = (c.userData.x + c.userData.v * dt) % 330; const x = (c.userData.x - gx * .05 % 330 + 660) % 330; c.position.set(gx + Math.round(x) - 165, Math.round(c.userData.y - 330 * SIN / COS + camY * .5), 0); }
  // 전철
  trainWait -= dt;
  if (trainWait < 0 && !train.visible) { train.visible = true; trainX = 230; }
  if (train.visible) { trainX -= dt * 150; train.position.x = gx + Math.round(trainX); if (trainX < -480) { train.visible = false; trainWait = 9 + r() * 12; } }
  // 꽃잎
  for (let i = 0; i < N; i++) {
    const d = dotV[i];
    if (d.petal) {
      if (d.y < 1 || d.x < camX - 100 || d.x > camX + 140) Object.assign(d, { x: camX - 80 + r() * 210, y: d.y === -999 ? r() * 120 : 60 + r() * 90, z: -30 + r() * 50, vx: -14 - r() * 16, vy: -9 - r() * 12, c: r() < .75 ? C.pink : C.white, p: r() * 6 });
      d.x += (d.vx + Math.sin(time * 2 + d.p) * 12) * dt; d.y += d.vy * dt;
    } else if (d.life > 0) { d.life -= dt; d.vy -= 190 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } else d.y = -999;
    dotG.attributes.position.setXYZ(i, Math.round(d.x) + .5, d.y, d.z);
    if (d.c) { tmpC.set(d.c); dotG.attributes.color.setXYZ(i, tmpC.r, tmpC.g, tmpC.b); }
  }
  dotG.attributes.position.needsUpdate = dotG.attributes.color.needsUpdate = true;
  // 빛
  daylight(mode === 'title' ? .2 + (time / 50) % 4 : .1 + S.x / 4200);
  sun.target.position.set(gx, 40, -10); sun.position.copy(sun.target.position).addScaledVector(now.dir, 330);
  const L = street.filter(s => s.lamp !== undefined && Math.abs(s.lamp - gx) < 160).sort((a, b) => Math.abs(a.lamp - gx) - Math.abs(b.lamp - gx));
  lampLights.forEach((l, i) => { l.intensity = L[i] ? now.night * 150 : 0; if (L[i]) l.position.set(L[i].lamp, 50, -14); });
  view.look.uniforms.uTime.value = time;
}

// ---------- 글씨 (180칸 화면에 그대로) ----------
const hud = view.hud, H = hud.getContext('2d');
function text(s, x, y, col, al = 'left', sc = 1) {
  H.font = 12 * sc + 'px Galmuri11'; H.textBaseline = 'alphabetic';
  const w = Math.round(H.measureText(s).width);
  x = Math.round(al === 'center' ? x - w / 2 : al === 'right' ? x - w : x); y = Math.round(y);
  H.fillStyle = C.ink;
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2], [-1, 1]]) H.fillText(s, x + a * (sc > 1 ? sc : 1), y + b * (sc > 1 ? sc : 1));
  H.fillStyle = col; H.fillText(s, x, y);
}
function panel(x, y, w, h, bg = C.night, bd = C.lav) { H.fillStyle = C.ink; H.fillRect(x - 1, y - 1, w + 2, h + 3); H.fillStyle = bd; H.fillRect(x, y, w, h); H.fillStyle = bg; H.fillRect(x + 1, y + 1, w - 2, h - 2); }
const HEART = ['.xx.xx.', 'xoxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
function heart(x, y, on) { HEART.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') { H.fillStyle = on ? (c === 'o' ? C.cream : C.coral) : C.indigo; H.fillRect(x + i, y + j, 1, 1); } })); }
function speaker(x, y) { H.fillStyle = C.ink; H.fillRect(x - 1, y - 1, 11, 11); H.fillStyle = mute ? C.peri : C.cream; H.fillRect(x + 1, y + 3, 2, 3); H.fillRect(x + 3, y + 2, 1, 5); H.fillRect(x + 4, y + 1, 1, 7); if (!mute) { H.fillRect(x + 6, y + 3, 1, 3); H.fillRect(x + 8, y + 2, 1, 5); } }
function paint() {
  const vh = view.vh, mid = VW / 2;
  H.clearRect(0, 0, VW, vh);
  H.imageSmoothingEnabled = false;
  for (const p of S.pops) { const [x, y] = view.toHud(p.x, p.y + p.t * 22); H.font = '12px Galmuri11'; const hw = H.measureText(p.text).width / 2 + 3; text(p.text, Math.max(hw, Math.min(VW - hw, x)), y, p.col, 'center'); }
  if (mode === 'run') for (const c of S.cust) if (!c.got && !c.sad) {   // 기다리는 손님 머리 위 말풍선
    const [x, y0] = view.toHud(c.x, 36, -23), y = y0 - 14 - Math.round(Math.abs(Math.sin(time * 5)) * 2), hot = Math.abs(c.x - S.x) < 44;
    if (x < -10 || x > VW + 10) continue;
    panel(x - 7, y, 14, 12, hot ? C.gold : C.white, hot ? C.white : C.lav);
    H.fillStyle = C.ink; H.fillRect(x - 1, y + 13, 3, 1); H.fillRect(x, y + 14, 1, 1);
    H.fillStyle = C.brown; H.fillRect(x - 4, y + 3, 8, 6); H.fillStyle = C.sand; H.fillRect(x - 3, y + 4, 6, 4); H.fillStyle = C.red; H.fillRect(x - 1, y + 3, 2, 6);
  }
  if (mode !== 'title') {
    text(S.cash.toLocaleString('en-US') + '원', 6, 17, C.cream);
    for (let i = 0; i < 3; i++) heart(VW - 45 + i * 9, 9, i < S.hp);
    if (S.combo > 1 && mode === 'run') { text(S.combo + '연속', 6, 32, S.combo >= 12 ? C.pink : S.combo >= 4 ? C.gold : C.pale); const m = Math.min(5, 1 + Math.floor(S.combo / 4)); if (m > 1) text('x' + m, 52, 32, C.coral); }
  }
  speaker(VW - 15, 8);
  if (mode === 'title') {
    const y = Math.round(vh * .2);
    text('노원', mid - 2, y, C.cream, 'center', 2);
    text('배달왕', mid, y + 41, C.gold, 'center', 3);
    if (best) text('최고 ' + best.toLocaleString('en-US') + '원', mid, y + 60, C.pale, 'center');
    if (Math.floor(time * 1.7) % 3) text('화면을 눌러 출발', mid, vh - 52, C.white, 'center');
  }
  if (mode === 'title' || (mode === 'run' && S.t < 5)) {
    panel(6, vh - 38, 80, 30, C.navy, C.cyan); text('점프', 46, vh - 19, C.ice, 'center');
    panel(94, vh - 38, 80, 30, C.maroon, C.coral); text('던지기', 134, vh - 19, C.cream, 'center');
  }
  if (mode === 'over' && S.over > .7) {
    const y = Math.round(vh * .24);
    panel(20, y, 140, 112);
    text('오늘 장사 끝!', mid, y + 20, C.gold, 'center');
    text('번 돈', 32, y + 42, C.lav); text(S.cash.toLocaleString('en-US') + '원', 148, y + 42, C.cream, 'right');
    text('배달', 32, y + 58, C.lav); text(S.done + '번', 148, y + 58, C.white, 'right');
    text('최고 연속', 32, y + 74, C.lav); text(S.top + '번', 148, y + 74, C.white, 'right');
    text(S.record ? '새 기록!' : '최고 ' + best.toLocaleString('en-US') + '원', mid, y + 96, S.record ? C.pink : C.pale, 'center');
    if (S.over > 1.2 && Math.floor(time * 1.7) % 3) text('눌러서 다시 출발', mid, vh - 30, C.white, 'center');
  }
}

// ---------- 조작 ----------
function press(right) {
  if (mode === 'title') start();
  else if (mode === 'over') { if (S.over > 1.2) start(); }
  else right ? toss() : jump();
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', e => {
  const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * VW, y = (e.clientY - b.top) / b.height * view.vh;
  if (x > VW - 26 && x < VW + 4 && y < 28 && y > -4) { mute = !mute; store.set('ride_mute', mute ? '1' : '0'); beep([523, 784]); return; }
  press(e.clientX > innerWidth / 2);
});
addEventListener('pointerup', e => { if (e.clientX <= innerWidth / 2) S.hold = false; });
addEventListener('pointercancel', () => { S.hold = false; });
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'KeyW', 'KeyZ'].includes(e.code)) { e.preventDefault(); if (!e.repeat) press(false); }
  else if (['ArrowRight', 'KeyX', 'KeyD', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) press(true); }
  else if (e.code === 'KeyM') { mute = !mute; store.set('ride_mute', mute ? '1' : '0'); }
});
addEventListener('keyup', e => { if (['Space', 'ArrowUp', 'KeyW', 'KeyZ'].includes(e.code)) S.hold = false; });
addEventListener('resize', () => view.resize());

const WATER = -6 * COS - 39.6 * SIN;                  // 냇물이 시작되는 줄
clearRun(); resetStreet(); grow();
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (!game.hand) tick(dt);
}
function tick(dt) { step(dt); paint(); view.draw(scene, WATER); }
// 시험용 손잡이
const game = globalThis.game = { hand: false, scene, WATER, tick, press, view, get S() { return S; }, get mode() { return mode; }, set camPos(v) { S.x = v; }, get street() { return street.length; } };
requestAnimationFrame(frame);
