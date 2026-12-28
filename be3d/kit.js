// 입체 부품 상자: 상자, 공, 기둥을 한 덩어리로 합쳐서 가볍게 그린다
import * as THREE from './three.min.js';
import { TILT, SIN, COS } from './view.js';

export const rnd = s => { s = (s * 7919 + 17) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646); };
const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(.5, 12, 9), TUBE = new THREE.CylinderGeometry(.5, .5, 1, 14), CONE = new THREE.ConeGeometry(.5, 1, 14), PYR = new THREE.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4);
// 박공지붕 (삼각 기둥)
const GABLE = (() => {
  const a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5];
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3));
  g.computeVertexNormals(); return g;
})();

export const U = { glow: { value: 0 }, fill: { value: 0 }, flash: { value: 0 } };
// em(빛): 0 없음 / 0~1 밤에 켜짐 / 2 항상 켜짐 / 3~4 두드리면 차례로 켜지는 내 건물 창문 / 음수 그늘에서도 잘 보이게
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
MAT.onBeforeCompile = s => {
  s.uniforms.uGlow = U.glow; s.uniforms.uFill = U.fill; s.uniforms.uPop = U.flash;
  s.vertexShader = 'attribute float em; varying float vEm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm=em;');
  s.fragmentShader = 'varying float vEm; uniform float uGlow,uFill,uPop;\n' + s.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\nbool win=vEm>2.9; bool on=win&&(vEm-3.)<uFill; if(win&&!on) diffuseColor.rgb=vec3(.045,.06,.16); if(on) diffuseColor.rgb=mix(vColor.rgb,vec3(1.,.95,.7),uPop);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += win?(on?vColor.rgb*(.85+uPop):vec3(0.)):vColor.rgb*(vEm<0.?-vEm:vEm>1.5?1.:vEm*uGlow*1.25);');
};

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _n = new THREE.Matrix3(), _c = new THREE.Color(), flat = new Map();
export class Build {
  constructor(em = 0) { this.p = []; this.n = []; this.c = []; this.e = []; this.em = em; }
  add(geo, x, y, z, w, h, d, col, em = this.em, rz = 0, rx = 0, ry = 0) {
    let g = flat.get(geo);
    if (!g) flat.set(geo, g = geo.index ? geo.toNonIndexed() : geo);
    const P = g.attributes.position, N = g.attributes.normal, c = _c.set(col);
    _m.compose(_v.set(x, y, z).clone(), _q.setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w, h, d));
    _n.getNormalMatrix(_m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b); this.e.push(em);
    }
    return this;
  }
  box(x, y, z, w, h, d, col, em, rz, rx, ry) { return this.add(BOX, x, y + h / 2, z, w, h, d, col, em, rz, rx, ry); }   // y는 바닥
  mid(x, y, z, w, h, d, col, em, rz, rx, ry) { return this.add(BOX, x, y, z, w, h, d, col, em, rz, rx, ry); }           // y는 가운데
  ball(x, y, z, w, h, d, col, em, rz) { return this.add(BALL, x, y, z, w, h, d, col, em, rz); }
  tube(x, y, z, w, h, col, em, rx = 0, rz = 0) { return this.add(TUBE, x, y, z, w, h, w, col, em, rz, rx); }
  post(x, y, z, w, h, col, em) { return this.add(TUBE, x, y + h / 2, z, w, h, w, col, em); }
  cone(x, y, z, w, h, col, em) { return this.add(CONE, x, y + h / 2, z, w, h, w, col, em); }
  pyr(x, y, z, w, h, d, col, em) { return this.add(PYR, x, y + h / 2, z, w, h, d, col, em); }
  gable(x, y, z, w, h, d, col, em) { return this.add(GABLE, x, y, z, w, h, d, col, em); }
  geo() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['em', this.e, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    return g;
  }
  mesh(shadow = true) { return mesh(this.geo(), shadow); }
}
export function mesh(geo, shadow = true) { const m = new THREE.Mesh(geo, MAT); m.castShadow = shadow; m.receiveShadow = true; return m; }
const kept = new Map();
// 여러 번 쓰는 모양은 한 번만 만든다
export function keep(key, make) { let g = kept.get(key); if (!g) { const b = new Build(); make(b); g = b.geo(); g.userData.keep = true; kept.set(key, g); } return mesh(g); }
export function drop(o) { if (!o) return; o.removeFromParent(); o.traverse(m => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); }); }
export const group = (...a) => { const g = new THREE.Group(); a.forEach(x => x && g.add(x)); return g; };
// 화면 세로 v칸에 바닥이 오도록 놓는다 (z가 먼 배경용)
export const atV = (m, v, z) => { m.position.y = (v + z * SIN) / COS; m.position.z = z; return m; };

