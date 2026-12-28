// 건물 7단계와 랜드마크 16개, 나무와 먼 풍경
import * as THREE from './three.min.js';
import { Build, rnd, group, atV, fx, fxMat, lampLight, keep, mesh, drop } from './kit.js';
const { PI, sin, cos, abs, max, min, round, floor } = Math;
const W0 = '#fbc36b', W1 = '#fdeba8', W2 = '#a6ecec';

// 창문 여러 개. my면 두드릴 때마다 하나씩 켜지는 내 건물 창문
function grid(b, r, my, x, y, z, w, h, nx, ny, ww, wh, frame) {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const X = x - w / 2 + (i + .5) * w / nx, Y = y + (j + .5) * h / ny - wh / 2, k = r();
    b.box(X, Y, z, ww, wh, 1.6, k < .75 ? W0 : k < .9 ? W1 : W2, my ? 3 + r() * .97 : k < .6 ? .95 : 0);
    if (frame) b.box(X, Y - 1.2, z + .5, ww + 1.6, 1.2, 2, frame);
  }
}
const lit = (my, r, v = .9) => my ? 3 + r() * .6 : v;

const HOUSE = [
  (b, r, my) => { // 초가집
    b.box(0, 0, -15, 58, 2, 36, '#9c6b47').box(0, 2, -15, 46, 17, 26, '#ecc9a0');
    for (const x of [-23, -9, 9, 23]) b.box(x, 2, -2, 2.6, 17, 2.6, '#6b4636');
    b.box(0, 3, -1.6, 14, 14, 1.4, W1, lit(my, r)).box(0, 3, -1, 1.2, 14, 1.4, '#6b4636').box(0, 9, -1, 14, 1.2, 1.4, '#6b4636');
    b.box(-16, 8, -1.6, 9, 7, 1.4, W0, lit(my, r)).box(16, 8, -1.6, 9, 7, 1.4, W0, lit(my, r)).box(-16, 8, -1, 1, 7, 1.4, '#6b4636').box(16, 8, -1, 1, 7, 1.4, '#6b4636');
    b.ball(0, 20, -15, 68, 15, 46, '#c99a6b').ball(0, 23, -15, 62, 20, 40, W0).ball(0, 30, -15, 34, 11, 22, W1);
    for (let i = -3; i < 4; i++) b.mid(i * 9, 24.5 - abs(i) * 1.6, 3, 1.4, 11, 2, '#9c6b47', 0, 0, -.6);
    for (const [x, s] of [[-30, 9], [-37, 7], [31, 8]]) b.ball(x, s * .55, 4, s, s * 1.1, s, '#6b4636').box(x, s, 4, s * .6, 1.4, s * .6, '#3b2a2a');
    return 34;
  },
  (b, r, my) => { // 기와집
    b.box(0, 0, -17, 78, 4, 42, '#8389cf').box(0, 4, -17, 62, 20, 30, '#eef3ff').box(0, 0, 6, 18, 2, 6, '#b3bde8');
    for (const x of [-30, -18, -6, 6, 18, 30]) b.post(x, 4, -1, 3, 20, '#a8324a');
    for (const x of [-24, -12, 0, 12, 24]) { b.box(x, 6, -2, 8.6, 15, 1.6, W1, lit(my, r)); for (const d of [-2, 2]) b.box(x + d, 6, -1.2, 1, 15, 1.4, '#6b4636'); b.box(x, 12, -1.2, 8.6, 1, 1.4, '#6b4636'); }
    b.box(0, 23, -1, 66, 3, 5, '#39966a');
    for (let i = 0; i < 6; i++) b.box(0, 26 + i * 2.6, -17, 86 - i * 11 + (i === 0 ? 4 : 0), 2.8, 48 - i * 7, i & 1 ? '#443a7c' : '#2c2456');
    for (let i = -10; i < 11; i++) b.mid(i * 4, 28, 6.4, 1.6, 3.4, 2, '#5f5aa6');
    for (const s of [-1, 1]) b.mid(s * 44, 29, 5, 12, 3, 7, '#443a7c', 0, s * .4).mid(s * 18, 43, -17, 6, 6, 5, '#5f5aa6', 0, s * .3);
    b.box(0, 41, -17, 36, 3.4, 5, '#5f5aa6');
    return 45;
  },
  (b, r, my) => { // 창고
    b.box(0, 0, -20, 74, 30, 38, '#e0524f'); for (let i = -9; i < 10; i++) b.box(i * 4, 0, -.8, 1, 30, 1, '#a8324a');
    b.gable(0, 30, -20, 80, 17, 42, '#5f5aa6').gable(0, 30, -20, 72, 14, 43, '#8389cf').box(0, 44, -20, 6, 4, 44, '#5f5aa6');
    b.box(-12, 0, -.6, 32, 21, 2, '#b3bde8'); for (let i = 0; i < 6; i++) b.box(-12, i * 3.4 + 1, .2, 32, 1.2, 1.6, '#8389cf');
    grid(b, r, my, 22, 6, -.4, 26, 22, 2, 2, 9, 7, '#6b2340'); b.tube(0, 36, 1.4, 8, 1.4, W0, lit(my, r), PI / 2);
    for (const [x, y, z] of [[33, 0, 8], [24, 0, 8], [29, 9, 8], [-33, 0, 7]]) b.box(x, y, z, 9, 9, 9, '#c99a6b').box(x, y + 3.6, z + .3, 9.3, 1.8, 9, W0);
    return 47;
  },
  (b, r, my) => { // 빌라
    b.box(0, 0, -16, 54, 58, 32, '#a8324a'); for (let j = 1; j < 15; j++) b.box(0, j * 4, .1, 54, .8, .6, '#6b2340');
    for (let f = 0; f < 3; f++) for (const x of [-14, 14]) { const y = 6 + f * 18; b.box(x, y + 2, .2, 19, 11, 1.4, f & 1 ? W0 : W1, lit(my, r)).box(x, y + 2, .8, 1.2, 11, 1.4, '#eef3ff').box(x, y - 1, 4, 23, 2, 8, '#ecc9a0').box(x, y + 1, 7.4, 23, 4, 1, '#ecc9a0'); if (r() < .6) b.ball(x + 6, y + 6, 6, 5, 5, 5, '#39966a'); }
    b.box(0, 0, 1, 8, 11, 2, '#3b2a2a').box(0, 58, -16, 58, 3, 35, '#ecc9a0').box(-14, 61, -18, 14, 9, 14, '#c99a6b').post(12, 64, -14, 13, 10, W0).post(12, 74, -14, 10, 2, '#f58a5b');
    for (const x of [8, 16]) b.box(x, 61, -14, 2, 4, 2, '#5f5aa6');
    return 76;
  },
  (b, r, my) => { // 오피스텔
    b.box(0, 0, -16, 46, 86, 32, '#2483ad').box(-19, 0, -14, 10, 90, 34, '#eef3ff').box(6, 86, -16, 26, 6, 22, '#164a75');
    grid(b, r, my, 5, 15, .4, 34, 68, 4, 8, 6.4, 5.4, '#164a75');
    for (let i = 0; i < 9; i++) b.box(-19, 10 + i * 9, 3.2, 4, 4, .8, W1, lit(my, r));
    b.box(4, 0, 0, 38, 12, 5, '#164a75').box(4, 1, 2.6, 32, 8, 1, W1, lit(my, r)).box(4, 12, 3, 42, 2, 10, W0).post(12, 92, -16, 1.8, 16, '#8389cf').box(12, 100, -16, 9, 1.4, 1.4, '#8389cf');
    return 108;
  },
  (b, r, my) => { // 아파트
    for (const [x, h] of [[-19, 92], [19, 106]]) {
      b.box(x, 0, -16, 32, h, 30, '#ecc9a0').box(x, h - 9, -15.6, 33, 9, 31.4, '#39966a').box(x, 0, .2, 3, h, 3, '#c99a6b').box(x + 6, h, -16, 12, 6, 12, '#1f6358');
      grid(b, r, my, x - 8, 12, .4, 13, h - 24, 2, floor((h - 24) / 9), 5, 5.4, '#c99a6b'); grid(b, r, my, x + 8, 12, .4, 13, h - 24, 2, floor((h - 24) / 9), 5, 5.4, '#c99a6b');
    }
    b.box(0, 0, 2, 76, 10, 6, '#9c6b47').box(0, 10, 2, 78, 1.6, 8, W0); for (let i = -4; i < 5; i++) b.ball(i * 9, 4, 8, 8, 7, 6, i & 1 ? '#39966a' : '#7cc576');
    return 112;
  },
  (b, r, my) => { // 대기업 사옥
    b.box(0, 0, -18, 66, 14, 40, '#1b1736').box(0, 14, -18, 52, 96, 32, '#164a75').box(-25, 14, -1, 3, 96, 3, '#4fc0d6').box(25, 14, -1, 3, 96, 3, '#4fc0d6');
    grid(b, r, my, 0, 18, -1.6, 46, 78, 6, 9, 5.6, 5.8, '#2c2456');
    b.box(0, 99, -1.4, 34, 8, 2, W1, 2).box(0, 101, -.2, 28, 4, 1, '#e0524f', -.3).box(0, 110, -18, 40, 8, 24, '#2483ad').post(0, 118, -18, 26, 2, '#b3bde8').post(14, 118, -18, 1.8, 22, '#eef3ff').ball(14, 141, -18, 4, 4, 4, '#e0524f', 2);
    b.box(0, 1, 2, 22, 11, 2, W1, lit(my, r)).box(0, 12, 6, 30, 2, 10, W0); for (const x of [-24, 24]) b.box(x, 2, 2, 14, 9, 1.4, W2, lit(my, r));
    return 142;
  },
];

