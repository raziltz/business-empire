// 거리 만들기: 건물, 나무, 가로등, 먼 풍경, 장애물, 사람, 스쿠터
import * as THREE from './three.min.js';
import { TILT, SIN, COS } from './render.js';

export const rnd = seed => () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(.5, 14, 10), TUBE = new THREE.CylinderGeometry(.5, .5, 1, 14), CONE = new THREE.ConeGeometry(.5, 1, 14);
const glow = { value: 0 };                            // 창문 불빛 세기 (밤일수록 1)
export const setGlow = v => { glow.value = v; };

// 한 덩어리로 합치는 재료. em: 0 보통, 0~1 밤에 켜지는 불, 2 항상 켜진 불, 음수는 주인공이 눈에 띄게 살짝 밝힘
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
MAT.onBeforeCompile = s => {
  s.uniforms.uGlow = glow;
  s.vertexShader = 'attribute float em; varying float vEm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm=em;');
  s.fragmentShader = 'varying float vEm; uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
    'totalEmissiveRadiance += vColor.rgb*(vEm<0.?-vEm:vEm>1.5?1.:vEm*uGlow*1.25);');
};

export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); }
  add(geo, x, y, z, w, h, d, col, em = 0, rz = 0, rx = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, c = new THREE.Color(col), v = new THREE.Vector3();
    this.q.setFromEuler(new THREE.Euler(rx, 0, rz));
    this.m.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(w, h, d));
    const nm = new THREE.Matrix3().getNormalMatrix(this.m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(this.m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.e.push(em);
    }
    return this;
  }
  // 바닥 가운데 기준 상자
  box(x, y, z, w, h, d, col, em, rz) { return this.add(BOX, x, y + h / 2, z, w, h, d, col, em, rz); }
  ball(x, y, z, w, h, d, col, em) { return this.add(BALL, x, y, z, w, h, d, col, em); }
  tube(x, y, z, w, h, col, em, rx = 0, rz = 0) { return this.add(TUBE, x, y, z, w, h, w, col, em, rz, rx); }
  cone(x, y, z, w, h, col, em) { return this.add(CONE, x, y + h / 2, z, w, h, w, col, em); }
  geo() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['em', this.e, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    return g;
  }
  mesh(shadow = true) {
    const m = new THREE.Mesh(this.geo(), MAT);
    m.castShadow = shadow; m.receiveShadow = true;
    return m;
  }
}

// ---------- 간판: 글씨를 1:1 픽셀로 그려 카메라를 똑바로 보게 세운다 ----------
const signs = new Map();
export function signMesh(text, fg, bg, border) {
  const key = text + fg + bg;
  let s = signs.get(key);
  if (!s) {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    x.font = '12px Galmuri11';
    const w = Math.ceil(x.measureText(text).width) + 7, W = w + (w & 1), H = 18;
    c.width = W; c.height = H;
    x.fillStyle = border || fg; x.fillRect(0, 0, W, H);
    x.fillStyle = bg; x.fillRect(1, 1, W - 2, H - 2);
    x.font = '12px Galmuri11'; x.textBaseline = 'alphabetic'; x.fillStyle = fg;
    x.fillText(text, 4, 13);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    s = { geo: new THREE.PlaneGeometry(W, H), mat: new THREE.MeshBasicMaterial({ map: t }), W, H };
    signs.set(key, s);
  }
  const m = new THREE.Mesh(s.geo, s.mat);
  m.rotation.x = -TILT;
  m.userData.W = s.W;
  return m;
}
export function placeSign(m, x, y, z) {
  const v = Math.round(y * COS - z * SIN);            // 세로도 격자에 딱 맞게
  m.position.set(Math.round(x), (v + z * SIN) / COS, z);
  return m;
}

// ---------- 빛 (외곽선이 안 생기는 1번 층) ----------
const fxMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export const FX = { beam: fxMat('#c98a3c'), pool: fxMat('#d9943f'), head: fxMat('#e8d58a') };
const beamGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-2, 0, 0, 2, 0, 0, 20, -52, 0, -2, 0, 0, 20, -52, 0, -20, -52, 0], 3));
const poolGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const fx = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.scale.set(sx, sy, sz); a.layers.set(1); return a; };
export const headBeam = () => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 58, -14, 0, 58, 9, 0], 3)); return fx(g, FX.head, 0, 0, 0); };

