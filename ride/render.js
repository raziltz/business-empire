// 도트 화면 만들기
//  1) 장면을 가로 180칸(양옆 1칸 여유)으로 그린다: 색, 깊이, 노멀
//  2) 깊이와 노멀이 바뀌는 곳에 1픽셀 외곽선, 물에 비친 모습, 32색 팔레트
//  3) 화면 배율(정수)로 최근접 확대하면서, 카메라를 격자에 맞추고 남은 소수점만큼 민다
import * as THREE from './three.min.js';

export const VW = 180;
export const TILT = 20 * Math.PI / 180;           // 살짝 내려다보는 각도
export const SIN = Math.sin(TILT), COS = Math.cos(TILT);

export const PALETTE = [
  '0d0b1e', '1b1736', '2c2456', '443a7c', '5f5aa6', '8389cf', 'b3bde8', 'eef3ff', // 밤하늘
  '3a1730', '6b2340', 'a8324a', 'e0524f', 'f58a5b', 'fbc36b', 'fdeba8',           // 노을과 불빛
  '3b2a2a', '6b4636', '9c6b47', 'c99a6b', 'ecc9a0',                               // 나무와 살색
  '123a3a', '1f6358', '39966a', '7cc576', 'c9e68b',                               // 초록
  '164a75', '2483ad', '4fc0d6', 'a6ecec',                                         // 물과 유리
  '7a2f7c', 'c2559f', 'f49ac1',                                                   // 네온과 벚꽃
];

const OKLAB = `
vec3 lab(vec3 c){
  c=max(c,0.);
  float l=pow(.4122214708*c.r+.5363325363*c.g+.0514459929*c.b,1./3.);
  float m=pow(.2119034982*c.r+.6806995451*c.g+.1073969566*c.b,1./3.);
  float s=pow(.0883024619*c.r+.2817188376*c.g+.6299787005*c.b,1./3.);
  return vec3(.2104542553*l+.7936177850*m-.0040720468*s,
              1.9779984951*l-2.4285922050*m+.4505937099*s,
              .0259040371*l+.7827717662*m-.8086757660*s);
}`;
const VERT = `out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export class PixelView {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.BasicShadowMap;
    r.autoClear = true;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
    this.cam.rotation.x = -TILT;
    this.normalMat = new THREE.MeshNormalMaterial();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.off = new THREE.Vector2();                 // 격자에 맞추고 남은 소수점
    this.hud = document.createElement('canvas');
    this.hudTex = new THREE.CanvasTexture(this.hud);
    this.hudTex.minFilter = this.hudTex.magFilter = THREE.NearestFilter;
    this.hudTex.generateMipmaps = false;
    this.hudTex.colorSpace = THREE.NoColorSpace;
    const cols = PALETTE.map(h => new THREE.Color('#' + h));
    const lin = cols.map(c => new THREE.Vector3(c.r, c.g, c.b));
    const srgb = PALETTE.map(h => new THREE.Vector3(...[0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
    this.look = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null },
        uGrid: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() },
        uLab: { value: lin.map(labOf) }, uOut: { value: srgb },
        uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() },
        uSun: { value: new THREE.Vector3(120, 190, 13) }, uSunC: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() },
        uNight: { value: 0 }, uTime: { value: 0 }, uWater: { value: 0 }, uFlash: { value: 0 },
      },
      fragmentShader: `