// ---------- 랜드마크. 움직이는 부분은 tick에 ----------
function spinner(g, make, tick) { const b = new Build(); make(b); const m = b.mesh(); g.add(m); g.userData.ticks.push(t => tick(m, t)); return m; }
const cloudOn = (g, y, v, n = 2) => { for (let i = 0; i < n; i++) spinner(g, b => b.ball(0, 0, 0, 20, 7, 9, '#eef3ff').ball(7, 3, 0, 12, 7, 8, '#eef3ff').ball(-8, 1, 0, 10, 5, 7, '#b3bde8'), (m, t) => m.position.set(((t * v + i * 47) % 100) - 50, y + i * 24, 14)); };
const MARK = [
  (b, r, my, g) => { // 불암 별빛타워
    for (let i = 0; i < 10; i++) { const w = 30 - i * 2.4; b.post(0, 4 + i * 10, -16, w, 10, i & 1 ? '#ecc9a0' : W1).post(0, 13 + i * 10, -16, w + 1.6, 1.6, '#f58a5b'); }
    b.post(0, 72, -16, 38, 3, '#f58a5b').post(0, 75, -16, 34, 9, '#1f6358').post(0, 84, -16, 38, 2, '#39966a');
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; b.mid(sin(a) * 17, 79.5, -16 + cos(a) * 17, 5, 5, 1.6, W0, my ? 3 + r() * .9 : 2, 0, 0, a); }
    for (let j = 0; j < 4; j++) b.box(0, 10 + j * 15, 0 - j * 1.6, 5, 7, 2, W0, lit(my, r));
    spinner(g, k => { for (let i = 0; i < 5; i++) { const a = i * PI * .4; k.add(CONE1, -sin(a) * 9, cos(a) * 9, 0, 9, 16, 5, W1, 2, a); } k.ball(0, 0, 0, 13, 13, 7, W0, 2); }, (m, t) => { m.position.set(0, 117, -14); m.rotation.y = sin(t * 1.3) * .7; });
    return 130;
  },
  (b, r, my, g) => { // 호수 고리탑
    for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; b.mid(sin(a) * 34, 66 + cos(a) * 42, -14, 8.6, 13, 16, i & 1 ? '#4fc0d6' : '#2483ad', 0, -a - PI / 2 * 0); if (i % 2) b.mid(sin(a) * 34, 66 + cos(a) * 42, -5.6, 3.6, 4, 1.4, W1, my ? 3 + r() * .95 : .9); }
    b.box(0, 0, -14, 50, 5, 34, '#8389cf').box(0, 5, -14, 36, 22, 24, '#164a75'); grid(b, r, my, 0, 7, -1.6, 32, 18, 4, 2, 5, 6, '#2483ad');
    spinner(g, k => k.ball(0, 0, 0, 9, 9, 9, W1, 2), (m, t) => m.position.set(sin(t) * 18, 68 + cos(t) * 24, -10));
    return 118;
  },
  (b, r, my) => { // 한강 돛대빌딩
    b.post(-4, 0, -14, 4, 124, '#9c6b47');
    for (let i = 0; i < 26; i++) { const u = (i + 1) / 27, w = 40 * sin(u * PI * .62 + .12), c = i % 5 === 4; b.box(-2 + w / 2, 108 - i * 3.6, -14 + sin(u * PI) * 9, w, 3.6, 7, c ? '#e0524f' : '#eef3ff'); if (i > 6) b.box(-6 - w * .3, 108 - i * 3.6, -14 + sin(u * PI) * 5, w * .6, 3.6, 5, c ? '#2483ad' : '#b3bde8'); }
    for (let i = 0; i < 7; i++) b.box(12 + (i % 2) * 8, 26 + i * 10, -1 + sin((i + 2) / 9 * PI) * 0, 4, 5, 9, W0, lit(my, r, .9));
    b.box(0, 5, -14, 74, 12, 30, '#2483ad').box(0, 1, -14, 62, 5, 26, '#164a75').box(0, 16, -14, 78, 2, 33, '#eef3ff'); grid(b, r, my, 0, 6, 1.4, 66, 9, 8, 1, 5, 5);
    b.box(4, 118, -14, 14, 6, 2, '#e0524f');
    return 124;
  },
  (b, r, my) => { // 노을 부채관
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .3, c = ['#e0524f', '#f58a5b', W0][i % 3]; b.mid(sin(a) * 58, 30 + cos(a) * 58, -18 - abs(i - 4), 15, 52, 6, c, 0, -a).mid(sin(a) * 72, 30 + cos(a) * 72, -14 - abs(i - 4), 5, 8, 2, W1, my ? 3 + r() * .9 : .9, -a).mid(sin(a) * 86, 30 + cos(a) * 86, -18 - abs(i - 4), 12, 5, 6, W1, 0, -a); }
    b.ball(0, 30, -14, 42, 36, 22, '#a8324a').box(0, 0, -14, 64, 30, 30, '#ecc9a0').box(0, 30, -14, 68, 3, 34, '#a8324a'); grid(b, r, my, 0, 5, 1.4, 58, 22, 6, 2, 6, 7, '#c99a6b');
    return 120;
  },
  (b, r, my) => { // 강남 쌍둥이문
    for (const s of [-1, 1]) { b.box(s * 24, 0, -15, 24, 116, 26, '#443a7c').box(s * 35, 0, -2, 2, 116, 2, '#8389cf').box(s * 24, 116, -15, 14, 6, 14, '#8389cf'); grid(b, r, my, s * 23, 8, -1.6, 20, 104, 3, 12, 4.4, 5); }
    b.box(0, 88, -14, 26, 16, 18, W0, -.15).box(0, 86, -14, 28, 2, 20, '#f58a5b').box(0, 104, -14, 28, 2, 20, '#f58a5b'); grid(b, r, my, 0, 91, -4.4, 24, 10, 3, 1, 5, 7);
    return 122;
  },
  (b, r, my) => { // 유리 꽃봉오리
    for (let i = 0; i < 24; i++) { const w = 50 * sin((i + 3) / 29 * PI); b.post(0, 22 + i * 4, -18, max(w, 3), 4.2, i % 4 === 3 ? '#c2559f' : i & 1 ? '#f49ac1' : '#eef3ff'); if (i > 2 && i < 21 && i % 3 === 1) for (const a of [-.7, -.24, .24, .7]) b.mid(sin(a) * w / 2, 24 + i * 4, -18 + cos(a) * w / 2, 4, 5, 1.6, W1, my ? 3 + r() * .95 : .9, 0, 0, a); }
    for (const s of [-1, 1]) b.ball(s * 20, 17, -12, 34, 9, 14, '#39966a', 0, s * .35).ball(s * 17, 29, -20, 28, 8, 12, '#7cc576', 0, s * .7);
    b.post(0, 0, -18, 14, 24, '#1f6358').cone(0, 116, -18, 5, 12, '#c2559f');
    return 126;
  },
  (b, r, my, g) => { // 안개 시계탑
    b.box(0, 0, -15, 34, 82, 28, '#9c6b47').box(0, 0, -15, 40, 8, 34, '#6b4636'); for (const x of [-16, 16]) b.box(x, 0, -1, 4, 82, 4, '#c99a6b');
    grid(b, r, my, 0, 12, -.8, 24, 66, 3, 5, 5, 8, '#6b4636');
    b.box(0, 82, -15, 42, 30, 34, '#c99a6b').tube(0, 97, 2.6, 25, 2, '#eef3ff', 1.2, PI / 2).box(0, 112, -15, 46, 3, 38, '#6b4636').pyr(0, 115, -15, 40, 26, 32, '#164a75').post(0, 140, -15, 2, 8, W0);
    for (const [s, v] of [[10, .9], [7, .13]]) spinner(g, k => k.box(0, 0, 0, 1.8, s, 1.2, s > 8 ? '#1b1736' : '#e0524f'), (m, t) => { m.position.set(0, 97, 4.4); m.rotation.z = -t * v; });
    cloudOn(g, 22, 3);
    return 146;
  },
  (b, r, my, g) => { // 구름 계단빌딩
    let y = 0; for (let i = 0; i < 5; i++) { const w = 58 - i * 11, h = 32 - i * 3, d = 34 - i * 5; b.box(0, y, -17, w, h, d, i & 1 ? '#c99a6b' : '#ecc9a0').box(0, y + h - 2, -17, w + 2, 2, d + 2, '#9c6b47'); grid(b, r, my, 0, y + 3, -17 + d / 2 + .3, w - 4, h - 6, max(2, 7 - i), max(2, 4 - (i >> 1)), 3.4, 5); y += h; }
    b.post(0, y, -17, 3, 16, '#6b4636').ball(0, y + 17, -17, 4, 4, 4, '#e0524f', 2); cloudOn(g, 78, 4);
    return y + 18;
  },
  (b, r, my, g) => { // 파도 등대
    for (let i = 0; i < 16; i++) b.post(sin(i / 2.2) * 3, 8 + i * 5, -16, 34 - i * 1.1, 5.2, (i >> 1) & 1 ? '#eef3ff' : '#e0524f');
    for (let i = 0; i < 5; i++) b.box(sin((i * 3 + 1) / 2.2) * 3, 12 + i * 15, 0 - i * 1.4, 5, 7, 2.4, W1, lit(my, r));
    b.post(0, 88, -16, 28, 3, '#443a7c').post(0, 91, -16, 16, 13, W2, .6).ball(0, 97, -16, 9, 9, 9, W1, 2).post(0, 104, -16, 22, 3, '#a8324a').cone(0, 107, -16, 20, 9, '#e0524f');
    for (let i = 0; i < 9; i++) b.ball(-32 + i * 8, 2, -2 + (i % 2) * 7, 12, 9, 9, i & 1 ? '#4fc0d6' : '#a6ecec'); b.ball(0, 3, -16, 60, 12, 34, '#5f5aa6');
    const beam = fx(cone2, fxMat('#c9b86a', .34), 0, 97, -8, 1, 1, 1); g.add(beam); g.userData.ticks.push(t => { const c = cos(t * 1.2); beam.scale.set(c, .5 + .5 * abs(c), 1); });
    return 118;
  },
  (b, r, my, g) => { // 돌바람 기둥
    for (let j = 0; j < 8; j++) { const w = 48 - j * 3.6; b.box(j & 1 ? 3 : -3, j * 13, -16, w, 13, 30 - j * 1.5, j & 1 ? '#5f5aa6' : '#443a7c', 0, 0, 0, (j & 1 ? .16 : -.12)).box(j & 1 ? 3 : -3, j * 13 + 11.6, -16, w + .8, 1.8, 31 - j * 1.5, '#8389cf', 0, 0, 0, (j & 1 ? .16 : -.12)); for (const x of [-9, 0, 9]) if (r() < .8) b.box(x + (j & 1 ? 3 : -3), j * 13 + 3, -.2 - j * .7, 4.6, 6, 3, W0, my ? 3 + r() * .95 : .9); }
    b.ball(0, 111, -16, 24, 19, 22, '#f58a5b').ball(4, 114, -9, 6, 5, 5, W0).ball(5, 122, -16, 11, 4, 6, '#39966a', 0, .4);
    for (let i = 0; i < 3; i++) spinner(g, k => k.box(0, 0, 0, 14, 1.2, 1.2, '#eef3ff', 1), (m, t) => m.position.set(((t * 40 + i * 37) % 120) - 60, 34 + i * 27, 12));
    return 125;
  },
  (b, r, my) => { // 벚꽃 층층탑
    for (let j = 0; j < 6; j++) { const w = 56 - j * 7, y = 4 + j * 18; b.box(0, y, -17, w - 16, 14, 28 - j * 3, '#eef3ff').box(0, y + 13, -17, w + 4, 2.4, 40 - j * 4, '#c2559f').box(0, y + 15.4, -17, w - 4, 2.4, 33 - j * 4, '#f49ac1'); for (const s of [-1, 1]) b.mid(s * (w / 2 + 2), y + 15.6, 2 - j * 2, 7, 2.6, 5, '#c2559f', 0, s * .5).tube(s * (w / 2 - 1), y + 9, 3 - j * 2, 3.4, 4.6, '#e0524f', my ? 3 + r() * .95 : 2); const n = max(2, 5 - (j >> 1)); grid(b, r, my, 0, y + 2, -2.4 - j * 1.5, w - 18, 9, n, 1, 4, 7); }
    b.box(0, 0, -17, 66, 4, 42, '#8389cf').post(0, 112, -17, 2, 16, W0).ball(0, 118, -17, 6, 5, 6, W0); for (const [x, s] of [[-34, 18], [34, 16]]) b.post(x, 0, 0, 3, 16, '#6b4636').ball(x, 20, 0, s, s * .8, s, '#f49ac1').ball(x + 4, 25, 2, s * .6, s * .5, s * .6, '#eef3ff');
    return 130;
  },
  (b, r, my, g) => { // 용비늘 빌딩
    b.box(0, 0, -16, 36, 106, 28, '#1f6358'); grid(b, r, my, 0, 8, -1.6, 32, 92, 4, 9, 4.4, 6);
    for (let i = 0; i < 74; i++) { const a = i * .32, x = sin(a) * 23, z = -16 + cos(a) * 20; b.ball(x, 4 + i * 1.35, z, 9, 7, 9, i % 4 === 0 ? W0 : '#39966a'); }
    b.ball(0, 114, -4, 24, 16, 22, '#39966a').ball(0, 110, 7, 17, 9, 14, '#7cc576'); for (const s of [-1, 1]) b.add(CONE1, s * 9, 126, -8, 5, 13, 5, W0, 0, -s * .35).ball(s * 6, 117, 6, 5, 5, 4, '#e0524f', 2).ball(s * 11, 108, 13, 3, 3, 12, W0);
    return 132;
  },
  (b, r, my, g) => { // 깃털 축제탑
    const c = ['#e0524f', W0, '#39966a', '#2483ad', '#c2559f', W0, '#e0524f'];
    for (let i = 0; i < 7; i++) spinner(g, k => k.ball(0, 44, 0, 19, 62, 7, c[i]).box(0, 12, 0, 2, 58, 6, '#eef3ff').ball(0, 62, 2, 11, 13, 7, '#eef3ff').ball(0, 62, 4, 6, 7, 6, W0, 2), (m, t) => { m.position.set(0, 44, -20 - abs(i - 3)); m.rotation.z = -(i - 3) * .36 + sin(t * 1.4 + i) * .03; });
    b.box(0, 0, -14, 50, 48, 28, '#eef3ff').box(0, 48, -14, 56, 4, 33, '#7a2f7c').box(0, 0, -14, 56, 4, 33, '#c2559f'); grid(b, r, my, 0, 7, .4, 44, 38, 5, 3, 5, 8, '#c2559f');
    return 128;
  },
  (b, r, my) => { // 산호 왕관
    for (let i = 0; i < 7; i++) { const H = [48, 72, 92, 108, 90, 74, 46][i], x = -36 + i * 12; for (let j = 0; j < H / 8; j++) b.ball(x + sin(j * .8 + i) * 2.4, 14 + j * 8, -16, 13, 11, 13, j & 1 ? '#f58a5b' : '#e0524f'); b.ball(x, 18 + H, -16, 14, 9, 14, '#ecc9a0').ball(x, 21 + H, -14, 6, 6, 6, W1, my ? 3 + r() * .9 : 2); if (H > 60) b.ball(x + 6, H * .6, -10, 7, 12, 7, '#f49ac1'); }
    b.box(0, 0, -14, 84, 18, 32, '#eef3ff').box(0, 18, -14, 88, 2.4, 35, '#4fc0d6'); grid(b, r, my, 0, 3, 2.4, 78, 13, 9, 1, 5.4, 8, '#8389cf');
    return 132;
  },
  (b, r, my) => { // 거꾸로 피라미드
    b.box(0, 0, -17, 44, 8, 36, '#9c6b47').box(0, 8, -17, 14, 34, 14, '#c99a6b');
    for (let j = 0; j < 9; j++) { const w = 18 + j * 8; b.box(0, 36 + j * 8, -17, w, 8.2, 14 + j * 3.4, j & 1 ? '#ecc9a0' : W1); if (j) grid(b, r, my, 0, 37 + j * 8, -9.4 + j * 1.7, w - 6, 6, 1 + j, 1, 4, 4); }
    b.box(0, 108, -17, 88, 3, 46, '#c99a6b').ball(0, 119, -17, 15, 15, 15, W1, 2); for (const x of [-34, 34]) b.pyr(x, 111, -17, 11, 13, 11, W0);
    return 126;
  },
  (b, r, my, g) => { // 모래시계 타워
    for (let j = 0; j < 22; j++) { const u = abs(j - 10.5) / 10.5, w = 9 + 38 * u * u; b.post(0, 8 + j * 5, -17, w, 5.2, j < 11 ? (j < 5 ? W0 : '#a6ecec') : j < 17 ? W0 : '#a6ecec', -.1); }
    for (const [x, z] of [[-27, 2], [27, 2], [-27, -36], [27, -36]]) b.post(x, 6, z, 4, 114, '#f58a5b'); b.box(0, 0, -17, 66, 8, 48, W0).box(0, 118, -17, 66, 6, 48, W0).box(0, 124, -17, 50, 3, 36, '#f58a5b');
    grid(b, r, my, 0, 1.5, 7.2, 60, 5, 8, 1, 4, 4); grid(b, r, my, 0, 119, 7.2, 60, 4, 8, 1, 4, 3.4); for (const s of [-1, 1]) for (let j = 0; j < 7; j++) b.box(s * 27, 14 + j * 15, 4.2, 5, 7, 2, W1, lit(my, r));
    spinner(g, k => { for (let i = 0; i < 5; i++) k.box(0, i * 9, 0, 1.8, 5, 1.8, W1, 1); }, (m, t) => m.position.set(0, 40 - (t * 14 % 9), -14));
    return 127;
  },
];
const CONE1 = new THREE.ConeGeometry(.5, 1, 8);
const cone2 = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 70, -13, 0, 70, 13, 0], 3)); cone2.userData.keep = true;