const WALL = [['#c99a6b', '#9c6b47'], ['#a8324a', '#6b2340'], ['#8389cf', '#5f5aa6'], ['#ecc9a0', '#c99a6b'], ['#39966a', '#1f6358'], ['#b3bde8', '#8389cf'], ['#9c6b47', '#6b4636'], ['#f58a5b', '#a8324a']];
const SHOPS = [['치킨', '#fdeba8', '#a8324a'], ['분식', '#eef3ff', '#e0524f'], ['편의점', '#eef3ff', '#1f6358'], ['노래방', '#f49ac1', '#1b1736'], ['약국', '#eef3ff', '#39966a'], ['PC방', '#a6ecec', '#1b1736'], ['미용실', '#7a2f7c', '#f49ac1'], ['부동산', '#1b1736', '#fbc36b'], ['국밥', '#3a1730', '#fdeba8'], ['세탁소', '#eef3ff', '#2483ad'], ['꽃집', '#eef3ff', '#c2559f'], ['빵집', '#6b4636', '#ecc9a0'], ['호프', '#fbc36b', '#3b2a2a']];
export const FRONT = -40;                             // 건물 앞면 z

export function building(r, x0) {
  const b = new Build(), g = new THREE.Group(), w = 52 + 2 * Math.floor(r() * 17), fl = 2 + Math.floor(r() * 5), h = 30 + fl * 19, [c1, c2] = WALL[Math.floor(r() * WALL.length)], d = 34, z = FRONT - d / 2, x = w / 2;
  b.box(x, 0, z, w, h, d, c1);
  b.box(x, 0, z + .8, w + 1.6, 4, d, c2);
  // 1층 가게
  const [name, fg, bg] = SHOPS[Math.floor(r() * SHOPS.length)], lit = r() < .85;
  b.box(x - 6, 5, FRONT, w - 22, 17, 2, lit ? '#fbc36b' : '#2c2456', lit ? .9 : 0);
  for (let i = 0; i < 3; i++) b.box(x - 6 - (w - 22) / 2 + (i + .5) * (w - 22) / 3, 5, FRONT + 1.2, 1.4, 17, 1, c2);
  b.box(x - 6, 5, FRONT + 1.4, w - 22, 3, 1.6, c2);
  b.box(w - 10, 3, FRONT, 11, 19, 2, '#3b2a2a').box(w - 10, 4, FRONT + 1, 8, 16, 1.4, lit ? '#fdeba8' : '#443a7c', lit ? .7 : 0);
  // 차양
  const sc = ['#e0524f', '#39966a', '#2483ad', '#c2559f', '#fbc36b'][Math.floor(r() * 5)], n = Math.floor((w - 18) / 5);
  for (let i = 0; i < n; i++) b.box(x - 6 - (n - 1) * 2.5 + i * 5, 21, FRONT + 5, 5, 3, 10, i & 1 ? '#eef3ff' : sc);
  // 위층 창문
  const cols = Math.floor((w - 8) / 13), sx = x - (cols - 1) * 6.5;
  for (let f = 0; f < fl; f++) {
    const y = 46 + f * 19;
    if (y + 11 > h) break;
    for (let i = 0; i < cols; i++) {
      const on = r() < .62, wx = sx + i * 13;
      b.box(wx, y, FRONT + .4, 9, 11, 1.6, on ? (r() < .8 ? '#fbc36b' : '#a6ecec') : '#443a7c', on ? .95 : 0);
      b.box(wx, y - 1.5, FRONT + 1.6, 11, 1.6, 3.4, c2).box(wx, y, FRONT + 1.4, 1, 11, 1, c2);
      if (on && r() < .2) b.box(wx - 2, y, FRONT + 1.5, 3, 7, .6, '#3a1730');            // 창가의 사람
      if (r() < .16) b.box(wx, y - 8, FRONT + 4, 9, 6, 7, '#b3bde8').tube(wx + 1, y - 5, FRONT + 7.6, 4, .8, '#5f5aa6', 0, Math.PI / 2);
      if (r() < .13) for (let k = 0; k < 3; k++) b.ball(wx - 3 + k * 3, y + 1, FRONT + 3.6, 4, 4, 4, k & 1 ? '#f49ac1' : '#39966a');
    }
  }
  // 옥상
  b.box(x, h, z, w + 3, 3, d + 3, c2);
  const roof = r();
  if (roof < .35) { b.box(x - 10, h + 3, z, 3, 5, 3, '#5f5aa6').box(x - 1, h + 3, z, 3, 5, 3, '#5f5aa6').tube(x - 5.5, h + 13, z, 15, 11, '#fbc36b').tube(x - 5.5, h + 19.5, z, 11, 2, '#f58a5b'); }
  else if (roof < .6) b.box(x + 8, h + 3, z, 20, 13, 16, c1).box(x + 8, h + 16, z, 22, 2, 18, c2).box(x + 5, h + 5, z + 8, 6, 8, 1, '#fdeba8', .8);
  else if (roof < .8) { b.tube(x + 6, h + 13, z, 1.6, 22, '#8389cf'); for (let i = 0; i < 3; i++) b.box(x + 6, h + 13 + i * 4, z, 13 - i * 3, 1.4, 1.4, '#8389cf'); }
  else for (let i = 0; i < 4; i++) b.ball(x - 15 + i * 10, h + 6, z + 6, 11, 9, 9, i & 1 ? '#39966a' : '#1f6358');
  g.add(b.mesh());
  const s = signMesh(name, fg, bg);
  g.add(placeSign(s, x0 + x - 6, 33.5, FRONT + 6));
  s.position.x -= x0;
  if (r() < .5 && fl > 2) {                            // 세로 돌출 간판
    const [n2, f2, b2] = SHOPS[Math.floor(r() * SHOPS.length)], t = signMesh(n2[0], f2, b2), u = signMesh(n2[1], f2, b2);
    g.add(placeSign(t, x0 + w - 6, 66, FRONT + 9), placeSign(u, x0 + w - 6, 66 - 18 / COS, FRONT + 9));
    t.position.x -= x0; u.position.x -= x0;
  }
  g.position.x = x0;
  g.userData = { w, h };
  return g;
}