precision highp float;
uniform sampler2D tColor,tNormal,tDepth; uniform vec2 uGrid,uSize; uniform vec3 uLab[32],uOut[32];
uniform vec3 uTop,uMid,uLow,uSunC,uSun,uHaze; uniform float uNight,uTime,uWater,uFlash;
out vec4 o;
${OKLAB}
float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float bayer(ivec2 p){
  const int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[(p.x&3)+(p.y&3)*4])+.5)/16.-.5;
}
ivec2 clampP(ivec2 p){ return clamp(p,ivec2(0),ivec2(uSize)-1); }
float dep(ivec2 p){ return texelFetch(tDepth,clampP(p),0).r*899.; }
vec3 nor(ivec2 p){ return texelFetch(tNormal,clampP(p),0).rgb*2.-1.; }
vec3 sky(vec2 p){
  float h=clamp((p.y-uSize.y*.44)/(uSize.y*.56),0.,1.);
  vec3 c=h<.45?mix(uLow,uMid,h/.45):mix(uMid,uTop,(h-.45)/.55);
  float d=length(p-uSun.xy);
  if(d<uSun.z) return uSunC*(uNight>.8?(length(p-uSun.xy-vec2(-3.,2.))<2.5||length(p-uSun.xy-vec2(3.,-3.))<1.6?.62:1.):1.4);
  c+=uSunC*mix(vec3(.38),vec3(.10,.13,.34),smoothstep(.6,1.,uNight))*exp(-(d-uSun.z)/22.);
  vec2 g=floor(p);
  float s=fract(sin(dot(mod(g,289.),vec2(12.9898,78.233)))*43758.5453);
  if(s>.9955&&uNight>.25&&h>.12&&sin(uTime*(1.+s*3.)+s*900.)>-.6) c+=vec3(.75,.8,1.)*uNight;
  return c;
}
vec3 shade(ivec2 p){
  float d=dep(p);
  if(d>898.) return sky(vec2(p));
  vec3 c=texelFetch(tColor,clampP(p),0).rgb, n=nor(p);
  // 1픽셀 외곽선: 깊이가 훌쩍 뛰면 앞쪽 픽셀 하나만 어둡게, 노멀이 꺾이면 한쪽 픽셀만 밝게
  float dl=dep(p+ivec2(-1,0))-d, dr=dep(p+ivec2(1,0))-d, du=dep(p+ivec2(0,1))-d, dd=dep(p+ivec2(0,-1))-d;
  float edge=step(6.5,max(max(dl,dr),max(du,dd)));
  float bend=0.;
  if(abs(dr)<6.5) bend=max(bend,1.-dot(n,nor(p+ivec2(1,0))));
  if(abs(dd)<6.5) bend=max(bend,1.-dot(n,nor(p+ivec2(0,-1))));
  float far=smoothstep(560.,700.,d);                    // 먼 풍경은 선을 흐리게
  if(edge>.5) c=mix(c*.22+vec3(.004,.003,.012),c*.8,far);
  else if(bend>.35) c=mix(n.y>.5?c*1.45+.012:c*.62,c,far);
  // 멀수록 하늘빛에 잠긴다. 켜진 창문은 덜 잠긴다
  float haze=smoothstep(540.,880.,d)*(.92-.3*uNight), lit=smoothstep(.25,.7,c.r);
  return mix(c,uHaze,haze*(1.-lit*.6*uNight));
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec3 c;
  float w=uWater-float(p.y);
  if(w>0.){
    // 냇물: 위쪽 장면을 뒤집어 비추고 잔물결로 흔든다
    float amp=.45+w*.022, row=floor(w/3.)*3.;
    float wx=float(p.x)+uGrid.x;
    float rip=sin(row*.9+uTime*2.2)+sin(row*.37-uTime*1.3+wx*.03);
    ivec2 q=ivec2(p.x+int(rip*amp),int(uWater+w*1.25)+1);
    c=shade(clampP(q))*vec3(.42,.58,.80)+vec3(.004,.014,.034);
    float g=hash(vec2(floor(wx/5.),row+floor(uTime*2.5)));
    if(g>.975) c+=vec3(.25,.3,.34)*(.5+.5*uNight);
    if(w<=1.5) c=mix(c,vec3(.55,.7,.8),.55);
    c*=1.-smoothstep(0.,80.,w)*.55;
  } else c=shade(p);
  c=mix(c,vec3(1.,.35,.3),uFlash);
  // 점묘(디더): 무늬가 화면이 아니라 거리에 붙어 있어서 달려도 지글거리지 않는다
  vec3 l=lab(c); l.x+=bayer(p+ivec2(uGrid)+ivec2(4096))*.055;
  float best=1e9; int k=0;
  for(int i=0;i<32;i++){ vec3 e=l-uLab[i]; float q=e.x*e.x*1.1+dot(e.yz,e.yz)*2.4; if(q<best){best=q;k=i;} }
  o=vec4(uOut[k],1.);
}`,
    });
    this.blow = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, depthTest: false, depthWrite: false,
      uniforms: { tLook: { value: null }, tHud: { value: this.hudTex }, uK: { value: 1 }, uOff: { value: this.off }, uH: { value: 0 } },
      fragmentShader: `