// 글씨나 작은 도트 그림을 1:1로 붙인 판. 언제나 카메라를 똑바로 본다
const boards = new Map();
export function board(key, W, H, paint) {
  let s = boards.get(key);
  if (!s) {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = W; c.height = H; paint(x);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(W, H); geo.userData.keep = true;
    s = { geo, mat: new THREE.MeshBasicMaterial({ map: t, alphaTest: .5 }) };
    boards.set(key, s);
  }
  const m = new THREE.Mesh(s.geo, s.mat); m.rotation.x = -TILT; m.userData = { W, H };
  return m;
}
export function sign(text, fg, bg) {
  const w = [...text].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 12 : 7), 0) + 7, W = w + (w & 1);
  return board(text + fg + bg, W, 18, x => {
    x.fillStyle = fg; x.fillRect(0, 0, W, 18); x.fillStyle = bg; x.fillRect(1, 1, W - 2, 16);
    x.font = '12px BeGalmuri'; x.textAlign = 'center'; x.fillStyle = fg; x.fillText(text, W / 2 + .5, 13);
  });
}
export function putBoard(m, x, v, z) { const hw = m.userData.W & 1 ? .5 : 0, hh = m.userData.H & 1 ? .5 : 0; m.position.set(Math.round(x) + hw, (Math.round(v) + hh + z * SIN) / COS, z); return m; }

// 빛줄기처럼 외곽선이 없는 것 (1번 층)
export const fxMat = (c, o = 0, add = true) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: add ? THREE.AdditiveBlending : 1, depthWrite: false, side: THREE.DoubleSide });
export const FX = { beam: fxMat('#c98a3c'), pool: fxMat('#d9943f') };
const keepG = g => { g.userData.keep = true; return g; };
const beamGeo = keepG(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 10, -30, 0, -1, 0, 0, 10, -30, 0, -10, -30, 0], 3)));
const poolGeo = keepG(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2));
export const fxQuad = keepG(new THREE.PlaneGeometry(1, 1)), dot = keepG(new THREE.BoxGeometry(1.1, 1.1, 1.1));
export const fx = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.scale.set(sx, sy, sz); a.layers.set(1); return a; };
export const lampLight = (x, y, z, k = 1) => group(fx(beamGeo, FX.beam, x, y, z, k, k * y / 30 / k, 1), fx(poolGeo, FX.pool, x, .4, z, 13 * k, 1, 9 * k));