export function lamp(x) {
  const b = new Build(), g = new THREE.Group();
  b.box(0, 3, -22, 5, 3, 5, '#2c2456').tube(0, 32, -22, 2, 56, '#443a7c').box(6, 59, -22, 14, 2, 2.4, '#443a7c').box(11, 56, -22, 8, 3, 4, '#fdeba8', 1);
  g.add(b.mesh(), fx(beamGeo, FX.beam, 11, 56, -21), fx(poolGeo, FX.pool, 11, 3.4, -20, 24, 1, 16));
  g.position.x = x;
  return g;
}
export function tree(r, x) {
  const b = new Build(), pink = r() < .7, P = pink ? ['#f49ac1', '#c2559f', '#eef3ff'] : ['#7cc576', '#39966a', '#c9e68b'];
  b.tube(0, 14, -27, 4, 24, '#6b4636').add(TUBE, 4, 27, -27, 2.4, 14, 2.4, '#6b4636', 0, -.6).add(TUBE, -4, 26, -27, 2.4, 13, 2.4, '#6b4636', 0, .6);
  b.box(0, 3, -27, 12, 2.4, 11, '#9c6b47');
  for (const [a, y, s, k] of [[-9, 34, 19, 1], [9, 35, 20, 1], [0, 40, 25, 0], [-4, 47, 17, 0], [6, 46, 15, 0], [-7, 44, 7, 2], [3, 50, 7, 2]]) b.ball(a + r() * 3, y, -27 + (k === 2 ? 7 : r() * 5), s, s * .82, s * .8, P[k]);
  const m = b.mesh();
  m.position.x = x;
  return m;
}
export function prop(r, x) {
  const b = new Build(), k = Math.floor(r() * 4);
  if (k === 0) { b.box(0, 3, -31, 14, 27, 10, '#e0524f').box(-1.5, 14, -25.8, 9, 13, 1, '#a6ecec', 1); for (let i = 0; i < 6; i++) b.box(-4 + i % 3 * 3, 15 + (i > 2 ? 6 : 0), -25, 2, 4, 1, ['#fbc36b', '#39966a', '#2483ad'][i % 3], .6); b.box(-1.5, 6, -25.8, 9, 4, 1, '#3a1730'); }
  else if (k === 1) { b.box(0, 9, -29, 26, 2, 8, '#c99a6b').box(0, 15, -33, 26, 6, 2, '#9c6b47'); for (const i of [-10, 10]) b.box(i, 3, -29, 2, 6, 7, '#443a7c'); }
  else if (k === 2) { b.box(0, 3, -29, 11, 15, 9, '#e0524f').box(0, 18, -29, 12, 3, 10, '#a8324a').box(0, 13, -24, 7, 1.6, 1, '#1b1736'); }
  else for (let i = 0; i < 3; i++) b.box(-9 + i * 9, 3, -30, 7, 6, 7, '#9c6b47').ball(-9 + i * 9, 12, -30, 9, 9, 8, ['#f49ac1', '#fbc36b', '#e0524f'][i]);
  const m = b.mesh();
  m.position.x = x;
  return m;
}