precision highp float; uniform sampler2D tLook,tHud; uniform float uK,uH; uniform vec2 uOff; out vec4 o;
void main(){
  vec2 s=gl_FragCoord.xy/uK;
  o=texelFetch(tLook,ivec2(floor(s+1.+uOff)),0);           // 여유 1칸 + 남은 소수점
  vec4 h=texelFetch(tHud,ivec2(int(s.x),int(uH)-1-int(s.y)),0);
  if(h.a>.5) o=vec4(h.rgb/h.a,1.);
}`,
    });
    this.hudTex.flipY = false;
    this.hudTex.premultiplyAlpha = true;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 4), aw = Math.floor(innerWidth * dpr), ah = Math.floor(innerHeight * dpr);
    let k = Math.max(1, Math.min(Math.floor(aw / VW), Math.floor(ah / 250)));
    const vh = Math.max(200, Math.min(390, Math.floor(ah / k)));
    if (this.k === k && this.vh === vh && this.dpr === dpr) return;
    Object.assign(this, { k, vh, dpr });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(VW * k, vh * k, false);
    const cv = this.renderer.domElement;
    cv.style.width = VW * k / dpr + 'px';
    cv.style.height = vh * k / dpr + 'px';
    const w = this.w = VW + 2, h = this.h = vh + 2 + (vh & 1);
    for (const t of [this.rtC, this.rtN, this.rtL]) t?.dispose();
    const opt = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
    this.rtC = new THREE.WebGLRenderTarget(w, h, { ...opt, type: THREE.HalfFloatType });
    this.rtC.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rtN = new THREE.WebGLRenderTarget(w, h, opt);
    this.rtL = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: false });
    Object.assign(this.cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    this.cam.updateProjectionMatrix();
    this.hud.width = VW;
    this.hud.height = vh;
    this.hudTex.dispose();
  }

  // 카메라가 볼 곳(x, y)을 받아 격자에 맞추고, 남은 소수점은 off에 둔다
  aim(x, y) {
    const a = x, b = y * COS, a0 = Math.round(a), b0 = Math.round(b), D = 420;
    this.off.set(a - a0, b - b0);
    this.gx = a0;
    this.gy = b0;
    this.cam.position.set(a0, b0 * COS + SIN * D, -b0 * SIN + COS * D);
    this.cam.updateMatrixWorld();
  }
  // 거리 위의 한 점이 HUD에서 어디인지
  toHud(x, y, z = 0) {
    return [Math.round(x - this.gx + VW / 2 - this.off.x), Math.round(this.vh / 2 - (y * COS - z * SIN - this.gy) + this.off.y)];
  }

  draw(scene, waterV) {
    const r = this.renderer, u = this.look.uniforms;
    this.cam.layers.enable(1);                       // 1번 층: 빛, 꽃잎처럼 외곽선이 없는 것
    r.setRenderTarget(this.rtC);
    r.setClearColor(0, 1);
    r.render(scene, this.cam);
    this.cam.layers.disable(1);
    scene.overrideMaterial = this.normalMat;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rtN);
    r.render(scene, this.cam);
    r.shadowMap.autoUpdate = true;
    scene.overrideMaterial = null;
    u.tColor.value = this.rtC.texture;
    u.tDepth.value = this.rtC.depthTexture;
    u.tNormal.value = this.rtN.texture;
    u.uSize.value.set(this.w, this.h);
    u.uGrid.value.set(this.gx, this.gy);
    u.uWater.value = waterV - this.gy + this.h / 2;
    this.quad.material = this.look;
    r.setRenderTarget(this.rtL);
    r.render(this.quadScene, this.quadCam);
    this.hudTex.needsUpdate = true;
    this.blow.uniforms.tLook.value = this.rtL.texture;
    this.blow.uniforms.uK.value = this.k;
    this.blow.uniforms.uH.value = this.vh;
    this.quad.material = this.blow;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }
}

function labOf(v) {
  const l = Math.cbrt(.4122214708 * v.x + .5363325363 * v.y + .0514459929 * v.z),
    m = Math.cbrt(.2119034982 * v.x + .6806995451 * v.y + .1073969566 * v.z),
    s = Math.cbrt(.0883024619 * v.x + .2817188376 * v.y + .6299787005 * v.z);
  return new THREE.Vector3(.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s);
}