// ---------- 사람 ----------  o: shirt, pants, hair, skin, long, tie, suit, old, cap
export function human(o) {
  const g = new THREE.Group(), k = JSON.stringify(o), sk = o.skin || '#ecc9a0', p = o.pants || '#2c2456', hair = o.hair || '#3b2a2a';
  const body = keep('b' + k, b => {
    b.em = -.22;
    b.box(0, 7, 0, 10, 11, 6.4, o.shirt);
    if (o.tie) b.box(0, 9, 3.1, 4, 9, .8, '#eef3ff').box(0, 9, 3.6, 1.8, 8, .8, '#e0524f');
    if (o.long) b.box(0, 13, -3.6, 12, 12, 3.4, hair);
    b.ball(0, 23.6, 0, 13, 12.6, 11.4, o.red ? '#e0524f' : sk);
    if (o.bald) b.ball(-5, 24, -1, 4, 5, 9, hair).ball(5, 24, -1, 4, 5, 9, hair); else b.ball(0, 26.6, -1.2, 14, 9.6, 12.4, hair).box(-5.6, 22, -1, 2.4, 5, 7, hair).box(5.6, 22, -1, 2.4, 5, 7, hair);
    if (o.cap) b.ball(0, 28.4, -.6, 14.4, 8, 13, o.cap).box(0, 27, 6.4, 11, 1.6, 5, o.cap);
    b.box(-2.8, 21.6, 5, 2, 3.2, 1.2, '#1b1736').box(2.8, 21.6, 5, 2, 3.2, 1.2, '#1b1736');
    if (o.angry) b.mid(-3, 26, 5.4, 4.4, 1.2, 1.4, '#1b1736', -.2, -.35).mid(3, 26, 5.4, 4.4, 1.2, 1.4, '#1b1736', -.2, .35).box(0, 18.6, 5, 4.4, 1.2, 1, '#1b1736');
    else b.box(0, 19, 5, 3, 1.1, 1, '#a8324a');
  });
  const limb = (key, x, y, w, h, c, end) => { const m = keep(key + k, b => { b.em = -.18; b.box(0, -h, 0, w, h, w + .6, c); if (end) b.box(0, -h - 1.4, end === p ? .8 : 0, w + .2, 2.4, w + (end === p ? 2 : .4), end === p ? '#1b1736' : end); }); m.position.set(x, y, 0); g.add(m); return m; };
  g.add(body);
  g.userData = { body, legs: [limb('l', -2.6, 8, 3.6, 6.4, p, p), limb('l', 2.6, 8, 3.6, 6.4, p, p)], arms: [limb('a', -6.4, 17, 3, 8, o.shirt, sk), limb('a', 6.4, 17, 3, 8, o.shirt, sk)] };
  return g;
}
export function walk(h, t, on = 1) {
  const { legs, arms, body } = h.userData, s = Math.sin(t * 9) * .75 * on;
  legs[0].rotation.x = s; legs[1].rotation.x = -s; arms[0].rotation.x = -s; arms[1].rotation.x = s;
  arms[0].rotation.z = -.12; arms[1].rotation.z = .12;
  body.position.y = Math.abs(Math.cos(t * 9)) * .8 * on;
}
export function car(col, kind) {
  return keep('car' + col + kind, b => {
    if (kind === 'truck') {                              // 황금 트럭
      b.box(-6, 5, 0, 34, 22, 18, '#fbc36b', -.35).box(-6, 27, 0, 35, 2, 19, '#fdeba8', -.35).box(16, 5, 0, 11, 14, 17, '#f58a5b', -.2).box(18, 12, 0, 8, 6, 17.6, '#a6ecec', .3);
      b.tube(-6, 16, 9.2, 13, 1.4, '#fdeba8', 2, Math.PI / 2).box(-9, 13, 9.6, 1.4, 6, 1, '#a8324a', -.2).box(-6, 13, 9.6, 1.4, 6, 1, '#a8324a', -.2).box(-3, 13, 9.6, 1.4, 6, 1, '#a8324a', -.2).box(-6, 16, 9.7, 10, 1.2, 1, '#a8324a', -.2).box(-7.5, 12.4, 9.6, 3, 1.2, 1, '#a8324a', -.2).box(-4.5, 12.4, 9.6, 3, 1.2, 1, '#a8324a', -.2);
    } else if (kind === 'limo') b.box(0, 4, 0, 62, 8, 17, '#1b1736', -.05).box(-3, 12, 0, 44, 7, 15, '#2c2456').box(-3, 12.6, 0, 40, 5, 15.8, '#fbc36b', .9).box(-10, 12, 0, 2, 7, 16.4, '#1b1736').box(6, 12, 0, 2, 7, 16.4, '#1b1736').box(0, 6, .2, 63, 1.4, 17.4, '#fbc36b', -.3);
    else b.box(0, 4, 0, 38, 8, 16, col).box(-1, 12, 0, 22, 7, 14, col).box(-1, 12.6, 0, 19, 5, 14.8, '#a6ecec', .3).box(-1, 12, 0, 1.8, 7, 15.2, col);
    const L = kind === 'limo' ? 31 : kind === 'truck' ? 21.6 : 19;
    b.box(L, 7, 5, 1, 3, 4, '#fdeba8', 2).box(kind === 'truck' ? -23 : -L, 7, 5, 1, 3, 4, '#e0524f', 2);
    for (const x of kind === 'limo' ? [-21, 21] : [-12, 12]) b.tube(x, 4, 7, 8.4, 3.6, '#1b1736', 0, Math.PI / 2).tube(x, 4, 8.8, 4, .8, '#b3bde8', 0, Math.PI / 2);
  });
}
