const simplex = /* glsl */ `
vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`

export const terrainVert = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uRidge;
uniform float uRise;
uniform float uShift;
uniform vec4 uRipples[6];
varying float vH;
varying float vDepth;
varying float vRipple;
${simplex}
float fbm(vec2 p){
  float a = 0.5; float s = 0.0;
  for(int i = 0; i < 4; i++){ s += a * snoise(p); p *= 2.03; a *= 0.5; }
  return s;
}
void main(){
  vec3 p = position;
  vec2 q = vec2(p.x * uFreq + uShift, p.z * uFreq * 0.9 - uTime * 0.015);
  float n = fbm(q);
  float ridge = pow(1.0 - abs(n), uRidge);
  float far = smoothstep(4.0, -40.0, p.z);
  float side = smoothstep(2.0, 10.0, abs(p.x));
  float h = ridge * uAmp * (0.2 + far * 1.7) * mix(0.3, 1.0, max(side, far));
  float breath = sin(p.x * 0.55 + uTime * 0.6 + p.z * 0.18) * 0.07 * (1.0 - far * 0.5)
               + sin(p.x * 1.7 - uTime * 0.9 + p.z * 0.4) * 0.025;
  h = h * (0.92 + 0.08 * sin(uTime * 0.25 + p.z * 0.05)) + breath;

  float rip = 0.0;
  for(int i = 0; i < 6; i++){
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if(age > 0.0 && age < 4.0){
      float d = distance(p.xz, r.xy);
      float front = age * 2.4;
      rip += sin((d - front) * 4.5) * exp(-pow(d - front, 2.0) * 0.9) * (1.0 - age / 4.0) * r.w;
    }
  }
  h += rip * 0.24;
  p.y = h * uRise;
  vH = h;
  vRipple = abs(rip);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`

export const terrainFrag = /* glsl */ `
uniform vec3 uFog;
uniform vec3 uGold;
uniform vec3 uCore;
uniform float uRise;
varying float vH;
varying float vDepth;
varying float vRipple;
void main(){
  float near = smoothstep(0.4, 3.5, vDepth);
  float farFade = 1.0 - smoothstep(34.0, 64.0, vDepth);
  float horizon = smoothstep(22.0, 55.0, vDepth);
  float peak = smoothstep(0.7, 2.6, vH);
  vec3 col = mix(uFog, uGold, clamp(horizon * 0.6 + peak * 0.55 + vRipple * 1.6, 0.0, 1.0));
  col = mix(col, uCore, clamp(vRipple * 1.3 + peak * horizon * 0.5, 0.0, 1.0) * 0.6);
  float a = (0.26 + peak * 0.34 + vRipple * 0.9) * near * farFade * (0.2 + 0.8 * uRise);
  gl_FragColor = vec4(col, a);
}
`

export const dustVert = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform vec2 uMouse;
uniform float uAspect;
uniform float uPixel;
uniform float uIntro;
varying float vA;
varying float vGold;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.07 + aSeed * 31.0) * 0.8;
  p.y += sin(uTime * 0.11 + aSeed * 17.0) * 0.45;
  p.z += cos(uTime * 0.05 + aSeed * 11.0) * 0.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uMouse;
  d.x *= uAspect;
  float dist = length(d);
  float push = smoothstep(0.32, 0.0, dist) * 0.14;
  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
  dir.x /= uAspect;
  clip.xy += dir * push * clip.w;
  gl_Position = clip;
  float depth = -mv.z;
  gl_PointSize = uPixel * (0.7 + fract(aSeed * 13.7) * 1.8) * (5.0 / max(depth, 0.5));
  vA = (0.2 + 0.5 * fract(aSeed * 7.3)) * (0.6 + 0.4 * sin(uTime * 1.3 + aSeed * 50.0))
     * smoothstep(38.0, 6.0, depth) * smoothstep(0.4, 1.6, depth) * uIntro;
  vGold = step(0.8, fract(aSeed * 3.17));
}
`

export const dustFrag = /* glsl */ `
uniform vec3 uDim;
uniform vec3 uGold;
varying float vA;
varying float vGold;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vA;
  gl_FragColor = vec4(mix(uDim, uGold, vGold), a);
}
`

export const hazeVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

export const hazeFrag = /* glsl */ `
uniform vec3 uGold;
uniform float uHaze;
varying vec2 vUv;
void main(){
  float g = exp(-pow((vUv.y - 0.3) * 4.5, 2.0)) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0));
  gl_FragColor = vec4(uGold, g * uHaze);
}
`

const threadShapes = /* glsl */ `
#define PI 3.14159265
uniform float uTime;
uniform float uChaos;
vec3 shapeKnot(float t, float s){
  float a = t * 2.0 * PI;
  float r = 0.95 + 0.42 * cos(3.0 * a);
  vec3 c = vec3(r * cos(2.0 * a), r * sin(2.0 * a), 0.5 * sin(3.0 * a)) * 1.25;
  float ph = s * 2.0 * PI + a * 4.0 + uTime * 0.35;
  float tube = 0.1 + 0.06 * sin(a * 6.0 + uTime * 0.8 + s * 3.0);
  return c + vec3(cos(ph), sin(ph), cos(ph * 1.7)) * tube;
}
vec3 shapeRing(float t, float s){
  float a = t * 2.0 * PI + s * 0.4;
  float r = 1.75 + (s - 0.5) * 0.24 + sin(a * 5.0 + uTime * 0.7 + s * 6.0) * 0.04;
  return vec3(cos(a) * r, sin(a) * r, sin(a * 3.0 + s * 4.0) * 0.18);
}
vec3 shapeWave(float t, float s){
  float x = (t - 0.5) * 10.0;
  float band = floor(s * 5.0);
  float env = exp(-x * x * 0.04);
  float y = sin(x * (1.1 + band * 0.32) + uTime * 1.3 + band) * 0.3 * env + (band - 2.0) * 0.32 + (fract(s * 5.0) - 0.5) * 0.06;
  return vec3(x, y, sin(x * 0.7 + band) * 0.2);
}
vec3 shapeOrbit(float t, float s){
  float a = t * 2.0 * PI + uTime * 0.04 * (1.0 + s);
  float r = 3.4 + s * 0.7;
  return vec3(cos(a) * r, sin(a) * r * 0.22 + (s - 0.5) * 0.4, sin(a) * r * 0.35 - 1.2);
}
vec3 shapeChaos(float t, float s){
  float x = (t - 0.5) * 10.0;
  float env = exp(-x * x * 0.035);
  vec3 clean = vec3(x, sin(x * 1.3 + uTime * 1.1) * 0.5 * env + (s - 0.5) * 0.1, 0.0);
  vec3 n = vec3(
    sin(x * 3.1 + s * 17.0 + uTime * 0.9) * cos(x * 1.7 + s * 5.0),
    sin(x * 2.3 + s * 11.0 - uTime * 0.7) + cos(x * 4.1 + s * 3.0),
    cos(x * 2.9 + s * 7.0 + uTime * 0.5)
  ) * 0.9;
  return clean + n * uChaos;
}
vec3 shapePoint(float t, float s){
  float a = t * 24.0 + s * 6.283 + uTime * 2.0;
  float r = 0.05 * (0.4 + 0.6 * sin(t * 31.0 + uTime * 1.5 + s * 9.0));
  return vec3(cos(a) * r, sin(a) * r, sin(a * 1.3) * r);
}
vec3 shapeOf(int k, float t, float s){
  if(k == 0) return shapeKnot(t, s);
  if(k == 1) return shapeRing(t, s);
  if(k == 2) return shapeWave(t, s);
  if(k == 3) return shapeOrbit(t, s);
  if(k == 4) return shapeChaos(t, s);
  return shapePoint(t, s);
}
`

export const threadVert = /* glsl */ `
attribute float aT;
attribute float aS;
uniform int uShapeA;
uniform int uShapeB;
uniform float uMix;
uniform float uScatter;
varying float vViewZ;
varying float vT;
varying float vS;
${threadShapes}
void main(){
  vec3 a = shapeOf(uShapeA, aT, aS);
  vec3 b = shapeOf(uShapeB, aT, aS);
  vec3 p = mix(a, b, uMix);
  float sc = sin(uMix * PI) * 0.7 + uScatter;
  p += vec3(
    sin(aT * 23.0 + aS * 41.0 + uTime),
    cos(aT * 19.0 + aS * 13.0 - uTime * 0.8),
    sin(aT * 31.0 + aS * 7.0 + uTime * 0.6)
  ) * sc * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vViewZ = mv.z;
  vT = aT;
  vS = aS;
  gl_Position = projectionMatrix * mv;
}
`

export const threadFrag = /* glsl */ `
uniform vec3 uGold;
uniform vec3 uCore;
uniform float uAlpha;
uniform float uSide;
uniform float uFront;
uniform float uCenterZ;
uniform float uTime;
varying float vViewZ;
varying float vT;
varying float vS;
void main(){
  bool isFront = vViewZ > uCenterZ;
  if(uSide > 0.0){ if(isFront && uFront > 0.5) discard; }
  else { if(!isFront || uFront <= 0.5) discard; }
  float pulse = exp(-pow(fract(vT - uTime * 0.12 + vS * 0.37) - 0.5, 2.0) * 140.0);
  vec3 col = mix(uGold, uCore, pulse * 0.9);
  float a = uAlpha * (0.3 + 0.45 * fract(vS * 7.13) + pulse * 0.9);
  gl_FragColor = vec4(col, a);
}
`

export const glowVert = /* glsl */ `
uniform float uSize;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize;
}
`

export const glowFrag = /* glsl */ `
uniform vec3 uCore;
uniform vec3 uGold;
uniform float uGlow;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = pow(max(0.0, 1.0 - d), 6.0);
  float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.35;
  gl_FragColor = vec4(mix(uGold, uCore, core), (core + halo) * uGlow);
}
`