// 건물 하나. {g, h(높이), w(폭)}
export function house(lv, mark, seed, my) {
  const g = new THREE.Group(), b = new Build(), r = rnd(seed + lv * 31 + 5);
  g.userData.ticks = [];
  const h = lv >= 7 ? MARK[mark](b, r, my, g) : HOUSE[lv](b, r, my);
  g.add(b.mesh());
  return { g, h, w: lv >= 7 ? 88 : [72, 90, 80, 60, 50, 80, 68][lv] };
}
// 산 도구들이 건물에 달린다. 0 확성기 1 회전문 2 네온 3 전광판 4 호떡 굴뚝
export function gadgets(tools, w, h, big) {
  const b = new Build(), g = new THREE.Group(); g.userData.ticks = [];
  if (tools[0]) for (const s of tools[0] > 9 ? [-1, 1] : [1]) b.add(CONE1, s * (w / 2 + 3), 17, 8, 9, 11, 9, '#f58a5b', -.2, s * -PI / 2 * -1).box(s * (w / 2 - 1), 0, 8, 1.8, 17, 1.8, '#443a7c');
  if (tools[2]) { const c = ['#f49ac1', '#4fc0d6', '#c9e68b'][floor(tools[2] / 5) % 3]; for (const s of [-1, 1]) b.box(s * (w / 2 + 1), 5, 3, 2, min(h * .72, 74), 2, c, 2); b.box(0, 5 + min(h * .72, 74), 3, w + 4, 2, 2, c, 2); }
  g.add(b.mesh());
  if (tools[1]) { const d = new Build(); for (let i = 0; i < 4; i++) d.box(0, 0, 0, 13, 12, 1.4, i & 1 ? '#a6ecec' : '#eef3ff', .4, 0, 0, i * PI / 4); d.post(0, 12, 0, 15, 2, '#fbc36b', -.2); const m = d.mesh(); m.position.set(-w * .28, 0, 12); g.add(m); g.userData.ticks.push(t => { m.rotation.y = t * min(6, 1 + tools[1] * .3); }); }
  if (tools[3]) { const s = min(1.5, 1 + tools[3] * .03), m = new Build().box(0, 6, 0, 26 * s, 13 * s, 3, '#1b1736').box(-8, 0, 0, 2, 7, 2, '#443a7c').box(8, 0, 0, 2, 7, 2, '#443a7c').mesh(); const bx = big ? w / 2 + 14 : w * .16, by = big ? 0 : h - 2, bz = big ? 6 : -8; m.position.set(bx, by, bz); g.add(m); const bars = [0, 1, 2, 3].map(i => { const k = new Build().box(0, 0, 0, 4, 1, 1, ['#e0524f', '#fbc36b', '#7cc576', '#4fc0d6'][i], 2).mesh(false); k.position.set(bx - 8 + i * 5.4, by + 8, bz + 2); g.add(k); return k; }); g.userData.ticks.push(t => bars.forEach((k, i) => { k.scale.y = 3 + 6 * abs(sin(t * 3 + i * 1.3)); })); }
  if (tools[4]) { const m = new Build().post(0, 0, 0, 7, 12, '#6b2340').post(0, 12, 0, 9, 2, '#a8324a').mesh(); const cx = big ? -w / 2 - 14 : -w * .3, cy = big ? 0 : h * .9; m.position.set(cx, cy, -14); g.add(m); const puffs = [0, 1, 2].map(() => { const p = new Build(-.2).ball(0, 0, 0, 7, 6, 6, '#b3bde8').mesh(false); g.add(p); return p; }); g.userData.ticks.push(t => puffs.forEach((p, i) => { const u = (t * .5 + i / 3) % 1; p.position.set(cx + sin(u * 5 + i) * 3, cy + 15 + u * 22, -14); p.scale.setScalar(.5 + u); })); }
  return g;
}
export function awnings(shops, colors) {
  const b = new Build();
  shops.slice(0, 4).forEach((s, i) => { const x = -24 + i * 16, c = colors[s]; b.box(x, 0, 6, 15, 12, 7, '#ecc9a0').box(x - 2.4, 2, 9.4, 8, 7, 1, W0, 2).box(x + 4.4, 0, 9.4, 4, 9, 1, '#6b4636'); for (let j = 0; j < 5; j++) b.mid(x - 6 + j * 3, 13, 11.4, 3, 1.8, 9, j & 1 ? '#eef3ff' : c, 0, 0, .42); });
  return b.mesh();
}