// 길: 넓은 판 몇 장. 차선은 따로
export function road() {
  const b = new Build(), W = 460;
  b.box(0, -10, -30, W, 13, 24, '#8389cf').box(0, -10, -17, W, 13.4, 2.4, '#b3bde8');
  b.box(0, -10, 10, W, 10, 53, '#443a7c').box(0, -10, 37.6, W, 13, 4, '#8389cf');
  b.box(0, -26, -70, W, 26, 60, '#1b1736');
  return b.mesh(false);
}
export function roadBits() {                          // 40칸마다 되풀이되는 무늬
  const b = new Build();
  for (let i = -6; i <= 6; i++) {
    const x = i * 40;
    b.box(x, .05, 13, 18, .3, 2, '#fdeba8').box(x, 3.05, -30, 1, .2, 24, '#5f5aa6').box(x + 20, 3.05, -30, 1, .2, 24, '#5f5aa6');
    b.box(x, 3, 38, 2.4, 10, 2.4, '#443a7c').box(x + 20, 3, 38, 1.6, 9, 1.6, '#443a7c');
  }
  b.box(0, 12, 38, 520, 1.8, 2, '#5f5aa6').box(0, 7, 38, 520, 1.2, 1.4, '#5f5aa6');
  return b.mesh();
}

// ---------- 먼 풍경 ----------
export function farApts(seed, W, hMin, hMax, col, col2, z) {
  const r = rnd(seed), b = new Build();
  for (let x = 0; x < W; ) {
    const w = 20 + Math.floor(r() * 16), h = hMin + Math.floor(r() * (hMax - hMin));
    b.box(x + w / 2, -20, z, w, h + 20, 16, col).box(x + w / 2, h, z, w * .4, 5, 10, col2);
    for (let y = 8; y < h - 6; y += 7) for (let i = 4; i < w - 3; i += 6) b.box(x + i, y, z + 8, 3, 4, .6, r() < .45 ? '#fbc36b' : col2, r() < .5 ? .75 : 0);
    x += w + Math.floor(r() * 10);
  }
  return b.mesh(false);
}
export function mountain(W, z) {
  const b = new Build();
  for (const [x, w, h, c] of [[60, 210, 92, '#443a7c'], [170, 180, 128, '#2c2456'], [285, 220, 100, '#443a7c'], [400, 200, 116, '#2c2456'], [W + 60, 210, 92, '#443a7c']]) b.add(CONE, x, h / 2 - 6, z, w, h, 40, c);
  for (const x of [170, 400]) b.ball(x, 112, z + 4, 26, 20, 14, '#5f5aa6').ball(x + 14, 104, z + 5, 17, 14, 10, '#5f5aa6'); // 바위 봉우리
  return b.mesh(false);
}
export function viaduct() {
  const b = new Build();
  b.box(0, 84, -100, 560, 8, 22, '#5f5aa6').box(0, 92, -89, 560, 4, 1.6, '#8389cf');
  for (let i = -5; i <= 5; i++) b.box(i * 56, 0, -100, 9, 84, 12, '#443a7c').box(i * 56, 78, -100, 20, 6, 16, '#443a7c').tube(i * 56 + 28, 108, -108, 1.6, 34, '#443a7c');
  return b.mesh(false);
}
export function train() {
  const b = new Build();
  for (let c = 0; c < 5; c++) {
    const x = c * 62;
    b.box(x, 95, -99, 59, 20, 15, '#b3bde8').box(x, 98, -91, 59.4, 3, 1, '#2483ad').box(x, 115, -99, 52, 2.4, 12, '#5f5aa6');
    for (let i = 0; i < 6; i++) b.box(x - 24 + i * 9.6, 104, -91, 6.4, 7, 1, i % 3 === 1 ? '#a6ecec' : '#fdeba8', 1);
  }
  return b.mesh(false);
}
export function cloud(r) {
  const b = new Build();
  for (let i = 0; i < 5; i++) b.ball(-22 + i * 11, r() * 4 + (i === 2 ? 4 : 0), -330, 20 + r() * 8, 9 + r() * 6, 8, '#b3bde8');
  return b.mesh(false);
}

