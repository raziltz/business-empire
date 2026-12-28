// Business Empire 화면을 three.js 도트 그림으로 그린다.
// 게임(main.dart)은 상태만 넘기고, 여기서 180칸짜리 장면을 만들어 또렷하게 키운다.
import * as THREE from './three.min.js';
import { PixelView } from './view.js';
import { U, FX, drop } from './kit.js';
import { house, backdrop, tree } from './town.js';
import * as S from './scenes.js';

const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;display:block;image-rendering:pixelated;pointer-events:none';
const view = new PixelView(canvas), scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .6;
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 170, bottom: -90, near: 10, far: 760 });
sun.target.position.set(0, 40, 0); scene.add(sun, sun.target, hemi);
let lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; });

// 하루: 낮, 노을, 밤, 새벽
const T = [
  { top: '#2483ad', mid: '#4fc0d6', low: '#a6ecec', haze: '#4fc0d6', sun: '#fdeba8', light: '#fff4dc', li: 2.8, sky: '#cfeeff', gnd: '#7a7a92', amb: 1.75, night: 0, sx: 40, sy: .80, dir: [-.45, 1, .7] },
  { top: '#443a7c', mid: '#dd5a86', low: '#fbc36b', haze: '#7a2f7c', sun: '#fdeba8', light: '#ffb27a', li: 2.3, sky: '#c99ad0', gnd: '#6b4060', amb: 1.5, night: .55, sx: 146, sy: .62, dir: [-.75, .75, .75] },
  { top: '#0d0b1e', mid: '#1b1736', low: '#443a7c', haze: '#2c2456', sun: '#eef3ff', light: '#8fa4ff', li: 1.25, sky: '#6d74c8', gnd: '#2a2350', amb: 1.35, night: 1, sx: 140, sy: .80, dir: [.5, 1, .6] },
  { top: '#443a7c', mid: '#8389cf', low: '#f49ac1', haze: '#8389cf', sun: '#fbc36b', light: '#ffc4b0', li: 1.9, sky: '#b9b2e8', gnd: '#5d4a72', amb: 1.5, night: .4, sx: 40, sy: .60, dir: [-.85, .65, .7] },
].map(t => ({ ...t, ...Object.fromEntries(['top', 'mid', 'low', 'haze', 'sun', 'light', 'sky', 'gnd'].map(k => [k, new THREE.Color(t[k])])) }));
const KEY = [[0, 0], [.52, 0], [.6, 1], [.66, 1], [.74, 2], [.9, 2], [.95, 3], [1, 0]], dir = new THREE.Vector3(), d2 = new THREE.Vector3(), WARM = new THREE.Color('#ffe9c8'), SKYW = new THREE.Color('#dfe4ff'), GNDW = new THREE.Color('#8a7a80');
function daylight(f, o) {
  let i = 0; while (f >= KEY[i + 1][0]) i++;
  const [a0, ai] = KEY[i], [b0, bi] = KEY[i + 1], u = (f - a0) / (b0 - a0), k = u * u * (3 - 2 * u), a = T[ai], b = T[bi], n = K => a[K] + (b[K] - a[K]) * k, q = view.look.uniforms, s = k < .5 ? a : b;
  for (const [x, K] of [['uTop', 'top'], ['uMid', 'mid'], ['uLow', 'low'], ['uSunC', 'sun'], ['uHaze', 'haze']]) q[x].value.lerpColors(a[K], b[K], k);
  const night = n('night'); q.uNight.value = night; q.uHor.value = o.inside ? view.vh * .3 : o.ground + 10;
  q.uSun.value.set(s.sx, view.h * (s.sy - (ai === bi ? 0 : Math.sin(k * Math.PI)) * .5), s === T[2] ? 8 : 10); if (o.shop || o.map) q.uSun.value.set(-99, -99, 1);
  sun.color.lerpColors(a.light, b.light, k); hemi.color.lerpColors(a.sky, b.sky, k); hemi.groundColor.lerpColors(a.gnd, b.gnd, k); sun.intensity = n('li'); hemi.intensity = n('amb');
  dir.set(...a.dir).lerp(d2.set(...b.dir), k).normalize(); U.glow.value = .1 + night * .9; FX.beam.opacity = night * .2; FX.pool.opacity = night * .5;
  if (o.inside || o.map) { const w = o.map || o.shop ? 1 : .72; sun.color.lerp(WARM, w); hemi.color.lerp(SKYW, w); hemi.groundColor.lerp(GNDW, w); sun.intensity += (2.3 - sun.intensity) * w; hemi.intensity += (1.7 - hemi.intensity) * w; dir.lerp(d2.set(-.42, .8, .85), 1).normalize(); if (o.map) dir.set(-.5, .8, .62).normalize(); U.glow.value = Math.max(.5, U.glow.value); }
  sun.position.copy(dir).multiplyScalar(300).add(sun.target.position);
}