// ---------- 나무 ---------- season 0봄 1여름 2가을 3겨울
export function tree(season, palm) {
  return keep('tree' + season + palm, b => {
    if (palm) { for (let i = 0; i < 6; i++) b.post(i * .9, i * 5, 0, 3.6 - i * .2, 5.4, i & 1 ? '#9c6b47' : '#6b4636'); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; b.add(BALL1, 5 + cos(a) * 8, 31 + (i % 2) * 2, sin(a) * 7, 17, 4, 5, i & 1 ? '#39966a' : '#7cc576', 0, -cos(a) * .5, 0, -a); } b.ball(4, 29, 2, 4, 4, 4, '#6b4636').ball(7, 28.6, 1, 4, 4, 4, '#6b4636'); return; }
    b.post(0, 0, 0, 3.4, 18, '#6b4636').box(0, 0, 0, 9, 1.8, 8, '#9c6b47');
    if (season === 3) { for (const s of [-1, 1]) b.mid(s * 4, 20, 0, 1.8, 13, 1.8, '#6b4636', 0, -s * .6).ball(s * 7, 25, 0, 7, 3, 5, '#eef3ff'); b.post(0, 18, 0, 2, 12, '#6b4636').ball(0, 30, 0, 8, 4, 6, '#eef3ff'); return; }
    const P = [['#f49ac1', '#c2559f', '#eef3ff'], ['#7cc576', '#39966a', '#c9e68b'], ['#f58a5b', '#e0524f', W0]][season];
    for (const [x, y, s, k] of [[-6, 22, 14, 1], [6, 23, 14, 1], [0, 27, 18, 0], [-3, 33, 12, 0], [5, 31, 10, 0], [-5, 30, 5, 2], [2, 35, 5, 2]]) b.ball(x, y, k === 2 ? 6 : 0, s, s * .84, s * .8, P[k]);
  });
}
const BALL1 = new THREE.SphereGeometry(.5, 10, 7);
export function lamp() {
  const m = keep('lamp', b => b.box(0, 0, 0, 4, 2, 4, '#2c2456').post(0, 2, 0, 1.6, 30, '#443a7c').box(3, 31, 0, 8, 1.6, 2, '#443a7c').box(5.6, 29, 0, 5, 2.2, 3.4, W1, 1));
  return group(m, lampLight(5.6, 29, .6, .8));
}