// ---------- 장애물 (w: 폭, h: 높이, top: 위에 올라탈 수 있는지) ----------
export const OBST = {
  cone: { w: 9, h: 13, make: b => b.box(0, 0, 0, 11, 2, 11, '#a8324a').cone(0, 1.5, 0, 9, 14, '#f58a5b').tube(0, 7, 0, 6, 2.6, '#eef3ff') },
  fence: { w: 20, h: 16, make: b => { b.box(-8, 0, 0, 2.4, 13, 7, '#5f5aa6').box(8, 0, 0, 2.4, 13, 7, '#5f5aa6'); for (let i = 0; i < 5; i++) b.box(-9 + i * 4.5, 8, 1, 4.5, 7, 3, i & 1 ? '#eef3ff' : '#e0524f'); b.ball(0, 17, 1, 5, 5, 5, '#fbc36b', 2); } },
  crates: { w: 22, h: 24, top: 1, make: b => { for (const [x, y] of [[-6, 0], [6, 0], [0, 12]]) b.box(x, y, 0, 11.4, 11.6, 11, '#c99a6b').box(x, y + 4.6, .4, 11.8, 2, 11, '#fbc36b').box(x + 2, y + 1, 5.7, 3, 2.4, .6, '#6b4636'); } },
  car: {
    w: 58, h: 25, top: 1, make: (b, c) => {
      b.box(0, 5, 0, 58, 11, 22, c).box(-2, 16, 0, 34, 9, 19, c).box(-2, 17, 0, 30, 6.4, 19.8, '#a6ecec', .25).box(-2, 16.5, 0, 2, 8, 20.2, c);
      b.box(29, 9, 6, 1.4, 3.4, 5, '#fdeba8', 2).box(-29, 9, 6, 1.4, 3.4, 5, '#e0524f', 2).box(0, 5, .3, 59, 2.4, 22.4, '#3b2a2a').box(4, 12, 11.2, 4, 1.2, .8, '#eef3ff');
      for (const x of [-18, 18]) b.tube(x, 5, 9.4, 11, 4, '#1b1736', 0, Math.PI / 2).tube(x, 5, 11.6, 5, 1, '#b3bde8', 0, Math.PI / 2);
      if (c === '#fbc36b') b.box(-2, 25, 0, 12, 4, 6, '#eef3ff', 2);
    },
  },
};
const obstGeo = new Map();
export function obstacle(kind, col = '') {
  const k = kind + col;
  if (!obstGeo.has(k)) { const b = new Build(); OBST[kind].make(b, col); obstGeo.set(k, b.geo()); }
  const m = new THREE.Mesh(obstGeo.get(k), MAT);
  m.castShadow = m.receiveShadow = true;
  return m;
}

const PEOPLE = [['#e0524f', '#3b2a2a'], ['#2483ad', '#6b4636'], ['#c2559f', '#1b1736'], ['#39966a', '#b3bde8'], ['#fbc36b', '#3a1730']];
export function customer(r) {
  const [shirt, hair] = PEOPLE[Math.floor(r() * PEOPLE.length)], g = new THREE.Group(), b = new Build(), long = r() < .5;
  b.box(-2.2, 0, 0, 3, 7, 3.4, '#2c2456').box(2.2, 0, 0, 3, 7, 3.4, '#2c2456').box(0, 7, 0, 9, 10, 6, shirt);
  b.ball(0, 22, 0, 11, 11, 10, '#ecc9a0').ball(0, 24.4, -1, 12, 9, 11, hair);
  if (long) b.box(0, 14, -3.6, 11, 10, 3, hair);
  b.box(-2.3, 21, 4.6, 1.4, 2.2, 1, '#1b1736').box(2.3, 21, 4.6, 1.4, 2.2, 1, '#1b1736').box(0, 18.6, 4.4, 3, 1.2, 1, '#a8324a');
  b.e.fill(-.3);
  g.add(b.mesh());
  const arm = (s) => { const a = new Build(); a.box(0, 0, 0, 2.8, 10, 3, shirt).ball(0, 11, 0, 3.6, 3.6, 3.6, '#ecc9a0'); const m = a.mesh(); m.position.set(s * 5.6, 15, 0); g.add(m); return m; };
  g.userData.arms = [arm(-1), arm(1)];
  return g;
}
export function mark() {                              // 손님 발밑 조준판
  const b = new Build();
  for (const [x, z, w, d] of [[-8, 0, 2, 12], [8, 0, 2, 12], [0, -6, 18, 1.6], [0, 6, 18, 1.6]]) b.box(x, .3, z, w, .5, d, '#fbc36b', 2);
  b.cone(0, 0, 0, .1, .1, '#fbc36b');
  return b.mesh(false);
}
const coinGeo = new Build().tube(0, 0, 0, 7, 2, '#fbc36b', .5, Math.PI / 2).tube(0, 0, 0, 4, 2.6, '#f58a5b', .4, Math.PI / 2).geo();
export const coin = () => { const m = new THREE.Mesh(coinGeo, MAT); m.castShadow = true; return m; };
const parcelGeo = new Build().box(0, -4, 0, 9, 8, 7, '#ecc9a0', .2).box(0, -4, .2, 2, 8.4, 7.4, '#e0524f', .2).geo();
export const parcel = () => { const m = new THREE.Mesh(parcelGeo, MAT); m.castShadow = true; return m; };