const made = {}, make = { street: S.Street, office: S.Office, park: S.Park, deal: S.Deal, room: S.Room, world: S.World, lots: S.Lots };
let fail = null, cur = null, last = 0, raf = 0, day = null, shown = null, info = [1, 0, 0];
function measure(h) { const r = h.getBoundingClientRect(), dpr = devicePixelRatio || 1; return { r, dpr, aw: Math.max(1, Math.round(r.width * dpr)), ah: Math.max(1, Math.round(r.height * dpr)) }; }
function paint(now) {
  const { host, kind, st, at } = cur, { r, dpr, aw, ah } = measure(host);
  if (lost || r.width < 8 || r.height < 8) return;
  // 가로 180칸을 정수배로 키운다. 딱 안 떨어지면 한 배율 크게 그려 양옆을 조금 자른다
  let k = Math.max(1, Math.floor(aw / 180)); if (aw - 180 * k > 3) k++;
  const rows = Math.max(24, Math.ceil(ah / k)), vis = Math.min(180, aw / k); view.size(180, rows, k);
  const cw = 180 * k, ch = rows * k, fx = Math.round(r.left * dpr) - r.left * dpr, fy = Math.round(r.top * dpr) - r.top * dpr;
  // 크기를 소수로 적으면 브라우저가 반올림해 도트가 번진다. 실제 픽셀 크기로 두고 정확히 1/dpr로 줄인다
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  canvas.style.transform = `translate(${(Math.round((aw - cw) / 2) + fx) / dpr}px,${fy / dpr}px) scale(${1 / dpr})`;
  if (canvas.parentNode !== host) host.replaceChildren(canvas);
  const sc = made[kind] ||= new make[kind](); if (shown !== sc) { if (shown) scene.remove(shown.g); scene.add(sc.g); shown = sc; day = null; }
  const dt = Math.min(.1, last ? (now - last) / 1000 : 0), t = st.t + Math.min(.25, (now - at) / 1000); last = now;
  const f = ((st.day || 0) % 30 + Math.min(1, (now - at) / 1000)) / 30; if (day === null) day = f; let df = f - day; if (df < -.5) df += 1; if (df > .5) df -= 1; day = (day + df * Math.min(1, dt * 2) + 1) % 1;
  const o = sc.update(st, t, dt, rows, 180, vis), q = view.look.uniforms; q.uTime.value = t; q.uMono.value = 0; q.uDark.value = o.dark || 0; q.uFlash.value = o.red || 0;
  view.aim(o.x, o.ground); daylight(day, o); view.draw(scene); cur.o = o; cur.k = k; cur.rows = rows; info = [k / dpr, (aw / 2 - o.x * k) / dpr, (rows - o.ground) * k / dpr];
}
function loop(now) { raf = 0; if (!cur || now - cur.seen > 500 || !cur.host.isConnected) { last = 0; return; } raf = requestAnimationFrame(loop); if (now - last > 24) try { paint(now); } catch (e) { fail = e; console.error(e); } }

globalThis.be3d = {
  // 게임이 한 박자마다 부른다. 돌려주는 값: 한 칸 크기, 가운데 x, 땅 높이 y (화면 px)
  frame(host, kind, json) {
    if (fail) throw fail; // 게임은 옛 그림으로 돌아간다
    const now = performance.now(), fresh = !cur || cur.host !== host || cur.kind !== kind; if (fresh) { host.style.cssText = 'position:relative;overflow:hidden;width:100%;height:100%;background:#1b1736'; last = 0; }
    cur = { ...(fresh ? {} : cur), host, kind, st: JSON.parse(json), at: now, seen: now }; if (fresh) paint(now); if (!raf) raf = requestAnimationFrame(loop); return info.join();
  },
  // 거리에서 누른 곳 (화면 px)
  hit(x, y) { if (!cur || cur.kind !== 'street') return 'tap'; return made.street.hit((x - info[1]) / info[0], (info[2] - y) / info[0]); },
  // 목록에 넣는 작은 그림 한 장 (PNG 주소)
  snap(json, w, h) {
    const p = JSON.parse(json), dpr = devicePixelRatio || 1, k = Math.max(1, Math.round(dpr * p.dot)), g = new THREE.Group(), old = [view.cols, view.vh, view.k], q = view.look.uniforms;
    const cols = Math.ceil(w * dpr / k), rows = Math.ceil(h * dpr / k); view.cols = cols; view.vh = rows; view.targets(cols + 2, rows + 2); if (shown) scene.remove(shown.g);
    let o = { ground: 10, x: 0 }; U.fill.value = 1.1; U.flash.value = 0; q.uDark.value = q.uFlash.value = 0; q.uMono.value = p.lit === false ? 1 : 0;
    if (p.guest) { const f = new THREE.Group(), s = cols / 47; f.rotation.x = -20 * Math.PI / 180; f.scale.setScalar(s); f.position.y = -5; f.add(S.bust(p.guest, 0, 0, false).mesh()); g.add(f); o = { ground: 0, x: 0, map: 1 }; }
    else { const b = house(7, p.mark, p.mark, true), s = Math.min((rows - 13) / (b.h * .94 + 12), (cols + 8) / b.w); b.g.userData.ticks.forEach(f => f(1)); b.g.scale.setScalar(s); g.add(b.g); if (p.lit !== false) { const bg = backdrop('gangnam', p.mark); bg.userData.tick(p.mark * 11, 9, rows - 8); g.add(bg); } g.add(new THREE.Mesh(new THREE.BoxGeometry(400, 40, 90).translate(0, -20, -10), new THREE.MeshLambertMaterial({ color: '#39966a' }))); }
    scene.add(g); daylight(p.guest ? .2 : .62 * (p.mark % 2) + .1 * !(p.mark % 2), o); if (p.guest) { q.uTop.value.set('#a6ecec'); q.uMid.value.set('#a6ecec'); q.uLow.value.set('#a6ecec'); }
    view.aim(0, o.ground); view.draw(scene, false); const c = document.createElement('canvas'); c.width = cols; c.height = rows; c.getContext('2d').putImageData(view.pixels(), 0, 0); drop(g); if (shown) scene.add(shown.g);
    view.cols = -1; if (old[0] > 0) view.size(...old); q.uMono.value = 0; return k / dpr + '|' + c.toDataURL('image/png');
  },
  test: { view, scene, get cur() { return cur; }, paint },
};
new FontFace('BeGalmuri', `url(${new URL('./galmuri.woff2', import.meta.url)})`).load().then(f => document.fonts.add(f)).catch(() => {}).finally(() => { globalThis.be3dReady = true; });