// ---------- 먼 풍경 ----------
const APT = [['#443a7c', '#2c2456'], ['#5f5aa6', '#443a7c']];
function skyline(seed, span, lo, hi, [c, c2], z) {
  const r = rnd(seed), b = new Build();
  for (let x = 0; x < span;) {
    const w = 16 + floor(r() * 14), h = lo + floor(r() * (hi - lo));
    b.box(x + w / 2, -60, 0, w, h + 60, 14, c).box(x + w / 2, h, 0, w * .4, 4, 8, c2);
    for (let y = 3; y < h - 4; y += 6) for (let i = 4; i < w - 2; i += 5) b.box(x + i, y, 7, 2.6, 3.4, .6, r() < .45 ? W0 : c2, r() < .5 ? .75 : 0);
    x += w + floor(r() * 9);
  }
  return b.mesh(false);
}
const SEA = new Set(['busan', 'jeju', 'rio', 'sydney', 'la', 'songpa', 'mapo']), HILL = new Set(['nowon', 'jeju', 'rio', 'hongkong', 'busan']), SAND = new Set(['cairo', 'dubai']);
export const isPalm = id => new Set(['la', 'rio', 'jeju', 'dubai', 'cairo', 'sydney', 'busan']).has(id);
// 카메라가 움직일 때 멀수록 천천히 따라오는 층들. tick(camX, t)
export function backdrop(id, seed) {
  const g = new THREE.Group(), L = [], put = (m, v, z, f, x = -230) => { atV(m, v, z); g.add(m); L.push([m, f, x]); };
  put(skyline(seed + 3, 460, 14, SAND.has(id) ? 26 : 46, APT[0], 0), 6, -200, .35);
  if (!SAND.has(id)) put(skyline(seed + 9, 460, 34, 74, APT[1], 0), 10, -300, .6);
  if (HILL.has(id)) { const b = new Build(); for (const [x, w, h, c] of [[-150, 170, 78, '#5f5aa6'], [-46, 150, 104, '#443a7c'], [60, 180, 84, '#5f5aa6'], [165, 160, 96, '#443a7c']]) b.cone(x, 0, 0, w, h, c); put(b.mesh(false), 6, -430, .8, 0); }
  if (id === 'cairo') { const b = new Build(); for (const [x, w] of [[-62, 90], [30, 120], [112, 70]]) b.pyr(x, 0, 0, w, w * .66, w, W0); put(b.mesh(false), 4, -300, .6, 0); }
  if (SAND.has(id)) { const b = new Build(); for (let i = 0; i < 9; i++) b.ball(-200 + i * 50, 0, i % 2 * 12, 96, 34 + i % 3 * 12, 30, i & 1 ? '#c99a6b' : W0); put(b.mesh(false), 2, -260, .5, 0); }
  if (SEA.has(id)) { const b = new Build(); b.box(0, -40, 0, 520, 58, 8, '#2483ad'); for (let i = 0; i < 40; i++) b.box(-240 + (i * 53) % 480, -36 + (i * 7) % 50, 4.4, 9, 1.2, .6, '#4fc0d6'); b.box(0, 17, 1, 520, 1.6, 8, '#a6ecec'); put(b.mesh(false), 2, -150, .25, 0);
    const s = new Build().box(0, 0, 0, 18, 4, 6, '#a8324a').box(-1, 4, 0, 1.6, 20, 2, '#6b4636').box(5, 7, 0, 10, 14, 1.4, '#eef3ff').mesh(false); atV(s, 17, -140); g.add(s); L.push([s, .25, 0, 3]); }
  if (id === 'nowon') { // 4호선이 지나가는 고가
    const b = new Build(); b.box(0, 0, 0, 560, 5, 14, '#5f5aa6').box(0, 5, 7, 560, 2.6, 1, '#8389cf'); for (let i = -6; i <= 6; i++) b.box(i * 42, -60, 0, 6, 60, 8, '#443a7c').box(i * 42 + 21, 5, -5, 1.4, 20, 1.4, '#443a7c'); put(b.mesh(false), 34, -110, .15, 0);
    const c = new Build(); for (let k = 0; k < 4; k++) { c.box(k * 45, 0, 0, 43, 14, 10, '#b3bde8').box(k * 45, 2, 5.4, 43.4, 2.4, 1, '#2483ad'); for (let i = 0; i < 5; i++) c.box(k * 45 - 16 + i * 8, 6, 5.4, 5, 5, 1, W1, 1); } const tr = c.mesh(false); atV(tr, 39, -108); g.add(tr); g.userData.train = tr; }
  const clouds = [0, 1, 2, 3].map(i => { const b = new Build(), r = rnd(i + 3); for (let k = 0; k < 5; k++) b.ball(-14 + k * 7, r() * 3 + (k === 2 ? 3 : 0), 0, 13 + r() * 5, 6 + r() * 4, 6, i & 1 ? '#eef3ff' : '#b3bde8'); const m = b.mesh(false); g.add(m); return m; });
  g.userData.tick = (cx, t, top) => {
    for (const [m, f, x, v] of L) m.position.x = round(x + cx * f + (v ? (t * v) % 260 - 130 : 0));
    clouds.forEach((m, i) => { atV(m, top - 12 - (i * 17) % 34, -500); m.position.x = round(((i * 71 + t * (1.4 + i * .5)) % 260) - 130 + cx * .95); });
    if (g.userData.train) g.userData.train.position.x = round(cx * .15 + 320 - (t * 62) % 1500);
  };
  return g;
}