// ---------- 스쿠터와 배달원 ----------
export function rider() {
  const g = new THREE.Group(), body = new THREE.Group(), b = new Build(), M = '#4fc0d6', D = '#2483ad';
  b.box(-1, 6, 0, 22, 3.4, 8, D).box(-8, 8, 0, 14, 7, 9, M).ball(-14, 11, 0, 9, 8, 9, M).box(-7, 15, 0, 13, 2.6, 7, '#3b2a2a');
  b.add(BOX, 11, 13, 0, 3.6, 19, 8, M, 0, .28).box(7.6, 22, 0, 3, 3, 13, '#1b1736').ball(11, 21, 0, 6, 6, 6, '#eef3ff').ball(13.6, 20.6, 0, 3.4, 3.8, 4, '#fdeba8', 2).box(-18, 10, 0, 1.6, 3, 5, '#e0524f', 2);
  // 배달통
  b.box(-15, 18, 0, 14, 14, 13, '#e0524f').box(-15, 31, 0, 15, 2, 14, '#a8324a').box(-15, 22, 6.7, 8, 6, .6, '#fdeba8', .4).box(-17, 23.6, 7.1, 2, 3, .5, '#a8324a').box(-13.4, 23.6, 7.1, 2, 3, .5, '#a8324a');
  // 사람
  b.add(BOX, -1, 17, 3.4, 11, 4.4, 4, '#2c2456', 0, -.15).add(BOX, 4.4, 12.4, 3.4, 3.8, 9, 4, '#2c2456', 0, .1).box(5.6, 8.6, 3.4, 6, 2.6, 4.4, '#eef3ff');
  b.add(BOX, -3, 24, 0, 8.6, 13, 8, '#fbc36b', 0, -.16).add(BOX, 2.8, 24.6, 4.4, 10, 3, 3, '#f58a5b', 0, -.18);
  b.ball(0, 36, 0, 13, 12.6, 12, '#eef3ff').box(4.2, 33.6, 0, 5, 5, 9, '#2c2456').box(5.6, 35.6, 0, 3, 1.4, 9.2, '#a6ecec', .5).box(-1, 38, 0, 11, 2, 12.4, '#e0524f');
  b.e = b.e.map(e => e || -.42);
  body.add(b.mesh());
  const wheel = x => { const w = new Build(); w.tube(0, 0, 0, 11, 4.4, '#1b1736', 0, Math.PI / 2).tube(0, 0, 0, 6, 5, '#b3bde8', 0, Math.PI / 2).box(0, -3.4, 2.4, 1.6, 6.8, .8, '#5f5aa6'); const m = w.mesh(); m.position.set(x, 5.5, 0); body.add(m); return m; };
  g.userData = { body, wheels: [wheel(-13), wheel(14)] };
  const sc = new Build(); for (let i = 0; i < 3; i++) sc.box(-4 - i * 4, 0, 0, 4.4, 3 - i * .4, 3, '#e0524f');
  const scarf = sc.mesh(); scarf.position.set(-3, 29.5, 0); body.add(scarf); g.userData.scarf = scarf;
  const hb = headBeam(); hb.position.set(15, 20, 2); body.add(hb);
  g.add(body);
  return g;
}
