if(typeof document==="undefined"){(()=>{function Ft(m,a,{omega:F,zeta:y},Z){const oe=m.x-a;if(y>.9995){const Q=m.v+F*oe,ne=Math.exp(-F*Z);m.x=a+(oe+Q*Z)*ne,m.v=(m.v-F*Q*Z)*ne}else{const Q=F*Math.sqrt(1-y*y),ne=(m.v+y*F*oe)/Q,he=Math.exp(-y*F*Z),He=Math.cos(Q*Z),At=Math.sin(Q*Z),it=(oe*He+ne*At)*he;m.x=a+it,m.v=he*Q*(ne*He-oe*At)-y*F*it}const de=Math.max(1,Math.abs(a)),re=Math.abs(m.x-a)<5e-4*de&&Math.abs(m.v)<.005*de;return re&&(m.x=a,m.v=0),!re}const kt={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},S={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},Xa={...kt,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},en={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},tr={...kt,stack:3.5,hold:.5},un={...Xa,stack:tr.stack,hold:tr.hold},$={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},cn={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},G={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Re={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function tn(m){return Re.on?Math.min(Math.max(Re.reach*m,Re.reachMin),Math.max(Re.reachMin,Re.reachMax)):0}const fn={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},Oa=new WeakSet,dn={stretch:{open:2.12,close:1.12},morph:{open:3.4,close:2.08},menu:{open:.4,close:.27}};let Ia="default";const za=new Set,hn=()=>Ia;function mn(m){Ia=m,typeof document<"u"&&(m==="quick"?document.documentElement.dataset.glassTempo="quick":delete document.documentElement.dataset.glassTempo),za.forEach(a=>a())}function bn(m){return za.add(m),()=>{za.delete(m)}}const pn=m=>m??Ia,xn=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function ar(m,a,F=.55){return a>0?Math.sign(m)*a*(1-1/(Math.abs(m)*F/a+1)):0}const gn={weight:6,openSpeed:11,openDamping:1,closeSpeed:26,detachAt:.1,snapSpeed:5.6,neckSoftness:50,neckPull:11,kick:6,recoilSpeed:4,recoilDamping:1,triggerJolt:0,panelJolt:0,triggerSag:6,itemsAt:.85,itemsGap:.06,itemsFade:.22,smallNeckSoftness:14,smallEdgeFade:1,smallEdgeReach:.5,smallNeck:.6,smallNeckWide:1.2},wn={openSpeed:30,openDamping:1,crossSpeed:16,crossDamping:.58,pinch:0,calmSpeed:12,closePace:1.7,labelOut:.02,contentFade:.75,labelBlur:0,contentBlur:5.5,zoom:1,gooey:0,softness:40,seed:1,cornersFrom:.3,weight:8,kick:8,swingSpeed:17.5,swingDamping:.6,throw:80,openDelay:.1,drop:60,dropDelay:.2,dropSpeed:9,dropDamping:1,closeDelay:0,closeSoft:1,closeSpeed:14,closeFade:.12,closeGlowReach:1,closeKick:1,frostFrom:0,frostTo:.05},vn={open:.94,openBounce:.18,close:.56,closeBounce:.1,reach:.43,reachBounce:.47,size:.33,sizeBounce:0,reachAcross:.54,reachAcrossBounce:.28,sizeAcross:.58,sizeAcrossBounce:.2,round:.5,roundFrom:.55,roundUntil:.85,labelFrom:.01,labelTo:.12,labelBlur:3,contentFrom:.3,contentTo:.7,closeFade:.12,contentBlur:8,contentZoom:.22,contentZoomFrom:.45,frostFrom:0,frostTo:.3},Ct=(m,a,F)=>m+(a-m)*F,E=(m,a=0,F=1)=>Math.max(a,Math.min(F,m)),ra=(m,a,F)=>{const y=E((F-m)/(a-m));return y*y*(3-2*y)},yn=(m,a,F)=>[Ct(m[0],a[0],F),Ct(m[1],a[1],F),Ct(m[2],a[2],F)],Mn=m=>`rgb(${Math.round(m[0]*255)} ${Math.round(m[1]*255)} ${Math.round(m[2]*255)})`,an=m=>!!m&&m!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(m)&&!/\/\s*0\)$/.test(m);function En(m){for(let a=m;a;a=a.parentElement){const F=getComputedStyle(a).backgroundColor;if(an(F))return F}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}const on=120,or=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],rr=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,rn=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,nr=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform vec2 uAt;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
uniform vec4 uCorners, uFieldCorners;
#ifdef DROPS
uniform vec3 uDrop;
uniform vec4 uDrops[4];
uniform float uDropCount;
#endif
uniform float uNever;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform vec4 uBlobLine;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
#ifdef BEND
uniform vec2 uRadial;
uniform vec4 uBezel;
#else
const vec2 uRadial = vec2(0.0);
const vec4 uBezel = vec4(0.0);
#endif
uniform float uBezelShine;
#ifdef FACE
#ifdef TAB
uniform vec4 uTab;
#else
const vec4 uTab = vec4(0.0, 0.0, 1.0, 0.0);
#endif
uniform vec4 uFace, uFaceBend, uFaceLight, uFaceCast;
uniform float uFaceAim;
uniform vec3 uFaceMore;
uniform vec4 uFaceTint;
uniform vec2 uFaceMade;
uniform vec4 uFrame;
uniform vec2 uFrameOn;
uniform vec3 uKept;
uniform highp sampler2DArray uKeptPic;
#endif
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLook;
uniform sampler2D uFrostPic;
#ifdef PASS
uniform vec4 uFrostPass;
#else
const vec4 uFrostPass = vec4(0.0);
#endif
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
uniform float uNearFade;
out vec4 outColor;

vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
#ifdef FACE
float tabProfile(float within, float band) {
  float t = clamp(within / max(band, 1e-4), 0.0, 1.0);
  return 1.0 - sqrt(t * (2.0 - t));
}
float faceCover(float d, float px) {
  return 1.0 - smoothstep(-0.8 * px, 0.8 * px, d);
}
float faceLine(float d, float width, float px) {
  float line = 7.0 * (faceCover(d - width * 0.173, px) + faceCover(d - width * 0.827, px)) + 16.0 * faceCover(d - width * 0.5, px);
  return max(line / 30.0 - faceCover(d, px), 0.0);
}
float faceEdge(float x) {
  float a = abs(x) * 0.70710678;
  float t = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
  float t2 = t * t;
  return 0.5 * (1.0 + sign(x) * (1.0 - 1.0 / (t2 * t2)));
}
float faceLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 faceFinish(vec3 seen, vec2 n, float d, float px, vec2 light, float follow) {
  if (d <= -18.0 || follow < 0.0) return seen;
  float depth = max(-d, 0.0);
  vec2 from = normalize(mix(vec2(0.0, -1.0), uLightDir, follow) + vec2(1e-4, 0.0));
  float facing = follow > 0.0 ? dot(n, from) : -n.y;
  float flank = 1.0 - abs(facing);
  float bump = depth < 7.0 ? smoothstep(0.0, 7.0, depth) : 1.0 - smoothstep(7.0, 18.0, depth);
  seen *= 1.0 - 0.019 * (max(facing, 0.0) * bump + flank * (1.0 - smoothstep(5.0, 17.0, depth)));
  float shine = abs(facing * facing * facing);
  shine *= mix(1.0, facing > 0.0 ? 2.8 : 0.6, follow);
  seen += (1.0 - seen) * light.y * shine * max(1.0 - depth / 6.0, 0.0);
  return min(seen + light.x * shine * faceLine(-d, 1.02, px) / max(faceCover(d, px), 1e-4), vec3(1.0));
}
float faceHairline(vec3 page, vec2 n, float d, float px, vec2 dark) {
  return faceLine(d, 0.85, px) * min(dark.x * mix(dark.y, 1.0, 1.0 - abs(n.y)) / max(faceLuma(page), 0.35), 0.9);
}
vec3 tabField(vec2 p, vec2 h) {
  float r = min(h.x, h.y);
  vec2 v = p - clamp(p, r - h, h - r);
  float l = length(v);
  return vec3(l > 1e-4 ? v / l : vec2(0.0, -1.0), l - r);
}
vec2 tabUv(vec2 p) {
  return toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx * uFaceCast.w);
}
vec3 tabSeen(vec2 p, vec2 h) {
  vec3 f = tabField(p, h);
  if (f.z >= 0.0) return backdrop(tabUv(p), 0.0);
  float within = -f.z;
  float size = 2.0 * min(h.x, h.y);
  float inner = min(60.0, 0.15 * size) * uTab.x * tabProfile(within, min(0.1 * size, 20.0) * uTab.x);
  float below = 9.0 * uTab.y * tabProfile(within + inner, 36.0);
  vec3 ground = backdrop(tabUv(p + f.xy * (below * uTab.x - inner)), 0.0);
  float material = 0.2 * size * uTab.x * tabProfile(within, 0.16 * size);
  float content = 17.5 * uTab.x * tabProfile(within + material, 11.2);
  vec4 label = textureLod(uFront, tabUv((p - f.xy * (material + content)) / max(uTab.z, 1e-3)), 0.0);
  label.rgb = min(label.rgb + label.a * uTab.w * 0.62 * max(ground - 0.06, 0.0), vec3(label.a));
  return label.rgb + ground * (1.0 - label.a);
}
vec3 tabLens(vec2 p) {
  vec2 h = uHalf / (uCssPx * uFaceCast.w);
  float px = uDevicePx / (uCssPx * uFaceCast.w);
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float depth = max(-f.z, 0.0);
  vec3 seen = tabSeen(p, h);
  if (depth < 14.0) {
    vec2 way = mat2(-0.258819, 0.965926, 0.965926, 0.258819) * n * (2.0 * min(h.x, h.y) * uTab.x / 57.0);
    vec3 w1 = tabSeen(p + way, h);
    vec3 c1 = tabSeen(p - way, h);
    vec3 w2 = tabSeen(p + 2.0 * way, h);
    vec3 c2 = tabSeen(p - 2.0 * way, h);
    vec3 w3 = tabSeen(p + 3.0 * way, h);
    vec3 c3 = tabSeen(p - 3.0 * way, h);
    vec3 parted = vec3(
      (w1.r + 2.0 * w2.r + 3.0 * w3.r) / 6.0,
      (3.0 * seen.g + 2.0 * (w1.g + c1.g) + w2.g + c2.g) / 9.0,
      (c1.b + 2.0 * c2.b + 3.0 * c3.b) / 6.0);
    seen = mix(seen, parted, (1.0 - depth / 14.0) * smoothstep(0.0, px, depth) * uTab.x);
  }
  return seen;
}
vec4 tabFace(vec2 p) {
  vec2 h = uHalf / uCssPx;
  float px = uDevicePx / uCssPx;
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float d = f.z;
  float cover = faceCover(d, px);
  float dark = 0.0;
  if (cover < 1.0) {
    float sigma = mix(1.0, 3.0, uTab.x);
    float drop = tabField(p - vec2(0.0, 8.0), h).z;
    dark = 0.1 * uTab.x * (faceEdge((drop + 4.0) / sigma) - faceEdge(drop / sigma));
    dark += min((1.45 + 0.6 * abs(n.y)) * faceHairline(backdrop(toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx), 0.0), n, d, px, uFaceLight.zw), 0.95) * uTab.x * (1.0 - dark);
  }
  if (cover <= 0.0) return vec4(0.0, 0.0, 0.0, dark);
  vec3 seen = tabLens(p / uFaceCast.w);
  float depth = max(-d, 0.0);
  float weight = uTab.x * (1.0 - smoothstep(0.16, 0.4, depth / min(h.x, h.y)));
  if (weight > 0.0) {
    vec3 lit = faceFinish(seen, n, d, px, uFaceLight.xy, uFaceAim);
    lit *= 1.0 - min(faceLine(-d, px * 0.9, px) / max(cover, 1e-4), 1.0) * mix(0.16, 0.07 * (1.0 - abs(n.y)), uTab.w);
    seen = mix(seen, lit, weight);
  }
  return vec4(seen * cover, cover + dark * (1.0 - cover));
}
#endif
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
#ifdef FACE
vec2 squircleTurn(float s, float psi) {
  float from = 1.5707963 - 0.7853982 * s;
  if (s < 1e-3 || psi <= from) return vec2(1.0, 0.0);
  float span = 1.5707963 + atan(s) - from;
  float root = sqrt(1.0 + s * s);
  float m1 = s * root * span;
  float k1 = s * s * (-0.76417 + s * (0.00658 + s * (1.63745 - 0.77474 * s)));
  float k2 = s * s * (0.29963 + s * (-0.15395 + s * (0.60184 + 0.57503 * s)));
  float u = clamp((psi - from) / span, 0.0, 1.0);
  float v = 1.0 - u;
  float bump = u * u * v * v;
  float bumps = 2.0 * u * v * v - 2.0 * u * u * v;
  float at = 1.0 + u * u * ((3.0 - 2.0 * u) * (root - 1.0) + (u - 1.0) * m1) + k1 * bump + k2 * bump * u;
  float slope = u * (6.0 * v * (root - 1.0) + (3.0 * u - 2.0) * m1) + k1 * bumps + k2 * (bumps * u + bump);
  return vec2(at, slope / span);
}
float squircle(vec2 p, vec2 b, float r, float much) {
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  float edge = max(q.x, q.y) - r;
  if (r < 1e-3) return edge;
  vec2 s = clamp(b / r - 1.0, 0.0, 0.8125 * much);
  float span = length(q);
  if (span < 1e-4 || q.y < -s.y * q.x || q.x < -s.x * q.y) return edge;
  float phi = atan(q.y, q.x);
  bool top = phi > 0.7853982;
  vec2 turn = squircleTurn(top ? s.x : s.y, top ? phi : 1.5707963 - phi);
  float slope = turn.y / turn.x;
  return max((span - r * turn.x) * inversesqrt(1.0 + slope * slope), edge);
}
#endif
float bodyRect(vec2 p, vec4 r) {
#ifdef FACE
  if (uFaceMade.y > 0.0) return squircle(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z), uFaceMade.y);
#endif
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
#ifdef DROPS
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
#endif
  return body;
}
float blobRect(vec2 p) {
#ifdef FACE
  if (uFrameOn.y > 0.0) return squircle(p - uBlob.xy, uBlob.zw, uBlobShape.x, 1.0);
#endif
  return roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x);
}
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
float selfShape(vec2 p) {
  float s = bodyShape(p);
#ifdef BLOB
  if (uBlobShape.y <= 0.0) return s;
  return melt(blobRect(p), s, blobSoft(p));
#else
  return s;
#endif
}
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
float shape(vec2 p) {
  float s = selfShape(p);
#if defined(NEAR) || defined(BLOB)
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
#else
  if (uNever > 0.0) s = min(s, length(p) - uNever);
#endif
  return s;
}
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
#ifdef BLOB
  if (uBlobShape.y > 0.0) f = melt(blobRect(p), f, blobSoft(p));
#endif
#ifdef NEAR
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
#endif
  return f;
}
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, (gl_FragCoord.xy - uAt) * uFrostPass.zw).rgb;
}

#ifdef FACE
vec4 spelled(float x) {
  highp uint bits = floatBitsToUint(x);
  return vec4(uvec4(bits, bits >> 8, bits >> 16, bits >> 24) & 255u) / 255.0;
}
float kept(int colour) {
  highp uvec4 b = uvec4(texelFetch(uKeptPic, ivec3(ivec2(gl_FragCoord.xy - uAt - uKept.yz), colour), 0) * 255.0 + 0.5);
  return uintBitsToFloat(b.x | b.y << 8 | b.z << 16 | b.w << 24);
}
vec3 faceFrost(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += pow(max(backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod), vec3(0.0)), vec3(uFaceBend.w)) * w;
    total += w;
  }
  return pow(sum / total, vec3(1.0 / uFaceBend.w));
}
vec3 faceGlass(vec3 frost, vec2 local, vec2 n, float d) {
  float px = uDevicePx / uCssPx;
  float dist = d / uCssPx;
  float within = max(-dist, 0.0);
  float halfMin = min(uHalf.x, uHalf.y) / uCssPx;
  float luma = faceLuma(frost);
  float most = max(max(frost.r, frost.g), frost.b);
  float chroma = most - min(min(frost.r, frost.g), frost.b);
  float saturation = uFace.w * (1.0 - 0.38 * smoothstep(0.12, 0.72, chroma));
  vec3 seen = uFace.x > 0.0 ? clamp(vec3(uFace.x + luma * (uFace.y - uFace.z * luma)) + (frost - luma) * saturation, 0.0, 1.0) : frost;
  if (within < 1.0 && uFace.x > 0.0) {
    float outer = max(16.0, halfMin * 0.5) * tabProfile(within, max(16.0, halfMin * 0.4));
    seen = mix(seen, faceFrost(uCenter + local + n * outer * uCssPx, uFaceMore.y), 0.6 * (1.0 - within));
  }
  if (uFaceTint.a > 0.0) seen = mix(seen, clamp(uFaceTint.rgb * (0.75 + 0.5 * faceLuma(seen)), 0.0, 1.0), uFaceTint.a);
  vec3 lit = faceFinish(seen, n, dist, px, uFaceLight.xy, uFaceAim);
  bool crisp = uFaceMore.y <= 0.0;
  float reach = min(crisp ? 5.0 : 12.0, 0.6 * halfMin);
  if (within < reach && uFaceAim >= 0.0) {
    float wash = 1.0 - within / reach;
    vec2 edge = uCenter + local - n * d;
    vec2 ray = n * 60.0 * uCssPx;
    float soft = uFaceMore.y * 1.6;
    vec3 nearby;
    if (crisp) {
      vec2 side = vec2(-ray.y, ray.x) * 0.1;
      nearby = 0.24 * around(edge + ray * 0.24 - side, 0.0) + 0.22 * around(edge + ray * 0.4 + side, 0.0) + 0.2 * around(edge + ray * 0.57, 0.0) + 0.18 * around(edge + ray * 0.76 - side, 0.0) + 0.16 * around(edge + ray * 0.98 + side, 0.0);
    } else {
      vec3 far = around(edge + ray, soft);
      nearby = max(0.42 * around(edge + ray * 0.33, soft) + 0.34 * around(edge + ray * 0.66, soft) + 0.24 * far, 0.62 * far);
    }
    float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
    if (hue > 0.008) {
      vec3 delta = max(nearby - around(edge, soft), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      if (peak > 0.0) {
        float bevel = faceLine(-dist, 1.2, px) / max(faceCover(dist, px), 1e-4);
        vec2 off = (local - n * d - vec2(uBodyX, 0.0)) / uHalf;
        float glint = 1.0 - smoothstep(0.0, 0.75, abs(dot(off, vec2(-n.y, n.x))));
        lit += (1.0 - lit) * delta * (crisp ? 0.55 : inversesqrt(0.05 + peak)) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + (0.66 + 0.2 * glint) * bevel);
      }
    }
  }
  return lit;
}
#endif
void main() {
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = gl_FragCoord.xy - uAt;
  if (pre) fc *= uFrostPass.y;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);
#ifdef FACE
  bool faced = uFaceBend.x > 0.0;
  bool blends = faced && uFaceMore.x < 1.0;
  if (faced && uTab.x > 0.0) {
    outColor = pre ? vec4(0.0) : tabFace((local - vec2(uBodyX, 0.0)) / uCssPx);
    return;
  }
#endif

  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  float aa = max(fwidth(dist), 1e-4);
#ifdef FACE
  if (faced && !blends) aa = 0.8 * uDevicePx;
#endif
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  float cover = 1.0;
#ifdef NEAR
  if (uNearCount > 0.0) {
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
  }
#else
  if (uNever > 0.0) cover *= uNever;
#endif
  bool bare = !pre && mask * cover < 1.0;

  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float stacked = 0.0;
#ifdef NEAR
  if (bare && uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
  }
#endif
  float sh = 0.0;
  bool shaded = bare && (uShadow > 0.0 || uNearCount > 0.0);
#ifdef FACE
  if (faced && !blends) shaded = false;
#endif
  if (shaded) {
    float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
    float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
    float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
    float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
    sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));
#ifdef FACE
  if (faced && bare) {
    float shade = uFaceCast.z * (1.0 - faceEdge(caster(local - vec2(0.0, uFaceCast.x * uCssPx)) / (uFaceCast.y * uCssPx)));
    float d = dist / uCssPx;
    if (d < 2.5 && uFaceLight.z > 0.0) {
      float e = 0.5 * uCssPx;
      vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);
      shade += (1.0 - shade) * faceHairline(backdrop(toUv(uCenter + local), 0.0), n, d, uDevicePx / uCssPx, uFaceLight.zw);
    }
    outsideCol = mix(outsideCol, vec4(0.0, 0.0, 0.0, shade), uFaceMore.x);
  }
  float frameHere = uFrameOn.y > 0.0 ? max(uFrameOn.x, uBlobShape.y > 0.0 ? smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 0.0) : 0.0;
  vec2 frameOut = vec2(0.0, -1.0);
#ifdef FRAME
  if (frameHere > 0.0 && dist > -18.0 * uCssPx && dist < 2.5 * uCssPx) {
    float e = 0.5 * uCssPx;
    frameOut = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float line = frameHere * faceHairline(backdrop(toUv(uCenter + local), 0.0), frameOut, dist / uCssPx, uDevicePx / uCssPx, uFrame.zw);
    outsideCol = vec4(0.0, 0.0, 0.0, line) + outsideCol * (1.0 - line);
  }
#endif
#endif

  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  if (uNearCount > 0.0) {
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

#ifdef FACE
  vec3 faceBody = vec3(0.0);
  float faceShare = blends ? uFaceMore.x * (uBlobShape.y > 0.0 ? 1.0 - smoothstep(-2.0, uFaceMore.z, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 1.0) : 1.0;
  if (faced && faceShare > 0.0 && !(pre && blends)) {
    float e = 0.5 * uCssPx;
    vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float halfMin = min(uHalf.x, uHalf.y);
    float pull = halfMin * uFaceBend.y * tabProfile(max(-dist, 0.0), clamp(uFaceBend.x * uCssPx, uCssPx, halfMin));
    float deep = pre || blends ? 0.0 : frostDeep(dist);
    vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
    if (uKept.x > 3.5) frost = vec3(kept(0), kept(1), kept(2));
    else if (deep < 1.0) {
      vec2 at = uCenter + local;
      vec3 here = uFaceMore.y > 0.0 ? faceFrost(at - n * pull, uFaceMore.y) : backdrop(toUv(at - n * pull), 0.0);
      float parted = uFaceMade.x * pull / max(halfMin * uFaceBend.y, 1e-3);
      if (parted > 0.001) {
        vec2 red = at - n * pull * (1.0 - parted);
        vec2 blue = at - n * pull * (1.0 + parted);
        here.r = uFaceMore.y > 0.0 ? faceFrost(red, uFaceMore.y).r : backdrop(toUv(red), 0.0).r;
        here.b = uFaceMore.y > 0.0 ? faceFrost(blue, uFaceMore.y).b : backdrop(toUv(blue), 0.0).b;
      }
      frost = mix(here, frost, deep);
    }
    if (pre) {
      outColor = vec4(frost, 1.0);
      return;
    }
    if (uKept.x > 0.5 && uKept.x < 3.5) {
      outColor = spelled(uKept.x < 1.5 ? frost.r : uKept.x < 2.5 ? frost.g : frost.b);
      return;
    }
    vec3 face = faceGlass(frost * (1.0 - uFaceBend.z), local, n, dist);
    faceBody = face;
    if (uFaceAim >= 0.0) {
      float glow = glowAt;
      if (uNearCount > 0.0) glow = glow * ownLight + glowNear;
      float faceL = max(faceLuma(face), 1e-4);
      face *= pow(faceL, 1.0 / (1.0 + glow)) / faceL;
      float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
      if (uNearCount > 0.0) white = white * ownLight + lightNear;
      face = mix(face, vec3(1.0), min(white, 1.0));
#ifdef LIT
      if (!blends) {
        outColor = mix(outsideCol, vec4(clamp(face, 0.0, 1.0), 1.0), mask * cover);
        return;
      }
      faceBody = face;
#else
      outColor = mix(outsideCol, vec4(clamp(face, 0.0, 1.0), 1.0), mask * cover);
      return;
#endif
    }
  }
#endif

#ifdef LIT
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
#ifdef FACE
  if (faced && !blends) {
    glass = faceBody;
  } else if (uTab.x > 0.0) {
    glass = tabLens((local - vec2(uBodyX, 0.0)) / (uCssPx * uFaceCast.w));
  } else
#endif
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
#ifdef FACE
  if (blends && uFaceAim < 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  float mirrorShare = 1.0;
#ifdef NEAR
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }
#endif

  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
#ifdef FACE
  if (frameHere > 0.0 && dist > -18.0 * uCssPx) {
    float px = uDevicePx / uCssPx;
    float d = dist / uCssPx;
    vec3 framed = faceFinish(clamp(glass, 0.0, 1.0), frameOut, d, px, uFrame.xy, 0.0);
    if (d > -12.0) {
      float wash = 1.0 + min(d, 0.0) / 12.0;
      vec2 edge = uCenter + local - frameOut * dist;
      vec2 ray = frameOut * 24.0 * uCssPx;
      float lod = log2(max(12.0 * uCssPx * uUnit, 1.0));
      vec3 nearby = 0.4 * backdrop(toUv(edge + ray * 0.33), lod) + 0.35 * backdrop(toUv(edge + ray * 0.66), lod) + 0.25 * backdrop(toUv(edge + ray), lod);
      vec3 delta = max(nearby - backdrop(toUv(edge), lod), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
      if (peak > 0.0 && hue > 0.008) {
        float bevel = faceLine(-d, 1.2, px) / max(faceCover(d, px), 1e-4);
        framed += (1.0 - framed) * delta * inversesqrt(0.05 + peak) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + 0.76 * bevel);
      }
    }
    glass = mix(glass, framed, frameHere);
  }
  if (blends && uFaceAim >= 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  vec4 fg = texture(uFront, (gl_FragCoord.xy - uAt) / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
#endif
}
`;function nn(){const m=document.createElement("canvas"),a=m.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!a)return null;const F=(e,t)=>{const r=a.createShader(e);return r?(a.shaderSource(r,t),a.compileShader(r),r):null},y=a.getExtension("KHR_parallel_shader_compile"),Z=F(a.VERTEX_SHADER,rr);if(!Z)return null;const oe=0;a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW),a.enableVertexAttribArray(oe),a.vertexAttribPointer(oe,2,a.FLOAT,!1,0,0);const de=()=>{const e=document.createElement("canvas");return{canvas:e,ctx:e.getContext("2d")}},re=e=>{a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,e?a.LINEAR_MIPMAP_LINEAR:a.LINEAR)},Q=e=>{const t=a.createTexture();return a.bindTexture(a.TEXTURE_2D,t),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,1,1,0,a.RGBA,a.UNSIGNED_BYTE,new Uint8Array(4)),re(e),e&&a.generateMipmap(a.TEXTURE_2D),t},ne={clear:de(),face:de()},he=(e,t,r,n)=>e.tex&&e.w===t&&e.h===r?(a.bindTexture(a.TEXTURE_2D,e.tex),!1):(e.tex&&a.deleteTexture(e.tex),e.tex=a.createTexture(),a.bindTexture(a.TEXTURE_2D,e.tex),re(n),a.texStorage2D(a.TEXTURE_2D,n?Math.floor(Math.log2(Math.max(t,r)))+1:1,a.RGBA8,t,r),e.w=t,e.h=r,!0),He=(e,t,r,n,s=r,l=ne.clear)=>{const o=t.width,c=t.height;if(he(e,o,c,r)&&(n=null),n&&l.ctx){const u=Math.min(o,Math.max(l.canvas.width,n.w)),b=Math.min(c,Math.max(l.canvas.height,n.h));(l.canvas.width!==u||l.canvas.height!==b)&&(l.canvas.width=u,l.canvas.height=b),n={x:Math.min(n.x,o-u),y:Math.min(n.y,c-b),w:u,h:b};const x=l.ctx;x.globalCompositeOperation="copy",x.imageSmoothingEnabled=!1,x.drawImage(t,n.x,n.y,n.w,n.h,0,0,n.w,n.h),a.texSubImage2D(a.TEXTURE_2D,0,n.x,c-n.y-n.h,a.RGBA,a.UNSIGNED_BYTE,l.canvas)}else n=null,a.texSubImage2D(a.TEXTURE_2D,0,0,0,a.RGBA,a.UNSIGNED_BYTE,t);return s&&a.generateMipmap(a.TEXTURE_2D),n??null},At=de(),it=de();if(!At.ctx||!it.ctx)return null;const sr=12,Ue=new Map;let lr=0;const Ha=(e,t)=>{const r=de();return r.canvas.width=e,r.canvas.height=t,r},ir=(e,t,r,n,s)=>{const l=`${e}x${t}|${r}x${n}`;let o=Ue.get(l);if(!o){if(Ue.size>=sr){let c="",u=1/0;for(const[x,w]of Ue)w.used<u&&([c,u]=[x,w.used]);const b=Ue.get(c);for(const x of b?[b.back,b.front]:[])x&&(x.canvas.width=x.canvas.height=0);Ue.delete(c)}Ue.set(l,o={back:Ha(e,t),front:null,used:0,of:s})}return r&&!o.front&&(o.front=Ha(r,n)),o.used=++lr,o},ur={most:2},cr=(e,t)=>{const r=e.refraction;if(!r||e.blob?.material||E(r.blurMix??1)<1)return 0;const n=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,e.tune?.frostEdge??1))*t;return n>0?E(Math.floor(Math.log2(n*.8)-.5),0,ur.most):0},fr=(e,t,r)=>{const n=e.refraction;return n.tab?!0:r||e.face||e.frame||(n.blur??0)>0||e.blob||(e.droplet?.r??0)>0||e.droplets?.length||(n.radial??0)>0||(n.bezel?.depth??0)>0?!1:Math.max(n.blurCenter,n.blurEdge)+Math.log2(Math.max(e.unit*t/2.27,.001))<-.01},tt=new Map,ye=de();if(!ye.ctx)return null;const na=[],ie=new Map,me=.5,Bt=new Set,Wa=.25,dr=2,Fe=document.createElement("canvas"),ut=Fe.getContext("2d",{willReadFrequently:!0}),hr=e=>{if(!ut)return null;const t=Math.max(1,Math.round(e.width*Wa)),r=Math.max(1,Math.round(e.height*Wa));return(Fe.width<t||Fe.height<r)&&(Fe.width=Math.max(Fe.width,t),Fe.height=Math.max(Fe.height,r)),ut.globalCompositeOperation="copy",ut.imageSmoothingQuality="high",ut.drawImage(e,0,0,e.width,e.height,0,0,t,r),ut.getImageData(0,0,t,r).data},mr=(e,t)=>{if(e.length!==t.length)return!0;for(let r=0;r<e.length;r++)if(Math.abs(e[r]-t[r])>dr)return!0;return!1};let Le;const Pt=()=>{if(Le!==void 0)return Le;Le=null;const e=F(a.FRAGMENT_SHADER,rn),t=a.createProgram(),r=a.createFramebuffer();return!e||!t||!r?null:(a.attachShader(t,Z),a.attachShader(t,e),a.bindAttribLocation(t,oe,"a"),a.linkProgram(t),Le={program:t,at:null,fbo:r,sure:!1})},Ya=()=>{const e=Pt();if(!e||e.sure)return!!e;if(a.getProgramParameter(e.program,a.LINK_STATUS)){a.useProgram(e.program),a.uniform1i(a.getUniformLocation(e.program,"uWas"),4),a.uniform1i(a.getUniformLocation(e.program,"uNext"),5),e.at=a.getUniformLocation(e.program,"uMix");const t={tex:null,w:0,h:0};a.activeTexture(a.TEXTURE5),he(t,1,1,!1),a.bindFramebuffer(a.FRAMEBUFFER,e.fbo),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,t.tex,0),e.sure=a.checkFramebufferStatus(a.FRAMEBUFFER)===a.FRAMEBUFFER_COMPLETE;for(const r of[a.TEXTURE4,a.TEXTURE5])a.activeTexture(r),a.bindTexture(a.TEXTURE_2D,Ge.front);e.sure&&(a.viewport(0,0,1,1),a.drawArrays(a.TRIANGLES,0,3)),a.deleteTexture(t.tex),a.bindFramebuffer(a.FRAMEBUFFER,null),a.useProgram(dt?.program??null)}return e.sure||(Le=null),e.sure},sa=e=>{[e.pic,e.next]=[e.next,e.pic],e.since=0},br=(e,t)=>{if(!Ya())return sa(e);const r=Le;a.activeTexture(a.TEXTURE4),a.bindTexture(a.TEXTURE_2D,e.was.tex),a.activeTexture(a.TEXTURE5),a.bindTexture(a.TEXTURE_2D,e.next.tex),a.activeTexture(a.TEXTURE2),he(e.pic,e.w,e.h,!0),a.bindFramebuffer(a.FRAMEBUFFER,r.fbo),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,e.pic.tex,0),a.viewport(0,0,e.w,e.h),a.useProgram(r.program),a.uniform4f(r.at,e.dx,e.dy,t,0),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),a.useProgram(dt?.program??null),a.generateMipmap(a.TEXTURE_2D)},la=400,pr=2e3;let ct=!1,qa=!1;const Ge={back:Q(!0),front:Q(!1)};for(const e of[a.TEXTURE1,a.TEXTURE2,a.TEXTURE3])a.activeTexture(e),a.bindTexture(a.TEXTURE_2D,Ge.front);const ia=a.createTexture();a.activeTexture(a.TEXTURE6),a.bindTexture(a.TEXTURE_2D_ARRAY,ia),a.texStorage3D(a.TEXTURE_2D_ARRAY,1,a.RGBA8,1,1,3),a.activeTexture(a.TEXTURE0);const xr=120,ua={reach:48,after:600};a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!0),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0);const Nt={area:15e4,sigma:5,texel:2.5,most:3},k={tex:null,fbo:null,w:0,h:0,broken:!1},gr=(e,t)=>{if(k.broken)return!1;if(k.tex&&k.w>=e&&k.h>=t)return!0;const r=Math.max(k.w,e),n=Math.max(k.h,t);k.tex&&a.deleteTexture(k.tex),k.tex=a.createTexture(),a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,k.tex),re(!1),a.texStorage2D(a.TEXTURE_2D,1,a.RGBA8,r,n);const s=!k.fbo;return k.fbo??=a.createFramebuffer(),a.bindFramebuffer(a.FRAMEBUFFER,k.fbo),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,k.tex,0),s&&(k.broken=a.checkFramebufferStatus(a.FRAMEBUFFER)!==a.FRAMEBUFFER_COMPLETE),a.bindFramebuffer(a.FRAMEBUFFER,null),k.w=r,k.h=n,!k.broken},P={face:1,tab:2,frame:4,bend:8,pass:16,drops:32,blob:64,near:128,lit:256},wr=["FACE","TAB","FRAME","BEND","PASS","DROPS","BLOB","NEAR","LIT"],Ut=511,at=P.face|P.tab|P.frame,ca=e=>y?e|(e&at?P.face:P.lit)|(e&P.frame?P.lit:0)|(e&P.bend?P.pass:0):e&at?Ut:Ut&~at,Va=P.drops|P.blob|P.near,We=new Map,ft=new Map;let dt=null;const $a=e=>{let t=0;for(;e;e&=e-1)t++;return t},ot=e=>{const t=We.get(e);if(t)return t;const r=F(a.FRAGMENT_SHADER,nr.replace(`
`,`
${wr.map((l,o)=>e&1<<o?`#define ${l}
`:"").join("")}`)),n=a.createProgram();if(!r||!n)return;a.attachShader(n,Z),a.attachShader(n,r),a.bindAttribLocation(n,oe,"a"),a.linkProgram(n);const s={parts:e,started:n,shader:r};return We.set(e,s),s},fa=e=>!y||!!a.getProgramParameter(e,y.COMPLETION_STATUS_KHR),ht=e=>e.ready!==void 0||fa(e.started),Ka=e=>{if(e.ready!==void 0)return e.ready;if(!a.getProgramParameter(e.started,a.LINK_STATUS))return a.isContextLost()||console.warn("[liquid-glass] shader failed to compile",[Z,e.shader].map(r=>a.getShaderInfoLog(r)).join(" ")),e.ready=null;ft.clear();const t=e.started;return a.useProgram(t),a.uniform1i(a.getUniformLocation(t,"uBack"),0),a.uniform1i(a.getUniformLocation(t,"uFront"),1),a.uniform1i(a.getUniformLocation(t,"uAround"),2),a.uniform1i(a.getUniformLocation(t,"uFrostPic"),3),a.uniform1i(a.getUniformLocation(t,"uKeptPic"),6),dt=e.ready={program:t,at:new Map,held:new Map,frostPassAt:a.getUniformLocation(t,"uFrostPass"),frostPassHeld:0,keptAt:a.getUniformLocation(t,"uKept"),reads:!1,origin:a.getUniformLocation(t,"uAt"),warm:!1}},De=(e,t)=>{let r,n=1/0;for(const s of We.values()){if((s.parts&e)!==e||(s.parts^e)&P.face||!t(s))continue;const l=16*$a(s.parts&~e&Va)+$a(s.parts&~e);l<n&&([r,n]=[s,l])}return r},Gt=e=>(e.sync&&a.getSyncParameter(e.sync,a.SYNC_STATUS)===a.SIGNALED&&(a.deleteSync(e.sync),e.sync=null,ft.clear()),e.ready===null||!!e.ready?.warm&&!e.sync),ja=e=>{const t=ft.get(e);if(t)return t;let r=De(e,s=>!!s.ready&&Gt(s))??De(e,s=>!!s.ready);for(;!r?.ready&&(r=De(e,s=>s.ready===void 0&&fa(s.started))??De(e,s=>s.ready===void 0)??(We.has(e)?void 0:ot(e)),!!r);)Ka(r);const n=r?.ready??(e&at?ja(ca(e&~at)):null);return n&&(ft.set(e,n),y&&Xt(e)),n},Ja=e=>{dt!==e&&(dt=e,a.useProgram(e.program))},da=(e,t)=>{const r=e.refraction,n=r&&!e.blob?.material?Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,e.tune?.frostEdge??1))*t:0,s=n>=Nt.sigma&&4*e.hx*e.hy*t*t>=Nt.area?Math.min(Nt.most,Math.floor(n/Nt.texel)):0;return s>=2?s:0},Dt=(e,t,r)=>{const n=e.refraction;let s=0;e.face&&(s|=P.face),n?.tab&&(s|=P.tab),e.frame&&(s|=P.frame);const l=e.face?.bezel??0,o=l>0&&(e.face?.share??1)>=1;return!(o&&e.face?.kitLight===void 0)&&!(l>0&&(n?.tab?.lift??0)>0)&&(s|=P.lit),!o&&((n?.radial??0)>0||(n?.bezel?.depth??0)>0)&&(s|=P.bend),r&&(s|=P.pass),((e.droplet?.r??0)>0||e.droplets?.length)&&(s|=P.drops),e.blob&&(s|=P.blob),t&&(s|=P.near),ca(s)},Za=[Ut,Ut&~at],ha=new Set;let ma=!1;const Ye=[],Me={wait:100,calm:1e3,most:4e3,last:2e3,tries:30,load:3e3};let mt=0,_t=!1;const Qa=e=>!!De(e,t=>t.ready!==null&&!(t.parts&~e&Va)),ba=e=>{const t=Ka(e);if(t){Ja(t);for(const r of[a.TEXTURE2,a.TEXTURE1,a.TEXTURE0])a.activeTexture(r),a.bindTexture(a.TEXTURE_2D,Ge.front);a.viewport(0,0,1,1),a.drawArrays(a.TRIANGLES,0,3),e.sync=a.fenceSync(a.SYNC_GPU_COMMANDS_COMPLETE,0),a.flush(),t.warm=!0,ft.clear()}};let bt=0,pa=0;const eo=e=>{const{pointerType:t,buttons:r}=e;e.type==="pointermove"&&t==="mouse"&&!r?pa=performance.now():bt=performance.now()},vr=["pointermove","pointerdown","touchmove","wheel","scroll","keydown"],to=e=>{for(const t of vr)e?window.addEventListener(t,eo,{passive:!0,capture:!0}):window.removeEventListener(t,eo,{capture:!0})},rt=e=>Za.includes(e.parts);let ao=0;const oo=()=>{const e=[...We.values()].filter(t=>t.sync||t.ready!==null&&!t.ready?.warm&&(ao<Me.tries||!rt(t)));return e.find(t=>t.sync)??e.find(t=>!rt(t)&&ht(t))??e.find(t=>!rt(t))??e[0]},ro=()=>y?Za.filter(e=>!We.has(e)):[],pt=()=>[...q.keys()].some(e=>e.visible);let no=!1;const yr=()=>!!document.getAnimations?.().some(e=>e.playState==="running"&&e.playbackRate!==0);let so,Ot=0,lo=0,io=!1;const qe=()=>{if(be||pt())return;if(mt){if(!_t||!Ye.length)return;clearTimeout(mt)}mt=0;const e=oo();if(e!==so&&([so,Ot]=[e,performance.now()]),io!==!!e&&to(io=!!e),!e&&!Ye.length&&!ro().length)return;const t=()=>{if(mt=0,be)return to(!1);if(pt())return;if(document.hidden)return document.addEventListener("visibilitychange",qe,{once:!0});Le&&!Le.sure&&fa(Le.program)&&Ya();const n=ro();if(Ye.length){for(const s of Ye.splice(0))Qa(s)||ot(s);a.flush()}else if(n.length&&[...We.values()].every(ht))n.forEach(ot),a.flush();else{const s=performance.now(),l=oo();if(l?.sync)Gt(l);else if(l&&ht(l)){lo||=s;const o=s-(rt(l)?Math.max(bt,pa):bt)>Me.calm;o&&s-Ot>Me.calm&&!Oe&&!yr()?ba(l):rt(l)?ao+=o?1:0:(o&&s-Ot>Me.most||!fo()&&s-lo<Me.load&&!Oe&&s-bt>Me.wait)&&ba(l)}}qe()};_t=!Ye.length&&!!e&&rt(e)&&!e.sync&&ht(e);const r=Me.calm+Math.max(bt,pa,Ot)-performance.now();mt=window.setTimeout(()=>{_t=!1,typeof requestIdleCallback=="function"?requestIdleCallback(t,{timeout:1e3}):t()},_t?r>0?r+Me.wait:Me.last:Me.wait)},Xt=e=>{!Ye.includes(e)&&!Qa(e)&&Ye.push(e),qe()},uo=e=>ca(e.reduce((t,r)=>t|P[r],0)),zt=(e=["face","tab","lit"],t=!1)=>{const r=uo(e);if(t)return Xt(r);ha.add(r),!ma&&(ma=!0,queueMicrotask(()=>{ma=!1;const n=[...ha];if(ha.clear(),!be){for(const s of[P.face,0]){const l=n.filter(c=>(c&P.face)===s),o=l.reduce((c,u)=>c|u,0);l.length&&!De(o,c=>c.ready!==null)&&ot(o)}S.fade>0&&Pt(),a.flush(),y&&n.forEach(Xt),qe()}}))},xa={most:2e4,after:5e3},q=new Map,xt=new Map;let ga=!1,gt=!1;const co=e=>{e.type==="pointerdown"&&(ga=!0);const t=e.target;if(t instanceof Node&&[...q.keys()].some(r=>V(r)?.contains(t))&&(gt=!0,A()),ga&&!q.size)for(const r of["pointerdown","keydown"])window.removeEventListener(r,co,{capture:!0})};for(const e of["pointerdown","keydown"])window.addEventListener(e,co,{passive:!0,capture:!0});const fo=()=>ga||navigator.userActivation?.hasBeenActive!==!1,Mr=e=>{if(!y||fo()||e.parts?.includes("frame"))return!1;const t=performance.getEntriesByType("navigation")[0];return!t?.loadEventEnd||performance.now()-t.loadEventEnd<xa.after},It=e=>De(e,t=>!!t.ready&&Gt(t))??De(e,t=>t.ready!==null),wa=e=>q.get(e)?.need??uo(e.parts),va=e=>{const t=It(e);return!!t&&!Gt(t)},ho=()=>[...q.keys()].some(e=>e.visible&&va(wa(e))),Er=(e,t)=>{const r=q.get(e);return!r||!e.visible?!1:(r.since||=t||1,!gt&&(va(wa(e))||ho())&&t-r.since<xa.most?!0:(q.delete(e),xt.set(e,r),pt()||qe(),!1))},Tr=(e,t)=>{const r=xt.get(e);return!r||(xt.delete(e),gt||performance.now()-r.since>=xa.most)||(!It(t)&&ot(t)&&a.flush(),!va(t)&&!ho())?!1:(r.need=t,q.set(e,r),e.dirty=!0,A(),!0)},Sr=({at:e,program:t},r)=>(e.has(r)||e.set(r,a.getUniformLocation(t,r)),e.get(r)??null),ee=[],ke=[],wt=[],f=(e,t,r,n,s)=>{ke.push(e),wt.push(r===void 0?1:n===void 0?2:s===void 0?3:4),ee.push(t,r??0,n??0,s??0)},Rr=e=>{const{held:t}=e;for(let r=0;r<ke.length;r++){const n=r*4,s=ee[n],l=ee[n+1],o=ee[n+2],c=ee[n+3];let u=t.get(ke[r]);if(u&&u[0]===s&&u[1]===l&&u[2]===o&&u[3]===c)continue;u?[u[0],u[1],u[2],u[3]]=[s,l,o,c]:t.set(ke[r],u=[s,l,o,c]);const b=Sr(e,ke[r]);b&&(wt[r]===1?a.uniform1f(b,s):wt[r]===2?a.uniform2f(b,s,l):wt[r]===3?a.uniform3f(b,s,l,o):a.uniform4f(b,s,l,o,c))}},Ht=new WeakMap,K=new Set,ue={step:256,most:2e6,side:2048,patience:12,rest:1e3,fit:64,spare:1/3},Ve=[],H={x:0,y:0,row:0},Wt=[];let Yt=0,ya=0,Ce=null,qt=!1,Ma=!1;const Ea=e=>{e.canvas.shows={}},vt=()=>{for(const{v:e,x:t,y:r,w:n,h:s,only:l}of Ve){delete e.canvas.settle,Ea(e),e.ctx.clearRect(0,0,n,s);for(const o of l)e.ctx.drawImage(m,t+o.x,m.height-r-s+o.y,o.w,o.h,o.x,o.y,o.w,o.h)}Ve.length=0,H.x=H.y=H.row=0},Ta=(e,t)=>{qt||=e>m.width||t>m.height,m.width!==e&&(m.width=e),m.height!==t&&(m.height=t)},_e=(e,t=ue.step)=>Math.ceil(e/t)*t,Vt=(e,t)=>Ta(Math.max(m.width,_e(e)),Math.max(m.height,_e(t))),Sa=(e,t=1,r=m.width,n=ue.step)=>{let s=0,l=r;for(let b=0;b<e.length;b+=2)s+=e[b]*e[b+1]*t,l=Math.max(l,e[b]);l=_e(Math.max(l,Math.min(ue.side,Math.sqrt(s))),n);let o=0,c=0,u=0;for(let b=0;b<e.length*t;b+=2){const x=b%e.length;o+e[x]>l&&(c+=u,o=u=0),o+=e[x],u=Math.max(u,e[x+1])}return{w:l,h:Math.min(c+u,ue.side,Math.floor(ue.most/l/n)*n)}},Fr=()=>{const e=[...K].filter(n=>n.visible&&Ht.get(n)?.clear===!1).map(({canvas:n})=>({w:n.width,h:n.height,b:n.getBoundingClientRect()}));let t=[],r=0;for(;e.length;){const n=e.splice(-1);let s=0;for(const{w:l,h:o,b:c}of n){s+=l*o;for(let u=e.length;u--;){const b=e[u].b;b.left<c.right&&b.right>c.left&&b.top<c.bottom&&b.bottom>c.top&&n.push(...e.splice(u,1))}}s<=r||(r=s,t=n.flatMap(({w:l,h:o})=>[l+l%2,o+o%2]))}return t},Lr=(e,t)=>{const r=e+e%2,n=t+t%2;if(Wt.push(r,n),H.x+r>m.width&&(H.y+=H.row,H.x=H.row=0),r>m.width||H.y+n>m.height){if(Ve.length&&(vt(),++Yt>1&&!ct)){const{w:l,h:o}=Sa(Wt,2);Vt(l,o)}H.x=H.y=H.row=0,Vt(r,n)}Ve.length||a.invalidateFramebuffer(a.FRAMEBUFFER,[a.COLOR]);const s={x:H.x,y:H.y};return H.x+=r,H.row=Math.max(H.row,n),s},kr=e=>{vt(),Yt&&e&&(Ce=Sa(Wt)),qt&&!e&&(Ma=!0),qt=!1,ya=Yt?ya+1:0,Ce&&ya>=ue.patience&&(Vt(Ce.w,Ce.h),Ce=null),Yt=Wt.length=0};let Ra=0;const Cr=()=>{if(Ra=0,be||Oe)return;let e=2,t=2;const r=new Set;for(const{canvas:n}of K)e=Math.max(e,n.width),t=Math.max(t,n.height),r.add(`${n.width}x${n.height}`);if(Ma&&K.size){const n=Sa(Fr(),1,e,ue.fit),s=_e(Math.max(t,n.h),ue.fit);(!(n.w<=m.width&&s<=m.height)||n.w*s<m.width*m.height*(1-ue.spare))&&Ta(n.w,s)}else Ce&&Vt(Ce.w,Ce.h);Ce=null,Ma=qt=!1,(!K.size||m.width*m.height>ue.most&&_e(e)*_e(t)<=ue.most)&&Ta(_e(e),_e(t));for(const[n,s]of Ue)if(!r.has(s.of)){for(const l of[s.back,s.front])l&&(l.canvas.width=l.canvas.height=0);Ue.delete(n)}for(const[n,s]of tt)Ht.get(n)?.clear&&(a.deleteTexture(s.back.tex),a.deleteTexture(s.front.tex),tt.delete(n));for(const n of $e.keys())Pa(n);for(const n of ie.values())if(!n.since)for(const s of[n.was,n.next])a.deleteTexture(s.tex),s.tex=null,s.w=s.h=0;if(!K.size){for(const n of[ne.clear,ne.face,ye])n.canvas.width=n.canvas.height=1;Fe.width=Fe.height=1,k.tex&&a.deleteTexture(k.tex),a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,Ge.front),k.tex=null,k.w=k.h=0}},mo=()=>{Ra||(Ra=window.setTimeout(Cr,ue.rest))},bo=window.matchMedia("(prefers-reduced-motion: reduce)");let be=!1;const Fa=document.createElement("canvas");Fa.width=Fa.height=1;const yt=Fa.getContext("2d",{willReadFrequently:!0}),Ar=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,$t=new Map,Br=e=>{if(!yt)return[1,1,1,1];const t=Ar.test(e)&&!/currentcolor/i.test(e),r=t?$t.get(e):void 0;if(r)return[r[0],r[1],r[2],r[3]];const n=document.createElement("span");n.style.color=e,document.body.appendChild(n);const s=getComputedStyle(n).color;n.remove(),yt.clearRect(0,0,1,1),yt.fillStyle=s,yt.fillRect(0,0,1,1);const[l,o,c,u]=yt.getImageData(0,0,1,1).data;return t&&($t.size>400&&$t.clear(),$t.set(e,[l/255,o/255,c/255,u/255])),[l/255,o/255,c/255,u/255]},C={x:0,y:0,active:!1,moved:!1,slid:!1,mix:0},N={x:0,y:0,over:null,id:-1},ce=new Map;let La=!1;const V=e=>e.canvas.parentElement,po=e=>!!e.blob&&Math.abs(N.x-(e.sx-e.bodyX+e.blob.x))<=e.blob.hx&&Math.abs(N.y-(e.sy+e.blob.y))<=e.blob.hy,xo=(e,t)=>{if((Math.abs(N.x-t.sx)>t.hx||Math.abs(N.y-t.sy)>t.hy)&&!po(t))return!1;if(t.free)return!0;const r=V(e);return!!r&&N.over instanceof Node&&r.contains(N.over)&&!r.matches(':disabled, [data-disabled], [aria-disabled="true"]')},Pr=e=>{const t=V(e);for(const[r,n]of ce){const s=V(r);if(r!==e&&!n.free&&r.visible&&t&&s&&s!==t&&t.contains(s)&&xo(r,n))return!1}return!0},Nr=e=>{const t=ce.get(e);return!t||e.follows||t.free||t.lent||t.press||t.key||C.mix>0||ie.get(e)?.due?!1:!(N.over instanceof Node&&V(e)?.contains(N.over))},Ur=(e,t,r)=>{const n=ce.get(e);if(!n)return!1;const s=n.press||n.key,l=$.on&&s?$.press:0;if(r){const o=n.glow.x!==l;return n.glow.x=l,n.glow.v=0,o}return Ft(n.glow,l,s?{omega:2*Math.PI/Math.max($.rise,.01),zeta:E(1-$.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max($.fade,.01),zeta:1},t)},go=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",Ae=new Map,Kt=(e,t=!1)=>{if(t)return{...Kt(e),...en};if(e<=0)return kt;if(e>=1)return Xa;const r={...kt};for(const n of Object.keys(r))r[n]=Ct(kt[n],Xa[n],e);return r},Mt=(e,t,r,n,s,l=!1,o=!1)=>{const c=V(e);if(!c)return null;let u=Ae.get(e);u||Ae.set(e,u={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});const b=c.getBoundingClientRect();u.glow.x<.08&&(u.spread.x=u.spread.v=0),u.x=t===void 0?0:E(t-(b.left+b.width/2),-b.width/2,b.width/2),u.y=r===void 0?0:E(r-(b.top+b.height/2),-b.height/2,b.height/2),u.choice=!!n,u.halo=l,u.brief=o,u.height=(n??s??c).offsetHeight,u.small=n?0:1-ra(2,2.4,(s??c).offsetWidth/Math.max(u.height,1));const x=Kt(u.small,u.brief),w=e.button===!0?1:e.flash??1;return u.level=Math.min(Math.max(u.glow.x,0)+(n?x.select:w),x.stack*w),u.hold=x.hold,A(),u},Gr=(e,t,r)=>{const n=Ae.get(e);if(!n)return!1;if(r){const b=n.glow.x!==0;return n.glow.x=n.glow.v=n.spread.x=n.spread.v=n.hold=0,b}const s=n.by!==-1||n.key||n.hold>0,l=n.hold>0;n.hold=Math.max(0,n.hold-t);const o=Kt(n.small,n.brief),c=Ft(n.glow,s?n.level:0,{omega:s?o.riseSpeed:o.fadeSpeed,zeta:1},t),u=Ft(n.spread,s||n.glow.x>.004?1:0,{omega:o.spreadSpeed,zeta:1},t);return l||c||u&&n.glow.x>.004},wo=e=>{const t=Ae.get(e);if(!t||t.glow.x<=.004)return;const r=Kt(t.small,t.brief),n=Math.max(.5,e.grow??1),s=E(t.spread.x),l=t.choice?r.selectReach+r.selectSpread*s:r.reach+r.spread*s;return{x:t.x/n,y:t.y/n,r:t.height*l,amount:Math.max(0,t.glow.x)*r.amount,blob:1,halo:t.halo?{around:"body",amount:r.halo}:void 0}},Ee=new Map,vo=e=>{let t=Ee.get(e);return t||Ee.set(e,t={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),t},yo=(e,t)=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2-t.x.x,y:r.top+r.height/2-t.y.x}},Mo=(e,t)=>{t.by=null,e.held=!1},Dr=(e,t,r)=>{const n=Ee.get(e);if(!n&&e.grow===void 0)return!1;const s=V(e);if(!s)return!1;const l=n??vo(e);l.by&&(e.pull!==!0||!G.on)&&Mo(e,l);let o=1,c=1,u=!1;if(r)l.x.x=l.x.v=l.y.x=l.y.v=l.driftX=l.driftY=0;else if(l.by||l.x.x!==0||l.y.x!==0||l.x.v!==0||l.y.v!==0||l.driftX!==0||l.driftY!==0){const v=Math.max(s.offsetWidth,1),O=Math.max(s.offsetHeight,1),L=Math.max(v,O),U=L<=G.smallUntil;let pe=0,j=0;const R=l.by;if(R){const T=yo(s,l),Te=U?R.nowX-R.x-(T.x-R.cx):R.nowX-E(R.nowX,T.x-v/2,T.x+v/2),st=U?R.nowY-R.y-(T.y-R.cy):R.nowY-E(R.nowY,T.y-O/2,T.y+O/2),Xe=U?G.smallReach+G.smallReachPerPx*L:Math.min(G.reachMax,G.reach+G.reachPerPx*L);pe=ar(Te,Xe,G.resistance),j=ar(st,Xe,G.resistance),t>0&&(l.driftX+=((T.x-R.lastX)/t-l.driftX)*Math.min(1,t*G.driftIn),l.driftY+=((T.y-R.lastY)/t-l.driftY)*Math.min(1,t*G.driftIn)),R.lastX=T.x,R.lastY=T.y}else l.driftX=Math.abs(l.driftX)<1?0:l.driftX*Math.exp(-t*G.driftOut),l.driftY=Math.abs(l.driftY)<1?0:l.driftY*Math.exp(-t*G.driftOut);const W=R?{omega:2*Math.PI/(G.follow+G.followPerPx*R.size),zeta:1}:{omega:2*Math.PI/G.release,zeta:1-G.releaseBounce},z=Ft(l.x,pe,W,t),xe=Ft(l.y,j,W,t),le=U?G.smallStretchMax:G.stretchMax,Be=(T,Te,st)=>Math.min(le,G.stretch*Math.abs(T.x)/Te+G.stretchPerSpeed*Math.abs(T.v)+G.stretchPerDrift*Math.abs(st)),Ke=Be(l.x,v,l.driftX),J=Be(l.y,O,l.driftY);o=(1+Ke)/Math.sqrt(1+J),c=(1+J)/Math.sqrt(1+Ke),u=!!R||z||xe||l.driftX!==0||l.driftY!==0}const b=Math.abs(l.x.x)>.01||Math.abs(l.y.x)>.01,x=`${l.x.x.toFixed(3)}px`,w=`${l.y.x.toFixed(3)}px`,h=b?l.own?`calc(${l.own[0]} + ${x}) calc(${l.own[1]??"0px"} + ${w})`:`${x} ${w}`:"",p=e.grow??1,d=Math.abs(o-1)<1e-4&&Math.abs(c-1)<1e-4,g=d?p===1?"":p.toFixed(4):`${(p*o).toFixed(5)} ${(p*c).toFixed(5)}`;(h!==l.moved||g!==l.scaled)&&(u=!0),h!==l.moved&&(s.style.translate=l.moved=h),g!==l.scaled&&(s.style.scale=l.scaled=g);const M=e.pulled??(e.pulled={x:0,y:0,sx:1,sy:1});return M.x=b?l.x.x:0,M.y=b?l.y.x:0,M.sx=d?1:o,M.sy=d?1:c,u},ka=e=>{const t=C.x-e.screenX,r=C.y-e.screenY,n=Math.hypot(t,r),s=e.cursorLight||e.face?.follow?C.mix:0;return{aim:s>0&&n>.5?Math.round(Math.atan2(r,t)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:s}},Eo=(e,t)=>{const r=$.on&&t.pointerLight!==!1?E(e.glow.x):0;if(r<=0)return null;const n=.2126*t.surface[0]+.7152*t.surface[1]+.0722*t.surface[2],s=e.onBlob&&e.blob?Math.max(e.blob.hx,e.blob.hy):Math.max(t.hx,t.hy),l=E($.size*2*s,$.sizeMin,Math.max($.sizeMin,$.sizeMax));return[e.x,e.y,l,r*E(Ct($.strengthDark,$.strength,ra(.25,.6,n)))]},jt=4,Jt=Array.from({length:jt},(e,t)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(r=>`${r}[${t}]`)),_r=Array.from({length:jt},(e,t)=>`uNearPair[${t}]`),nt=Jt[0].length*4+2,Ca=e=>e.refraction?e.strength*Math.max(0,e.tune?.mirror??1)*E((1-(e.face?.kitLight??e.refraction.frost))/.4):0,Or=e=>{const t=e.reflection?E(e.reflection.height*S.reach,S.reachMin,Math.max(S.reachMin,S.reachMax)):0;return{deep:Math.max(.01,S.depth)*Math.max(1,Math.min(e.hx,e.hy,t||1/0)),reach:Ca(e)>0&&e.reflection?t:0,soft:Math.max(0,S.soft)*t}},To=28,So=new Set,fe=new Map;let Aa=new Set,Zt=!1;const Xr=(e,t)=>{const r=V(e);if(!r||!t||t.width<2||t.height<2)return null;const n=t.scale&&t.scale>0?t.scale:1,s=Math.max(0,Math.min(t.radius,t.hx-.5,t.hy-.5)),l=t.refraction?(t.band??0)*t.unit:0;return{v:e,m:t,host:r,g:n,sx:t.screenX,sy:t.screenY,x:t.screenX+t.bodyX*n,y:t.screenY,hx:Math.max(t.hx,.5*t.unit)*n,hy:Math.max(t.hy,.5*t.unit)*n,r:s*n,fr:Math.min(Math.max(s,l),Math.max(0,Math.min(t.hx,t.hy)-.5))*n,rest:on*t.unit*n,du:t.unit*n}},Ro=e=>e.dialog===void 0?e.dialog=e.host.closest('dialog, [role="dialog"], [role="alertdialog"]'):e.dialog,Fo=e=>Number.parseInt(getComputedStyle(e).zIndex)||0,zr=(e,t,r,n,s)=>{const l=1/e.du,o=t.m,c=o.refraction,u=o.border?Math.max(0,o.borderWidth??1):0,b=o.border??o.color;s.push((t.x-e.sx)*l,(t.y-e.sy)*l,t.hx*l,t.hy*l),s.push(t.r*l,t.fr*l,Math.max(r*l,.001),Math.max(o.bevel,2)*t.du*l),s.push(o.color[0],o.color[1],o.color[2],c?E(c.frost):0),s.push(b[0],b[1],b[2],u>0?E(o.borderAlpha??1):0),s.push((c?.refract??0)*t.du*l,c?1:0,u*t.g*l,ka(o).aim),s.push(o.shadow*o.strength,o.shadowSoftness*t.du*l,o.shadowOffset*t.du*l,t.du*l);const x=Or(o),w=Ca(e.m);s.push(x.deep*t.g*l,x.reach*t.g*l,x.soft*t.g*l,w>0?Ca(o)/w:0);const h=o.glow??wo(t.v);h?s.push((t.sx+h.x*t.g-e.sx)*l,(t.sy+h.y*t.g-e.sy)*l,h.r*t.g*l,Math.max(0,h.amount)):s.push(0,0,1,0);const p=ce.get(t.v),d=p?Eo(p,o):null;d?s.push((t.sx+d[0]*t.g-e.sx)*l,(t.sy+d[1]*t.g-e.sy)*l,d[2]*t.g*l,d[3]):s.push(0,0,1,0);const[g,M]=[Fo(e.host),Fo(t.host)];s.push((g!==M?M>g:e.host.compareDocumentPosition(t.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,n)},Ir=e=>{const t=[],r=new Set;for(const o of K){if(o.button!==!0||!o.visible)continue;r.add(o);let c=e.get(o);c===void 0&&e.set(o,c=o.lens(!1));const u=Xr(o,c);u&&t.push(u)}Aa=r;const n=new Set,s=new Set,l=new Set;for(const o of t){const c=[];for(const p of t){if(p===o)continue;const d=tn(Math.min(o.rest,p.rest));if(d<=0)continue;const g=Math.max(Math.abs(p.x-o.x)-o.hx-p.hx,Math.abs(p.y-o.y)-o.hy-p.hy);if(g>=Math.max(d,To)||Ro(o)!==Ro(p)||o.host.contains(p.host)||p.host.contains(o.host))continue;if(g<To){const v=Dt(o.m,!0,!1);So.has(v)||(So.add(v),Xt(v))}const M=d*(1-ra(.5,1,g/d));M>.05&&c.push({b:p,gap:g,k:M,join:(1-ra(d/4,d/2,g))*E(Re.light)})}c.sort((p,d)=>p.gap-d.gap);const u=c.length?q.get(o.v):void 0;u&&(u.need=Dt(o.m,!0,da(o.m,Math.min(window.devicePixelRatio||1,2))>0),!It(u.need)&&ot(u.need)&&a.flush());const b=[],x=[];for(const{b:p,k:d,join:g}of c.slice(0,jt))zr(o,p,d,g,b),x.push(p.host);const w=fe.get(o.v);((w?.length??0)!==b.length||b.some((p,d)=>p!==w[d]))&&n.add(o.v),b.length?(fe.set(o.v,b),l.add(o.v)):fe.delete(o.v);const h=o.v.near??[];(h.length!==x.length||x.some(p=>!h.includes(p)))&&(o.v.near=x.length?x:void 0,s.add(o.v))}for(const o of[...fe.keys()])l.has(o)||(fe.delete(o),n.add(o));return{changed:n,regrouped:s}},Ba={grain:32,most:.85},Hr=(e,t,r,n,s,l)=>{const o=t.refraction;if(!o?.part||l||o.tab||(o.blur??0)>0||(o.radial??0)>0||o.bezel&&o.bezel.depth>0||o.magnify<=-1||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length||e.button===!0&&Re.on&&fe.get(e)?.length)return null;const c=t.unit,u=o.magnify>=0?1:1/(1+o.magnify),b=Math.max(t.hx,c/2)+2,x=Math.max(t.hy,c/2)+2;let w=Math.abs(o.refract)*(1+.35*Math.abs(o.dispersion))*c;const h=Math.log2(Math.max(c*r/2.27,.001));let p=Math.max(o.blurCenter,o.blurEdge)+h;if(t.face){const U=Math.max(0,t.face.frost??0);w=Math.max(w,Math.max(16,Math.min(b,x)/2)+2.5*U),p=Math.max(p,Math.log2(Math.max(U*.8*r,1))-.5,Math.max(h,0)+1.4)}const d=2**(Math.ceil(Math.max(p,0))+2)+4,g=(U,pe,j)=>{const R=Math.max(0,Math.floor(E(U*r,0,j)-d)),W=Math.min(j,Math.ceil(E(pe*r,0,j)+d)),z=Math.min(j,Math.ceil((W-R)/Ba.grain)*Ba.grain);return[Math.max(0,Math.min(R,j-z)),z]},[M,v]=g(t.cx+Math.min(0,u*(t.bodyX-b))-w,t.cx+Math.max(0,u*(t.bodyX+b))+w,n),[O,L]=g(t.cy-u*x-w,t.cy+u*x+w,s);return v*L<Ba.most*n*s?{x:M,y:O,w:v,h:L}:null},Wr=(e,t)=>!e||!!t&&e.x<=t.x&&e.y<=t.y&&e.x+e.w>=t.x+t.w&&e.y+e.h>=t.y+t.h,Et={pad:3,most:.85},Yr=(e,t,r,n,s,l)=>{if(s||l||e.blob||e.droplet&&e.droplet.r>0||e.droplets?.length)return null;const o=e.unit,c=Math.max(e.hx/o,.5),u=Math.max(e.hy/o,.5);let b=c,x=u,w=u;if(e.face){const L=(2.6*e.face.shadow.sigma+e.face.shadow.y+3)/o;b=c+L,x=u+L,w=u+L}if((!e.face||(e.face.share??1)<1)&&e.shadow*e.strength>0){const L=e.shadowSoftness,U=e.shadowOffset;if(!(L>0)||!Number.isFinite(U))return null;b=Math.max(b,c+1.5*L),x=Math.max(x,u+Math.max(0,L-U,1.5*L-1.6*U)),w=Math.max(w,u+Math.max(0,L+U,1.5*L+1.6*U))}const h=o*t,p=(e.cx+e.bodyX)/o,d=e.cy/o,g=Math.max(0,Math.floor((p-b)*h)-Et.pad),M=Math.min(r,Math.ceil((p+b)*h)+Et.pad),v=Math.max(0,Math.floor((d-x)*h)-Et.pad),O=Math.min(n,Math.ceil((d+w)*h)+Et.pad);return M>g&&O>v&&(M-g)*(O-v)<Et.most*r*n?{x:g,y:v,w:M-g,h:O-v}:null},qr=(e,t,r)=>{const n=(s,l,o)=>E(Math.round(s*r),l,l+o);return e.map(s=>{const l=n(s.x,t.x,t.w),o=n(s.y,t.y,t.h);return{x:l,y:o,w:n(s.x+s.w,t.x,t.w)-l,h:n(s.y+s.h,t.y,t.h)-o}}).filter(s=>s.w>0&&s.h>0)},Lo={after:3,most:25e5},$e=new Map,ko=a.createFramebuffer(),Vr=new Set(["uFaceAim","uLightDir","uLightMix","uGlow","uGlowHalo","uGlowBlob","uLight","uAroundBox","uAroundScale","uReach",...Jt.flatMap(e=>e.filter(t=>/Glow|Light/.test(t)))]),$r=new Set([...Jt.flatMap(e=>e.filter(t=>/Look/.test(t)))]),Kr=e=>{if(e.length!==ee.length)return!1;for(let t=0;t<ke.length;t++){const r=t*4;if(!(e[r]===ee[r]&&e[r+1]===ee[r+1]&&e[r+2]===ee[r+2]&&(e[r+3]===ee[r+3]||$r.has(ke[t])))&&!Vr.has(ke[t]))return!1}return!0},Pa=e=>{const t=$e.get(e);t&&(a.bindFramebuffer(a.FRAMEBUFFER,ko),a.framebufferTextureLayer(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,null,0,0),a.bindFramebuffer(a.FRAMEBUFFER,null),a.activeTexture(a.TEXTURE6),a.bindTexture(a.TEXTURE_2D_ARRAY,ia),a.deleteTexture(t.tex),$e.delete(e))},jr=(e,t,r,n,s,l)=>{const o=l>0||!!t.blob||(t.droplet?.r??0)>0||!!t.droplets?.length,c=Math.max(t.hx,t.unit/2),u=Math.max(t.hy,t.unit/2),b=M=>Math.max(0,2*Math.floor(M/2)-2),x=o?0:b((t.cx+t.bodyX-c)*r),w=o?0:b(s-(t.cy+u)*r),h=(o?n:Math.min(n,Math.ceil((t.cx+t.bodyX+c)*r)+2))-x,p=(o?s:Math.min(s,Math.ceil(s-(t.cy-u)*r)+2))-w;if(!(h>0&&p>0))return;let d=$e.get(e);if(d&&(d.w!==h||d.h!==p))Pa(e);else if(d)return d.x=x,d.y=w,d;let g=h*p;for(const M of $e.values())g+=M.w*M.h;if(!(g>Lo.most))return d={tex:a.createTexture(),x,y:w,w:h,h:p,colours:0},a.activeTexture(a.TEXTURE6),a.bindTexture(a.TEXTURE_2D_ARRAY,d.tex),a.texParameteri(a.TEXTURE_2D_ARRAY,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D_ARRAY,a.TEXTURE_MAG_FILTER,a.NEAREST),a.texStorage3D(a.TEXTURE_2D_ARRAY,1,a.RGBA8,h,p,3),$e.set(e,d),d},Na=(e,t,r,n,s=!1,l=!1)=>{if(be)return;e.canvas.settle&&vt();const o=n!==void 0?n:e.lens(t);let c=Ht.get(e);if(c||Ht.set(e,c={sent:[],box:"",still:0}),!o||o.width<2||o.height<2){c.clear||(Ea(e),e.ctx.clearRect(0,0,e.canvas.width,e.canvas.height)),c.clear=!0,c.sent.length=0;return}if(!e.parts&&!gt&&pt())return gt=e.dirty=!0,A();const u=Math.min(window.devicePixelRatio||1,2);if(xt.has(e)&&Tr(e,Dt(o,e.button===!0&&!!fe.get(e)?.length,da(o,u)>0)))return;const b=`${o.left}|${o.top}|${o.width}|${o.height}`;if(b!==c.box){c.box=b;const i=e.canvas.style;i.left=`${o.left}px`,i.top=`${o.top}px`,i.width=`${o.width}px`,i.height=`${o.height}px`}const x=Math.max(2,Math.round(o.width*u)),w=Math.max(2,Math.round(o.height*u));(e.canvas.width!==x||e.canvas.height!==w)&&(Ea(e),e.canvas.width=x,e.canvas.height=w,c.sent.length=0);const h=o.unit,p=o.refraction;let d=!0,g,M,v=!1;const O=!!p&&p.front!==!1&&p.paint.length>1,L=cr(o,u),U=p?.part?Hr(e,o,u,x,w,L):null;if(p){g=tt.get(e),g||tt.set(e,g={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,levels:!1,near:-1/0});const i=performance.now(),_=g.w===x&&g.h===w&&g.skip===L,I=Wr(g.held,U);C.active&&Math.abs(C.x-o.screenX)<=o.width/2+ua.reach&&Math.abs(C.y-o.screenY)<=o.height/2+ua.reach&&(g.near=i);const ae=l&&i-g.near>ua.after;if(d=!r&&_&&I&&(s||ae||i-g.at<xr),!d){const we=L?Math.max(2,Math.ceil(x/2**L)):x,ve=L?Math.max(2,Math.ceil(w/2**L)):w,X=ir(we,ve,O?x:0,O?w:0,`${x}x${w}`);X.back.ctx.setTransform(1,0,0,1,0,0),X.back.ctx.clearRect(0,0,we,ve),L?X.back.ctx.setTransform(we/o.width,0,0,ve/o.height,0,0):X.back.ctx.setTransform(u,0,0,u,0,0),O&&X.front&&(X.front.ctx.setTransform(1,0,0,1,0,0),X.front.ctx.clearRect(0,0,x,w),X.front.ctx.setTransform(u,0,0,u,0,0));const Rt=_&&I&&(!O||!!g.front.tex&&g.front.w===x&&g.front.h===w),Qe=p.paint(X.back.ctx,(X.front??it).ctx,Rt);d=(Qe===!1||Qe==="same")&&_&&I,Qe==="same"&&(g.at=i),d||(M=X,v=O&&!(Rt&&Qe==="back"),g.w=x,g.h=w,g.skip=L,g.at=i)}}ee.length=ke.length=wt.length=0;const pe=p?E((1-(o.face?.kitLight??p.frost))/.4):0,j=o.strength*Math.max(0,o.tune?.mirror??1)*pe,R=!!o.face&&o.face.kitLight===void 0,W=R||j>.001?o.reflection:void 0;if(t&&o.reflection&&!W){const i=ie.get(e);i&&(i.due=!0)}let z,xe=!1,le,Be=-1;if(W){let i=ie.get(e);i||(S.fade>0&&Pt(),ie.set(e,i={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),le=i;const _=i,I=E(W.height*S.reach,R?84:S.reachMin,Math.max(S.reachMin,S.reachMax,R?84:0)),ae=Math.max(2,Math.ceil((o.width+2*I)*me)),we=Math.max(2,Math.ceil((o.height+2*I)*me)),ve=performance.now();if((t||W.live&&r||i.w!==ae||i.h!==we||i.reach!==I)&&(i.due=!0),!(i.due&&i.w&&e.around==="moving"&&!W.live)){if(i.due&&i.w&&ct&&!W.live&&ve-i.at<pr)i.busy=!0;else if(i.due&&i.w&&ve-i.at<la)i.timer||(i.timer=window.setTimeout(()=>{_.timer=0,ie.get(e)===_&&(e.repaint=!0,A())},la-(ve-i.at)));else if(i.due){i.due=!1,(ye.canvas.width!==ae||ye.canvas.height!==we)&&(ye.canvas.width=ae,ye.canvas.height=we);const X=ye.ctx;X.setTransform(1,0,0,1,0,0),X.clearRect(0,0,ae,we),X.setTransform(me,0,0,me,I*me,I*me),W.paint(X,I),z=i,i.since&&ve-i.since>=i.over&&sa(i);const Rt=Math.max(0,W.live?Math.min(S.fade,la):S.fade),Qe=i.pic.tex!==null&&i.w===ae&&i.h===we&&i.reach===I,_a=Rt>0?hr(ye.canvas):null;Qe&&_a&&i.glance&&mr(_a,i.glance)&&Pt()?(xe=!0,i.since=ve,i.over=Rt,i.even=!!W.live,i.dx=(o.left-i.left)*me/ae,i.dy=-(o.top-i.top)*me/we):Qe||(i.since=0),i.glance=_a,i.w=ae,i.h=we,i.at=ve,i.left=o.left,i.top=o.top,i.reach=I,na.push(i),d=!1}}if(i.since){d=!1;const X=(ve-i.since)/i.over;Be=X>=1?1:i.even?X:.5-.5*Math.cos(Math.PI*X),X<1&&Bt.add(e)}f("uAroundBox",(i.left-o.left-i.reach)/h,(i.top-o.top-i.reach)/h,i.w/me/h,i.h/me/h),f("uAroundScale",me*h),f("uReach",I/h)}else f("uAroundBox",0,0,1,1),f("uAroundScale",1),f("uReach",0);f("uTextured",p?1:0),f("uRefract",p?.refract??0),f("uMag",p?.magnify??0),f("uDisp",p?.dispersion??0),f("uBlurCenter",p?.blurCenter??0),f("uBlurEdge",p?.blurEdge??0),f("uBlurShift",Math.log2(Math.max(h*u/2.27,.001))),f("uFrost",p?.frost??0),f("uBackSkip",L),f("uFrostBlur",Math.max(0,p?.blur??0)/h),f("uFrostMix",E(p?.blurMix??1));const Ke=Math.max(0,p?.radial??0);f("uRadial",Ke&&Ke*window.innerWidth/h,Ke&&Ke*window.innerHeight/h);const J=p?.bezel&&p.bezel.depth>0?p.bezel:void 0;f("uBezel",J?J.depth/h:0,J?J.bend/h:0,J?E(J.zoom??1,.25,8):1,J?Math.max(0,J.split??0):0),f("uBezelShine",J?E(J.shine??0):0);const T=o.face;if(T||p?.tab||o.frame){const i=o.frame;f("uFrame",i?.shine??0,i?.sheen??0,i?.hairline??0,i?.hairlineCap??0),f("uFrameOn",E(i?.body??0),i?1:0),f("uTab",p?.tab?.lift??0,p?.tab?.size??0,p?.tab?.zoom??1,p?.tab?.dark?1:0),f("uFace",T?.lift??0,T?.gain??0,T?.curve??0,T?.saturation??0),f("uFaceBend",T?.bezel??0,T?.pull??0,E(T?.dim??0),T?.gamma??1),f("uFaceLight",T?.shine??0,T?.sheen??0,T?.hairline??0,T?.hairlineCap??0),f("uFaceMore",E(T?.share??1),Math.max(0,T?.frost??p?.blur??0)/h,Math.max(1,T?.spread??3)/h);const _=T?.tint;f("uFaceTint",_?.color[0]??0,_?.color[1]??0,_?.color[2]??0,E(_?.alpha??0)),f("uFaceMade",T?.split??0,T?.squircle?1:E(i?.body??0)),f("uFaceAim",T?.kitLight!==void 0?-1:(T?.follow??0)*ka(o).mix),f("uFaceCast",T?.shadow.y??0,T?.shadow.sigma??1,T?.shadow.alpha??0,p?.tab?.px??1)}f("uCssPx",1/h),f("uSize",x,w),f("uRoom",Math.max(0,o.room?.x??0)*u,Math.max(0,o.room?.top??0)*u),f("uUnit",h*u),f("uDevicePx",1/(h*u)),f("uCenter",o.cx/h,o.cy/h),f("uHalf",Math.max(o.hx/h,.5),Math.max(o.hy/h,.5));const Te=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)/h);f("uRadius",Te);const st=p?J?J.depth/h:o.band??0:0;f("uBand",st);const Xe=i=>Math.min(Math.max(i,st),Math.max(0,(Math.min(o.hx,o.hy)-.5)/h));f("uFieldRadius",Xe(Te));const[Io,Ho,Wo,Yo]=o.corners?o.corners.map(i=>Math.max(0,Math.min(i,o.hx-.5,o.hy-.5)/h)):[Te,Te,Te,Te];f("uCorners",Io,Ho,Wo,Yo),f("uFieldCorners",Xe(Io),Xe(Ho),Xe(Wo),Xe(Yo)),f("uBodyX",o.bodyX/h),f("uDrop",(o.droplet?.x??0)/h,(o.droplet?.r??0)/h,(o.droplet?.k??0)/h);const lt=o.droplets,qo=lt?Math.min(or.length,lt.length):0;f("uDropCount",qo);for(let i=0;i<qo;i++)f(or[i],lt[i].x/h,lt[i].y/h,lt[i].r/h,lt[i].k/h);const Y=o.blob;f("uBlob",(Y?.x??0)/h,(Y?.y??0)/h,(Y?.hx??0)/h,(Y?.hy??0)/h),f("uBlobShape",(Y?.r??0)/h,(Y?.k??0)/h),f("uBlobNeck",(Y?.neck?.x??0)/h,(Y?.neck?.w??0)/h),f("uBlobFade",Y?.fade?.amount??0,Y?.fade?.reach??.5);const Se=Y?.material;f("uBlobMat",E(Se?.frost??0),Math.max(0,Se?.blur??0)/h,Math.max(.05,Se?.bendCurve??1.6),.35*Math.max(.05,Se?.bendDepth??1)),f("uBlobLine",Math.max(0,Se?.borderWidth??0)/h,E(Se?.borderAlpha??0),Se?1:0,E(Se?.borderShade??1));const Ua=Se?.color??o.color;f("uBlobLook",Ua[0],Ua[1],Ua[2],Math.max(0,Se?.saturation??o.tune?.saturation??1)),f("uBevel",Math.max(o.bevel,2));const ge=o.tune??{};f("uRim",.55*o.strength*(ge.rim??1)),f("uCaustic",.08*o.strength*(ge.caustic??1)),f("uInner",.1*o.strength*(ge.inner??1)),f("uTopRefl",.3*o.strength*(ge.reflection??1)),f("uTopBase",.02*o.strength*(ge.reflection??1)),f("uRimWidth",Math.max(.05,ge.rimWidth??1)),f("uFresnel",.02*(ge.fresnel??1));const Vo=o.reflection?E(o.reflection.height*S.reach,S.reachMin,Math.max(S.reachMin,S.reachMax)):0,Zr=Math.max(.01,S.depth)*Math.max(1,Math.min(o.hx,o.hy,Vo||1/0))/h;f("uMirror",E(S.line)*j,S.band*j,Zr,E(S.dim)),f("uSoft",Math.max(0,S.soft)*Vo/h);const Ga=Math.max(S.near+S.mid+S.far,.001);f("uSeen",S.near/Ga,S.mid/Ga,S.far/Ga,Math.max(0,S.gain)),f("uBounce",Math.max(0,S.bounce),E(S.tint)*pe),f("uFall",Math.max(.05,S.fall)),f("uUnder",Math.max(0,S.under),Math.max(S.under+.001,S.underFull)),f("uBendCurve",Math.max(.05,ge.bendCurve??1.6)),f("uEdgeBand",.35*Math.max(.05,ge.bendDepth??1)),f("uSaturation",Math.max(0,ge.saturation??1)),f("uFrostEdge",Math.max(.05,ge.frostEdge??1)),f("uShadow",o.shadow*o.strength),f("uShadowSoft",o.shadowSoftness),f("uShadowOffset",o.shadowOffset),f("uShadowFlush",o.shadowFlush?1:0),f("uSurface",...o.surface),f("uColor",...o.color),f("uEdgeClear",o.edgeClear),f("uBorder",...o.border??o.color);const Da=o.outline&&o.outline.alpha>0?Math.max(0,o.outline.width):0;f("uBorderWidth",o.border?(Math.max(0,o.borderWidth??1)+Da)/h:0),f("uOutline",...o.outline?.color??o.color,Da?E(o.outline.alpha):0),f("uOutlineWidth",Da/h),f("uBorderAlpha",E(o.borderAlpha??1));const{aim:$o,mix:Qr}=ka(o);f("uLightDir",Math.cos($o),Math.sin($o)),f("uLightMix",Qr);const Pe=o.glow??wo(e);f("uGlow",(Pe?.x??0)/h,(Pe?.y??0)/h,(Pe?.r??0)/h,Math.max(0,Pe?.amount??0)),f("uGlowHalo",Pe?.halo?Pe.halo.around==="blob"&&Y?2:1:0,E(Pe?.halo?.amount??0)),f("uGlowBlob",E(Pe?.blob??1));let B=ce.get(e);const ze=o.lightOf&&o.lightOf!==e?ce.get(o.lightOf):void 0;if(B&&(B.lent=!!ze),ze)B={...ze,x:ze.x+ze.sx-ze.bodyX-o.screenX,y:ze.y+ze.sy-o.screenY};else if($.on&&o.pointerLight!==!1){if(!B){const _=V(e);B={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!_&&getComputedStyle(_).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1,lent:!1},ce.set(e,B)}B.sx=o.screenX+o.bodyX,B.sy=o.screenY,B.hx=o.hx,B.hy=o.hy,B.bodyX=o.bodyX,B.blob=Y?{x:Y.x,y:Y.y,hx:Y.hx,hy:Y.hy}:null;const i=B.press||N.id!==-1&&xo(e,B)&&Pr(e);i!==B.press&&(La=!0,i&&(B.x=N.x-o.screenX,B.y=N.y-o.screenY,B.onBlob=po(B)&&(Math.abs(N.x-B.sx)>B.hx||Math.abs(N.y-B.sy)>B.hy))),B.press=i}const St=B?Eo(B,o):null;St?f("uLight",St[0]/h,St[1]/h,St[2]/h,St[3]):f("uLight",0,0,1,0);const Ie=e.button===!0&&Re.on?fe.get(e):void 0,je=Ie?Math.min(jt,Ie.length/nt):0;f("uNearCount",je),je&&f("uNearFade",Math.max(.01,Re.lightFade));for(let i=0;i<je;i++){const _=Jt[i];for(let I=0;I<_.length;I++){const ae=i*nt+I*4;f(_[I],Ie[ae],Ie[ae+1],Ie[ae+2],Ie[ae+3])}f(_r[i],Ie[i*nt+nt-2],Ie[i*nt+nt-1])}for(const i of o.shows??[])f("uShows",i.x,i.y,i.w,i.h);if(d&&c.sent.length===ee.length&&ee.every((i,_)=>i===c.sent[_]))return;c.still=!M&&o.face&&o.face.bezel>0&&(o.face.share??1)>=1&&!((p?.tab?.lift??0)>0)&&Kr(c.sent)?c.still+1:0,c.sent=ee.slice(),c.clear=!1;const Je=Lr(x,w);a.activeTexture(a.TEXTURE0);const oa=!!p&&!fr(o,u,je);g&&M?g.held=He(g.back,M.back.canvas,!0,U,oa,o.face?ne.face:ne.clear):a.bindTexture(a.TEXTURE_2D,g?.back.tex??Ge.back),g?.back.tex&&(oa&&!M&&!g.levels&&(a.generateMipmap(a.TEXTURE_2D),c.still=0),(oa||M)&&(g.levels=oa)),a.activeTexture(a.TEXTURE1),g&&M?.front&&v?He(g.front,M.front.canvas,!1):a.bindTexture(a.TEXTURE_2D,O&&g?.front.tex||Ge.front),z&&xe?([z.pic,z.was]=[z.was,z.pic],a.activeTexture(a.TEXTURE5),He(z.next,ye.canvas,!0)):z&&(a.activeTexture(z.since?a.TEXTURE5:a.TEXTURE2),He(z.since?z.next:z.pic,ye.canvas,!0)),le?.since&&(Be>=1?sa(le):br(le,Be)),a.activeTexture(a.TEXTURE2),a.bindTexture(a.TEXTURE_2D,le?.pic.tex||Ge.back);const Ne=da(o,u),Ko=Ne?Math.ceil(x/Ne)+1:0,jo=Ne?Math.ceil(w/Ne)+1:0,Jo=Ne>0&&gr(Ko,jo),D=ja(Dt(o,je>0,Jo));if(!D)return zo(a.isContextLost()?void 0:null);Ja(D),Rr(D);const Zo=$e.get(e);Zo&&!c.still&&(Zo.colours=0);const te=c.still>=Lo.after&&D.keptAt?jr(e,o,u,x,w,je):void 0,Ze=te?.colours===3;if(D.reads&&!Ze&&(a.uniform3f(D.keptAt,0,0,0),D.reads=!1),Jo&&!Ze){const i=1/(Ne*k.w),_=1/(Ne*k.h);a.activeTexture(a.TEXTURE3),a.bindTexture(a.TEXTURE_2D,Ge.front),a.bindFramebuffer(a.FRAMEBUFFER,k.fbo),a.invalidateFramebuffer(a.FRAMEBUFFER,[a.COLOR_ATTACHMENT0]),a.viewport(0,0,Ko,jo),a.uniform4f(D.frostPassAt,1,Ne,i,_),a.uniform2f(D.origin,0,0),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),a.bindTexture(a.TEXTURE_2D,k.tex),a.uniform4f(D.frostPassAt,2,Ne,i,_),D.frostPassHeld=2}else D.frostPassHeld&&(a.uniform4f(D.frostPassAt,0,1,0,0),D.frostPassHeld=0);te&&!Ze&&(a.activeTexture(a.TEXTURE6),a.bindTexture(a.TEXTURE_2D_ARRAY,ia),a.bindFramebuffer(a.FRAMEBUFFER,ko),a.framebufferTextureLayer(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,te.tex,0,te.colours++),a.viewport(-te.x,-te.y,x,w),a.uniform3f(D.keptAt,te.colours,te.x,te.y),a.uniform2f(D.origin,-te.x,-te.y),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),D.reads=!0),(Ze||D.reads)&&(Ze&&(a.activeTexture(a.TEXTURE6),a.bindTexture(a.TEXTURE_2D_ARRAY,te.tex)),a.uniform3f(D.keptAt,Ze?4:0,te?.x??0,te?.y??0),D.reads=Ze);const Qo=Yr(o,u,x,w,je,!!Pe?.halo)??{x:0,y:0,w:x,h:w},er=o.shows?qr(o.shows,Qo,u):[Qo];a.uniform2f(D.origin,Je.x,Je.y),a.viewport(Je.x,Je.y,x,w),a.enable(a.SCISSOR_TEST);for(const i of er)a.scissor(Je.x+i.x,Je.y+w-i.y-i.h,i.w,i.h),a.drawArrays(a.TRIANGLES,0,3);a.disable(a.SCISSOR_TEST),D.warm=!0,Ve.push({v:e,...Je,w:x,h:w,only:er}),e.canvas.settle=vt,e.drawn?.()},Tt=new Set,Co=e=>{let t=!1;for(const r of[...Tt])r(e)?t=!0:Tt.delete(r);return t};let Qt=!1,ea=0;const Ao=e=>{const t=ea?Math.min((e-ea)/1e3,.03333333333333333):.016666666666666666;ea=e,Qt=Co(t),Qt?requestAnimationFrame(Ao):ea=0},Bo=()=>{Qt||!Tt.size||(Qt=!0,requestAnimationFrame(Ao))};let Oe=0,ta=0;const Jr=e=>{if(Oe=0,be)return;for(const d of q.keys()){const g=d.visible?It(wa(d)):void 0;g?.ready===void 0&&g&&ht(g)&&ba(g)}xt.clear();const t=ta?Math.min((e-ta)/1e3,1/30):1/60;ta=e;const r=bo.matches,n=C.active&&!r?1:0,s=C.mix;C.mix+=(n-C.mix)*Math.min(1,t*6),Math.abs(C.mix-n)<.002&&(C.mix=n);const l=C.moved||C.mix!==s,o=C.slid;C.moved=C.slid=!1;let c=C.mix!==n;ct=qa||c,Co(t)&&(c=ct=!0);const u=Re.on;if(!u&&fe.size){for(const d of fe.keys())d.near=void 0,d.dirty=!0;fe.clear()}const b=[];let x=!1,w=!1,h=Zt;Zt=!1;for(const d of K){if(q.size&&Er(d,e)){d.visible&&(w=!0);continue}const g=d.step(t,r),M=Dr(d,t,r),v=g||M,O=Ur(d,t,r),L=Gr(d,t,r),U=O||L;(v||U)&&(c=ct=!0);const pe=u&&d.button===!0;pe&&d.visible!==Aa.has(d)&&(h=!0);let j=Bt.delete(d);if(!d.visible)continue;const R=d.repaint===!0;if(d.around==="changed"){const xe=ie.get(d);xe&&x?w=!0:(d.around=void 0,xe&&(x=j=xe.due=!0))}const W=o&&!l&&Nr(d),z=l||o&&!W;if(W&&pe&&(h=!0),v||U||d.dirty||R||z||j){const xe=!(v||U||d.dirty||R||z),le=d.dirty;d.dirty=!1,d.repaint=!1;const Be=!(v||U||le||R);if(pe?b.push({v:d,refresh:le,repaint:v||le||R,kept:xe,lightOnly:Be}):Na(d,le,v||le||R,void 0,xe,Be),be)return}}if(u&&(b.length||h)){const d=new Map;for(const v of b)d.set(v.v,v.v.lens(v.refresh));const{changed:g,regrouped:M}=Ir(d);for(const v of b)Na(v.v,v.refresh,v.repaint||M.has(v.v),d.get(v.v),v.kept,v.lightOnly&&!g.has(v.v)&&!M.has(v.v));for(const v of g)v.visible&&!q.has(v)&&!b.some(O=>O.v===v)&&Na(v,!1,M.has(v),d.get(v))}if(kr(c),La&&(c=!0),La=!1,c)for(const d of na)d.busy=!0;if(na.length=0,qa=c,c)A();else{Oe||(ta=0);let d=!1;for(const[g,M]of ie)M.busy&&(M.busy=!1,M.due=!0,M.at=0,g.repaint=!0,d=!0);d&&A()}(Bt.size||w)&&A(),Oe||mo();const p=q.size>0&&pt();no&&!p&&qe(),no=p},A=()=>{!Oe&&!be&&(Oe=requestAnimationFrame(Jr))},aa=()=>{for(const e of K)e.dirty=!0;A()},Po=120,se={at:0,timer:0,boxes:new Set,beside:new Set},No=()=>{const e=Po-(performance.now()-se.at);if(e>1){se.timer=window.setTimeout(No,e);return}se.timer=0,se.boxes.clear();let t=!1;for(const r of se.beside)K.has(r)&&(r.around="changed",t=!0);se.beside.clear(),t&&A()};window.addEventListener("scroll",e=>{const t=e.target instanceof Element?e.target:null;if(!(!t||!ie.size)){if(!se.boxes.has(t)){se.boxes.add(t);let r;for(const[n,s]of ie){if(!n.visible||!s.w||se.beside.has(n)||t.contains(n.canvas))continue;r??=t.getBoundingClientRect();const l=n.canvas.getBoundingClientRect();r.right>l.left-s.reach&&r.left<l.right+s.reach&&r.bottom>l.top-s.reach&&r.top<l.bottom+s.reach&&(se.beside.add(n),n.around="moving")}}se.at=e.timeStamp,se.timer||(se.timer=window.setTimeout(No,Po))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{e.pointerType==="mouse"&&(C.x=e.clientX,C.y=e.clientY,C.active=!0,C.moved=!0,A())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{C.active=!1,C.moved=!0,A()}),window.addEventListener("pointerdown",e=>{if(!G.on||e.button!==0||bo.matches||!(e.target instanceof Node)||Oa.has(e))return;let t=null,r=null;for(const l of K){const o=V(l);if(!(l.pull!==!0||!o||!o.contains(e.target)||o.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(Ee.get(l)?.by)return;(!r||r.contains(o))&&(t=l,r=o)}}if(!t||!r)return;const n=vo(t);if(!n.moved){const l=getComputedStyle(r).translate;n.own=!l||l==="none"?null:l.split(" ")}const s=yo(r,n);n.by={id:e.pointerId,x:e.clientX,y:e.clientY,nowX:e.clientX,nowY:e.clientY,cx:s.x,cy:s.y,lastX:s.x,lastY:s.y,size:Math.max(r.offsetWidth,r.offsetHeight)},n.driftX=n.driftY=0,t.held=!0,A()},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{for(const t of Ee.values())t.by?.id===e.pointerId&&(t.by.nowX=e.clientX,t.by.nowY=e.clientY,A())},{passive:!0,capture:!0});const Uo=e=>{for(const[t,r]of Ee)r.by?.id===e.pointerId&&(Mo(t,r),A())};window.addEventListener("pointerup",Uo,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Uo,{passive:!0,capture:!0});const Go=()=>{C.moved=!0,A()};window.addEventListener("pointermove",e=>{!$.on||e.pointerId!==N.id||(N.x=e.clientX,N.y=e.clientY,N.over=e.target,C.slid=!0,A())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{!$.on||e.button!==0||Oa.has(e)||(N.x=e.clientX,N.y=e.clientY,N.over=e.target,N.id=e.pointerId,Go())},{passive:!0,capture:!0});const Do=e=>{if(e.pointerId===N.id){N.id=-1,N.over=null;for(const t of ce.values())t.press=!1;Go()}};window.addEventListener("pointerup",Do,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Do,{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{if(e.button!==0||Oa.has(e)||!(e.target instanceof Node))return;const t=e.target instanceof Element?e.target.closest(go):null,r=t&&!t.matches('[data-disabled], [aria-disabled="true"]')?t:null;let n=null,s=null;for(const o of K){const c=V(o);!c||c.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(o.button===!0||!!o.flash?!(o.pressArea??c).contains(e.target):!r||o.choices===!1||!o.visible||!c.contains(r))||(!s||s.contains(c))&&(n=o,s=c)}const l=n&&Mt(n,e.clientX,e.clientY,n.button===!0||n.flash?void 0:r??void 0);l&&(l.by=e.pointerId)},{passive:!0,capture:!0});const _o=e=>{for(const t of Ae.values())t.by===e.pointerId&&(t.by=-1,A())};window.addEventListener("pointerup",_o,{passive:!0,capture:!0}),window.addEventListener("pointercancel",_o,{passive:!0,capture:!0});const Oo=e=>{if(e.key!==" "&&e.key!=="Enter")return;const t=e.type==="keydown";if(t&&e.repeat)return;if(!t){for(const c of Ae.values())c.key=!1;return A()}const r=document.activeElement;if(!r)return;const n=r.closest(go),s=n&&!n.matches('[data-disabled], [aria-disabled="true"]')?n:null;let l=null,o=null;for(const c of K){const u=V(c);if(!(!u||u.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(c.button===!0){if(!r.contains(c.canvas))continue;const b=Mt(c);b&&(b.key=!0)}else s&&c.choices!==!1&&c.visible&&u.contains(s)&&(!o||o.contains(u))&&(l=c,o=u)}if(l&&s){const c=s.getBoundingClientRect(),u=Mt(l,c.left+c.width/2,c.top+c.height/2,s);u&&(u.key=!0)}A()};window.addEventListener("keydown",Oo,!0),window.addEventListener("keyup",Oo,!0),window.addEventListener("focusout",()=>{for(const e of Ae.values())e.key=!1;A()},!0);const Xo=e=>{if(e.key!==" "&&e.key!=="Enter")return;const t=e.type==="keydown";if(t&&(!$.on||e.repeat))return;const r=document.activeElement;for(const[n,s]of ce){const l=t&&!s.free&&!!r&&r.contains(n.canvas);l&&!s.key&&!s.press&&(s.x=s.bodyX,s.y=0),s.key=l}A()};window.addEventListener("keydown",Xo,!0),window.addEventListener("keyup",Xo,!0),window.addEventListener("focusout",()=>{for(const e of ce.values())e.key=!1;A()},!0),new MutationObserver(aa).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(aa).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",aa),window.addEventListener("resize",aa,{passive:!0});const zo=e=>{if(!be){be=!0;for(const{v:t}of Ve)delete t.canvas.settle;Ve.length=0;for(const t of K)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(const[t,r]of Ee){const n=V(t);t.held=!1,n&&r.moved&&(n.style.translate=""),n&&r.scaled&&(n.style.scale="")}Ee.clear(),Bo(),et=e}};m.addEventListener("webglcontextlost",()=>zo(void 0));for(const e of Lt.splice(0))zt(e,!0);return y||zt([]),{prepare:zt,add:e=>{K.add(e),Zt=!0,e.parts&&(zt(e.parts),Mr(e)&&q.set(e,{since:0})),A()},remove:e=>{e.canvas.settle&&vt(),delete e.canvas.shows,K.delete(e),mo(),q.delete(e)&&qe(),ce.delete(e),Ae.delete(e),e.button===!0&&(Zt=!0,A()),fe.delete(e),Aa.delete(e),e.near=void 0;const t=Ee.get(e);if(t){Ee.delete(e),e.held=!1;const s=V(e);s&&t.moved&&(s.style.translate=""),s&&t.scaled&&(s.style.scale="")}const r=ie.get(e);r&&(ie.delete(e),Bt.delete(e),clearTimeout(r.timer),a.deleteTexture(r.pic.tex),a.deleteTexture(r.was.tex),a.deleteTexture(r.next.tex)),Pa(e);const n=tt.get(e);n&&(tt.delete(e),a.deleteTexture(n.back.tex),a.deleteTexture(n.front.tex))},wake:A,light:(e,t)=>{e.button===!0||t?.press?Mt(e,void 0,void 0,void 0,t?.on,t?.press===!0&&e.button!==!0,t?.brief):Mt(e,void 0,void 0,t?.on??V(e)??void 0,void 0,!1,t?.brief)},lit:e=>(Ae.get(e)?.glow.x??0)>.004||(ce.get(e)?.glow.x??0)>.004,drive:e=>(Tt.add(e),be?Bo():A(),()=>{Tt.delete(e)}),awaits:e=>[...q.keys()].some(t=>t.visible&&V(t)===e),resolveColor:Br}}let et;const Lt=[];function Tn(...m){if(et)return et.prepare(m,!0);if(et===null||Lt.some(y=>y.join()===m.join())||(Lt.push(m),Lt.length>1))return;const a=()=>{Lt.length&&sn()},F=()=>window.setTimeout(()=>typeof requestIdleCallback=="function"?requestIdleCallback(a,{timeout:4e3}):a(),1e3);document.readyState==="complete"?F():window.addEventListener("load",F,{once:!0})}const Sn=m=>(m.settle?.(),m);function sn(){return typeof window>"u"?null:(et===void 0&&(et=nn()),et)}async function ln(){const m=async a=>{const y=new OffscreenCanvas(1,1).getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!y)return!1;const Z=y.getExtension("KHR_parallel_shader_compile");if(!Z)return!1;const oe=performance.now();try{for(const de of[`#define FACE
#define LIT
`,`#define FACE
`,`#define LIT
`]){const re=y.createProgram();for(const[Q,ne]of[[y.VERTEX_SHADER,rr],[y.FRAGMENT_SHADER,nr.replace(`
`,`
`+de)]]){const he=y.createShader(Q);y.shaderSource(he,ne),y.compileShader(he),y.attachShader(re,he),y.deleteShader(he)}for(y.bindAttribLocation(re,0,"a"),y.linkProgram(re),y.flush();!y.getProgramParameter(re,Z.COMPLETION_STATUS_KHR);){if(y.isContextLost()||performance.now()-oe>(a?640:11e3))return!1;await new Promise(Q=>setTimeout(Q,32))}if(!y.getProgramParameter(re,y.LINK_STATUS))return!1;y.deleteProgram(re)}return!a||performance.now()-oe<660}finally{y.getExtension("WEBGL_lose_context")?.loseContext()}};return await m(!1)&&await m(!0)}ln().then(m=>postMessage(m),()=>postMessage(!1));})();
}else{/*!
Liquid Glass UI · https://github.com/bilalgursen/liquid-glass @ 2107a389cc0afecacc98e94c3ebb935123eea4d9
MIT License

Copyright (c) 2026 Bilal Abdullah Gürşen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Copyright (c) 2026 Glass HQ
  Copyright (c) 2026 unzoid
  Copyright (c) 2026 ktiays (UiUi)
  Copyright (c) 2025-2026 ktiays (IPR)
  Copyright (c) 2024-Present ktiays (Respring)

  Permission is hereby granted, free of charge, to any person obtaining a copy of this software
  and associated documentation files (the "Software"), to deal in the Software without
  restriction, including without limitation the rights to use, copy, modify, merge, publish,
  distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
  Software is furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all copies or
  substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
  BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
  NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
  DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
(()=>{var qx=Object.create;var Vg=Object.defineProperty;var Yx=Object.getOwnPropertyDescriptor;var Vx=Object.getOwnPropertyNames;var jx=Object.getPrototypeOf,Qx=Object.prototype.hasOwnProperty;var Fl=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(n){throw t=0,n}};var Zx=(e,t,n,a)=>{if(t&&typeof t=="object"||typeof t=="function")for(let l of Vx(t))!Qx.call(e,l)&&l!==n&&Vg(e,l,{get:()=>t[l],enumerable:!(a=Yx(t,l))||a.enumerable});return e};var kl=(e,t,n)=>(n=e!=null?qx(jx(e)):{},Zx(t||!e||!e.__esModule?Vg(n,"default",{value:e,enumerable:!0}):n,e));var ep=Fl(Mt=>{"use strict";/**
 * @license React
 * scheduler.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */function I0(e,t){var n=e.length;e.push(t);e:for(;0<n;){var a=n-1>>>1,l=e[a];if(0<Bc(l,t))e[a]=t,e[n]=l,n=a;else break e}}function Xl(e){return e.length===0?null:e[0]}function Gc(e){if(e.length===0)return null;var t=e[0],n=e.pop();if(n!==t){e[0]=n;e:for(var a=0,l=e.length,i=l>>>1;a<i;){var u=2*(a+1)-1,s=e[u],r=u+1,c=e[r];if(0>Bc(s,n))r<l&&0>Bc(c,s)?(e[a]=c,e[r]=n,a=r):(e[a]=s,e[u]=n,a=u);else if(r<l&&0>Bc(c,n))e[a]=c,e[r]=n,a=r;else break e}}return t}function Bc(e,t){var n=e.sortIndex-t.sortIndex;return n!==0?n:e.id-t.id}Mt.unstable_now=void 0;typeof performance=="object"&&typeof performance.now=="function"?(jg=performance,Mt.unstable_now=function(){return jg.now()}):(P0=Date,Qg=P0.now(),Mt.unstable_now=function(){return P0.now()-Qg});var jg,P0,Qg,gi=[],Pi=[],Kx=1,al=null,Qn=3,$0=!1,hs=!1,ms=!1,ed=!1,Pg=typeof setTimeout=="function"?setTimeout:null,Wg=typeof clearTimeout=="function"?clearTimeout:null,Zg=typeof setImmediate<"u"?setImmediate:null;function Uc(e){for(var t=Xl(Pi);t!==null;){if(t.callback===null)Gc(Pi);else if(t.startTime<=e)Gc(Pi),t.sortIndex=t.expirationTime,I0(gi,t);else break;t=Xl(Pi)}}function td(e){if(ms=!1,Uc(e),!hs)if(Xl(gi)!==null)hs=!0,Xo||(Xo=!0,ko());else{var t=Xl(Pi);t!==null&&nd(td,t.startTime-e)}}var Xo=!1,gs=-1,Jg=5,Ig=-1;function $g(){return ed?!0:!(Mt.unstable_now()-Ig<Jg)}function W0(){if(ed=!1,Xo){var e=Mt.unstable_now();Ig=e;var t=!0;try{e:{hs=!1,ms&&(ms=!1,Wg(gs),gs=-1),$0=!0;var n=Qn;try{t:{for(Uc(e),al=Xl(gi);al!==null&&!(al.expirationTime>e&&$g());){var a=al.callback;if(typeof a=="function"){al.callback=null,Qn=al.priorityLevel;var l=a(al.expirationTime<=e);if(e=Mt.unstable_now(),typeof l=="function"){al.callback=l,Uc(e),t=!0;break t}al===Xl(gi)&&Gc(gi),Uc(e)}else Gc(gi);al=Xl(gi)}if(al!==null)t=!0;else{var i=Xl(Pi);i!==null&&nd(td,i.startTime-e),t=!1}}break e}finally{al=null,Qn=n,$0=!1}t=void 0}}finally{t?ko():Xo=!1}}}var ko;typeof Zg=="function"?ko=function(){Zg(W0)}:typeof MessageChannel<"u"?(J0=new MessageChannel,Kg=J0.port2,J0.port1.onmessage=W0,ko=function(){Kg.postMessage(null)}):ko=function(){Pg(W0,0)};var J0,Kg;function nd(e,t){gs=Pg(function(){e(Mt.unstable_now())},t)}Mt.unstable_IdlePriority=5;Mt.unstable_ImmediatePriority=1;Mt.unstable_LowPriority=4;Mt.unstable_NormalPriority=3;Mt.unstable_Profiling=null;Mt.unstable_UserBlockingPriority=2;Mt.unstable_cancelCallback=function(e){e.callback=null};Mt.unstable_forceFrameRate=function(e){0>e||125<e?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):Jg=0<e?Math.floor(1e3/e):5};Mt.unstable_getCurrentPriorityLevel=function(){return Qn};Mt.unstable_next=function(e){switch(Qn){case 1:case 2:case 3:var t=3;break;default:t=Qn}var n=Qn;Qn=t;try{return e()}finally{Qn=n}};Mt.unstable_requestPaint=function(){ed=!0};Mt.unstable_runWithPriority=function(e,t){switch(e){case 1:case 2:case 3:case 4:case 5:break;default:e=3}var n=Qn;Qn=e;try{return t()}finally{Qn=n}};Mt.unstable_scheduleCallback=function(e,t,n){var a=Mt.unstable_now();switch(typeof n=="object"&&n!==null?(n=n.delay,n=typeof n=="number"&&0<n?a+n:a):n=a,e){case 1:var l=-1;break;case 2:l=250;break;case 5:l=1073741823;break;case 4:l=1e4;break;default:l=5e3}return l=n+l,e={id:Kx++,callback:t,priorityLevel:e,startTime:n,expirationTime:l,sortIndex:-1},n>a?(e.sortIndex=n,I0(Pi,e),Xl(gi)===null&&e===Xl(Pi)&&(ms?(Wg(gs),gs=-1):ms=!0,nd(td,n-a))):(e.sortIndex=l,I0(gi,e),hs||$0||(hs=!0,Xo||(Xo=!0,ko()))),e};Mt.unstable_shouldYield=$g;Mt.unstable_wrapCallback=function(e){var t=Qn;return function(){var n=Qn;Qn=t;try{return e.apply(this,arguments)}finally{Qn=n}}}});var np=Fl((iM,tp)=>{"use strict";tp.exports=ep()});var gp=Fl(ye=>{"use strict";/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var id=Symbol.for("react.transitional.element"),Px=Symbol.for("react.portal"),Wx=Symbol.for("react.fragment"),Jx=Symbol.for("react.strict_mode"),Ix=Symbol.for("react.profiler"),$x=Symbol.for("react.consumer"),ew=Symbol.for("react.context"),tw=Symbol.for("react.forward_ref"),nw=Symbol.for("react.suspense"),aw=Symbol.for("react.memo"),op=Symbol.for("react.lazy"),lw=Symbol.for("react.activity"),iw=Symbol.for("react.view_transition"),ap=Symbol.iterator;function uw(e){return e===null||typeof e!="object"?null:(e=ap&&e[ap]||e["@@iterator"],typeof e=="function"?e:null)}var rp={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},sp=Object.assign,cp={};function Yo(e,t,n){this.props=e,this.context=t,this.refs=cp,this.updater=n||rp}Yo.prototype.isReactComponent={};Yo.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};Yo.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function fp(){}fp.prototype=Yo.prototype;function ud(e,t,n){this.props=e,this.context=t,this.refs=cp,this.updater=n||rp}var od=ud.prototype=new fp;od.constructor=ud;sp(od,Yo.prototype);od.isPureReactComponent=!0;var lp=Array.isArray;function ld(){}var yt={H:null,A:null,T:null,S:null},dp=Object.prototype.hasOwnProperty;function rd(e,t,n){var a=n.ref;return{$$typeof:id,type:e,key:t,ref:a!==void 0?a:null,props:n}}function ow(e,t){return rd(e.type,t,e.props)}function sd(e){return typeof e=="object"&&e!==null&&e.$$typeof===id}function rw(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(n){return t[n]})}var ip=/\/+/g;function ad(e,t){return typeof e=="object"&&e!==null&&e.key!=null?rw(""+e.key):t.toString(36)}function sw(e){switch(e.status){case"fulfilled":return e.value;case"rejected":throw e.reason;default:switch(typeof e.status=="string"?e.then(ld,ld):(e.status="pending",e.then(function(t){e.status==="pending"&&(e.status="fulfilled",e.value=t)},function(t){e.status==="pending"&&(e.status="rejected",e.reason=t)})),e.status){case"fulfilled":return e.value;case"rejected":throw e.reason}}throw e}function qo(e,t,n,a,l){var i=typeof e;(i==="undefined"||i==="boolean")&&(e=null);var u=!1;if(e===null)u=!0;else switch(i){case"bigint":case"string":case"number":u=!0;break;case"object":switch(e.$$typeof){case id:case Px:u=!0;break;case op:return u=e._init,qo(u(e._payload),t,n,a,l)}}if(u)return l=l(e),u=a===""?"."+ad(e,0):a,lp(l)?(n="",u!=null&&(n=u.replace(ip,"$&/")+"/"),qo(l,t,n,"",function(c){return c})):l!=null&&(sd(l)&&(l=ow(l,n+(l.key==null||e&&e.key===l.key?"":(""+l.key).replace(ip,"$&/")+"/")+u)),t.push(l)),1;u=0;var s=a===""?".":a+":";if(lp(e))for(var r=0;r<e.length;r++)a=e[r],i=s+ad(a,r),u+=qo(a,t,n,i,l);else if(r=uw(e),typeof r=="function")for(e=r.call(e),r=0;!(a=e.next()).done;)a=a.value,i=s+ad(a,r++),u+=qo(a,t,n,i,l);else if(i==="object"){if(typeof e.then=="function")return qo(sw(e),t,n,a,l);throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.")}return u}function Hc(e,t,n){if(e==null)return e;var a=[],l=0;return qo(e,a,"","",function(i){return t.call(n,i,l++)}),a}function cw(e){if(e._status===-1){var t=e._result,n=t();n.then(function(a){(e._status===0||e._status===-1)&&(e._status=1,e._result=a,n.status===void 0&&(n.status="fulfilled",n.value=a))},function(a){(e._status===0||e._status===-1)&&(e._status=2,e._result=a,n.status===void 0&&(n.status="rejected",n.reason=a))}),e._status===-1&&(e._status=0,e._result=n)}if(e._status===1)return e._result.default;throw e._result}var up=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var t=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)};function hp(e){var t=yt.T,n={};n.types=t!==null?t.types:null,yt.T=n;try{var a=e(),l=yt.S;l!==null&&l(n,a),typeof a=="object"&&a!==null&&typeof a.then=="function"&&a.then(ld,up)}catch(i){up(i)}finally{t!==null&&n.types!==null&&(t.types=n.types),yt.T=t}}function mp(e){var t=yt.T;if(t!==null){var n=t.types;n===null?t.types=[e]:n.indexOf(e)===-1&&n.push(e)}else hp(mp.bind(null,e))}var fw={map:Hc,forEach:function(e,t,n){Hc(e,function(){t.apply(this,arguments)},n)},count:function(e){var t=0;return Hc(e,function(){t++}),t},toArray:function(e){return Hc(e,function(t){return t})||[]},only:function(e){if(!sd(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};ye.Activity=lw;ye.Children=fw;ye.Component=Yo;ye.Fragment=Wx;ye.Profiler=Ix;ye.PureComponent=ud;ye.StrictMode=Jx;ye.Suspense=nw;ye.ViewTransition=iw;ye.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=yt;ye.__COMPILER_RUNTIME={__proto__:null,c:function(e){return yt.H.useMemoCache(e)}};ye.addTransitionType=mp;ye.cache=function(e){return function(){return e.apply(null,arguments)}};ye.cacheSignal=function(){return null};ye.cloneElement=function(e,t,n){if(e==null)throw Error("The argument must be a React element, but you passed "+e+".");var a=sp({},e.props),l=e.key;if(t!=null)for(i in t.key!==void 0&&(l=""+t.key),t)!dp.call(t,i)||i==="key"||i==="__self"||i==="__source"||i==="ref"&&t.ref===void 0||(a[i]=t[i]);var i=arguments.length-2;if(i===1)a.children=n;else if(1<i){for(var u=Array(i),s=0;s<i;s++)u[s]=arguments[s+2];a.children=u}return rd(e.type,l,a)};ye.createContext=function(e){return e={$$typeof:ew,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null},e.Provider=e,e.Consumer={$$typeof:$x,_context:e},e};ye.createElement=function(e,t,n){var a,l={},i=null;if(t!=null)for(a in t.key!==void 0&&(i=""+t.key),t)dp.call(t,a)&&a!=="key"&&a!=="__self"&&a!=="__source"&&(l[a]=t[a]);var u=arguments.length-2;if(u===1)l.children=n;else if(1<u){for(var s=Array(u),r=0;r<u;r++)s[r]=arguments[r+2];l.children=s}if(e&&e.defaultProps)for(a in u=e.defaultProps,u)l[a]===void 0&&(l[a]=u[a]);return rd(e,i,l)};ye.createRef=function(){return{current:null}};ye.forwardRef=function(e){return{$$typeof:tw,render:e}};ye.isValidElement=sd;ye.lazy=function(e){return{$$typeof:op,_payload:{_status:-1,_result:e},_init:cw}};ye.memo=function(e,t){return{$$typeof:aw,type:e,compare:t===void 0?null:t}};ye.startTransition=hp;ye.unstable_useCacheRefresh=function(){return yt.H.useCacheRefresh()};ye.use=function(e){return yt.H.use(e)};ye.useActionState=function(e,t,n){return yt.H.useActionState(e,t,n)};ye.useCallback=function(e,t){return yt.H.useCallback(e,t)};ye.useContext=function(e){return yt.H.useContext(e)};ye.useDebugValue=function(){};ye.useDeferredValue=function(e,t){return yt.H.useDeferredValue(e,t)};ye.useEffect=function(e,t){return yt.H.useEffect(e,t)};ye.useEffectEvent=function(e){return yt.H.useEffectEvent(e)};ye.useId=function(){return yt.H.useId()};ye.useImperativeHandle=function(e,t,n){return yt.H.useImperativeHandle(e,t,n)};ye.useInsertionEffect=function(e,t){return yt.H.useInsertionEffect(e,t)};ye.useLayoutEffect=function(e,t){return yt.H.useLayoutEffect(e,t)};ye.useMemo=function(e,t){return yt.H.useMemo(e,t)};ye.useOptimistic=function(e,t){return yt.H.useOptimistic(e,t)};ye.useReducer=function(e,t,n){return yt.H.useReducer(e,t,n)};ye.useRef=function(e){return yt.H.useRef(e)};ye.useState=function(e){return yt.H.useState(e)};ye.useSyncExternalStore=function(e,t,n){return yt.H.useSyncExternalStore(e,t,n)};ye.useTransition=function(){return yt.H.useTransition()};ye.version="19.3.0"});var ps=Fl((oM,pp)=>{"use strict";pp.exports=gp()});var yp=Fl(Zn=>{"use strict";/**
 * @license React
 * react-dom.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var dw=ps();function vp(e){var t="https://react.dev/errors/"+e;if(1<arguments.length){t+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function Wi(){}var ia={d:{f:Wi,r:function(){throw Error(vp(522))},D:Wi,C:Wi,L:Wi,m:Wi,X:Wi,S:Wi,M:Wi},p:0,findDOMNode:null},hw=Symbol.for("react.portal"),mw=Symbol.for("react.recoverable"),bp=Symbol.for("react.optimistic_key");function gw(e,t,n){var a=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:hw,key:a==null?null:a===bp?bp:""+a,children:e,containerInfo:t,implementation:n}}var bs=dw.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;function Fc(e,t){if(e==="font")return"";if(typeof t=="string")return t==="use-credentials"?t:""}Zn.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=ia;Zn.browser=function(e){return{$$typeof:mw,_reason:e}};Zn.createPortal=function(e,t){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)throw Error(vp(299));return gw(e,t,null,n)};Zn.flushSync=function(e){var t=bs.T,n=ia.p;try{if(bs.T=null,ia.p=2,e)return e()}finally{bs.T=t,ia.p=n,ia.d.f()}};Zn.preconnect=function(e,t){typeof e=="string"&&(t?(t=t.crossOrigin,t=typeof t=="string"?t==="use-credentials"?t:"":void 0):t=null,ia.d.C(e,t))};Zn.prefetchDNS=function(e){typeof e=="string"&&ia.d.D(e)};Zn.preinit=function(e,t){if(typeof e=="string"&&t&&typeof t.as=="string"){var n=t.as,a=Fc(n,t.crossOrigin),l=typeof t.integrity=="string"?t.integrity:void 0,i=typeof t.fetchPriority=="string"?t.fetchPriority:void 0;n==="style"?ia.d.S(e,typeof t.precedence=="string"?t.precedence:void 0,{crossOrigin:a,integrity:l,fetchPriority:i}):n==="script"&&ia.d.X(e,{crossOrigin:a,integrity:l,fetchPriority:i,nonce:typeof t.nonce=="string"?t.nonce:void 0})}};Zn.preinitModule=function(e,t){if(typeof e=="string")if(typeof t=="object"&&t!==null){if(t.as==null||t.as==="script"){var n=Fc(t.as,t.crossOrigin);ia.d.M(e,{crossOrigin:n,integrity:typeof t.integrity=="string"?t.integrity:void 0,nonce:typeof t.nonce=="string"?t.nonce:void 0,fetchPriority:typeof t.fetchPriority=="string"?t.fetchPriority:void 0})}}else t==null&&ia.d.M(e)};Zn.preload=function(e,t){if(typeof e=="string"&&typeof t=="object"&&t!==null&&typeof t.as=="string"){var n=t.as,a=Fc(n,t.crossOrigin);ia.d.L(e,n,{crossOrigin:a,integrity:typeof t.integrity=="string"?t.integrity:void 0,nonce:typeof t.nonce=="string"?t.nonce:void 0,type:typeof t.type=="string"?t.type:void 0,fetchPriority:typeof t.fetchPriority=="string"?t.fetchPriority:void 0,referrerPolicy:typeof t.referrerPolicy=="string"?t.referrerPolicy:void 0,imageSrcSet:typeof t.imageSrcSet=="string"?t.imageSrcSet:void 0,imageSizes:typeof t.imageSizes=="string"?t.imageSizes:void 0,media:typeof t.media=="string"?t.media:void 0})}};Zn.preloadModule=function(e,t){if(typeof e=="string")if(t){var n=Fc(t.as,t.crossOrigin);ia.d.m(e,{as:typeof t.as=="string"&&t.as!=="script"?t.as:void 0,crossOrigin:n,integrity:typeof t.integrity=="string"?t.integrity:void 0,nonce:typeof t.nonce=="string"?t.nonce:void 0,fetchPriority:typeof t.fetchPriority=="string"?t.fetchPriority:void 0})}else ia.d.m(e)};Zn.requestFormReset=function(e){ia.d.r(e)};Zn.unstable_batchedUpdates=function(e,t){return e(t)};Zn.useFormState=function(e,t,n){return bs.H.useFormState(e,t,n)};Zn.useFormStatus=function(){return bs.H.useHostTransitionStatus()};Zn.version="19.3.0"});var cd=Fl((sM,wp)=>{"use strict";function xp(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(xp)}catch(e){console.error(e)}}xp(),wp.exports=yp()});var o2=Fl(w0=>{"use strict";/**
 * @license React
 * react-dom-client.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var dn=np(),ub=ps(),pw=cd();function N(e){var t="https://react.dev/errors/"+e;if(1<arguments.length){t+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function ob(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function lc(e){for(var t=e,n=t;n&&!n.alternate;)t=n,(t.flags&4098)!==0&&(e=t.return),n=t.return;for(;t.return;)t=t.return;return t.tag===3?e:null}function rb(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function sb(e){if(e.tag===31){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Sp(e){if(lc(e)!==e)throw Error(N(188))}function bw(e){var t=e.alternate;if(!t){if(t=lc(e),t===null)throw Error(N(188));return t!==e?null:e}for(var n=e,a=t;;){var l=n.return;if(l===null)break;var i=l.alternate;if(i===null){if(a=l.return,a!==null){n=a;continue}break}if(l.child===i.child){for(i=l.child;i;){if(i===n)return Sp(l),e;if(i===a)return Sp(l),t;i=i.sibling}throw Error(N(188))}if(n.return!==a.return)n=l,a=i;else{for(var u=!1,s=l.child;s;){if(s===n){u=!0,n=l,a=i;break}if(s===a){u=!0,a=l,n=i;break}s=s.sibling}if(!u){for(s=i.child;s;){if(s===n){u=!0,n=i,a=l;break}if(s===a){u=!0,a=i,n=l;break}s=s.sibling}if(!u)throw Error(N(189))}}if(n.alternate!==a)throw Error(N(190))}if(n.tag!==3)throw Error(N(188));return n.stateNode.current===n?e:t}function cb(e){var t=e.tag;if(t===5||t===26||t===27||t===6)return e;for(e=e.child;e!==null;){if(t=cb(e),t!==null)return t;e=e.sibling}return null}function Ra(e,t,n,a,l,i){for(;e!==null;){if((e.tag===5||e.tag===27||e.tag===6)&&n(e,a,l,i)||(e.tag!==22||e.memoizedState===null)&&(t||e.tag!==5&&e.tag!==27)&&Ra(e.child,t,n,a,l,i))return!0;e=e.sibling}return!1}function ho(e){for(e=e.return;e!==null;){if(e.tag===3||e.tag===5||e.tag===27)return e;e=e.return}return null}function Ep(e){var t=!1;for(e=e.return;e!==null&&(e.tag===4&&(t=!0),!(e.tag===3||e.tag===5||e.tag===27));)e=e.return;return t}function fb(e){var t=[null,null],n=ho(e);return n===null||db(t,e,n.child,{foundSelf:!1}),t}function db(e,t,n,a){for(;n!==null;){if(n===t)a.foundSelf=!0;else if(n.tag===5||n.tag===27||n.tag===6){if(a.foundSelf)return e[1]=n,!0;e[0]=n}else if((n.tag!==22||n.memoizedState===null)&&db(e,t,n.child,a))return!0;n=n.sibling}return!1}function fn(e){switch(e.tag){case 5:case 27:case 6:return e.stateNode;case 3:return e.stateNode.containerInfo;default:throw Error(N(559))}}var Wo=null,qd=null;function vw(e,t,n){return e===n?!0:e===t?(Wo=e,!0):!1}function yw(e,t,n){return e===n?(qd=e,!1):e===t?(qd!==null&&(Wo=e),!0):!1}function Tp(e){if(e===null)return null;do e=e===null?null:e.return;while(e&&e.tag!==5&&e.tag!==27&&e.tag!==3);return e||null}function Yd(e,t,n){for(var a=0,l=e;l;l=n(l))a++;l=0;for(var i=t;i;i=n(i))l++;for(;0<a-l;)e=n(e),a--;for(;0<l-a;)t=n(t),l--;for(;a--;){if(e===t||t!==null&&e===t.alternate)return e;e=n(e),t=n(t)}return null}var mt=Object.assign,xw=Symbol.for("react.element"),kc=Symbol.for("react.transitional.element"),Ts=Symbol.for("react.portal"),Jo=Symbol.for("react.fragment"),hb=Symbol.for("react.strict_mode"),Vd=Symbol.for("react.profiler"),mb=Symbol.for("react.consumer"),Zl=Symbol.for("react.context"),$h=Symbol.for("react.forward_ref"),jd=Symbol.for("react.suspense"),Qd=Symbol.for("react.suspense_list"),em=Symbol.for("react.memo"),eu=Symbol.for("react.lazy"),Zd=Symbol.for("react.activity"),ww=Symbol.for("react.legacy_hidden"),Sw=Symbol.for("react.memo_cache_sentinel"),Kd=Symbol.for("react.view_transition"),Ew=Symbol.for("react.recoverable"),Mp=Symbol.iterator;function vs(e){return e===null||typeof e!="object"?null:(e=Mp&&e[Mp]||e["@@iterator"],typeof e=="function"?e:null)}var Tw=Symbol.for("react.client.reference");function Pd(e){if(e==null)return null;if(typeof e=="function")return e.$$typeof===Tw?null:e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case Jo:return"Fragment";case Vd:return"Profiler";case hb:return"StrictMode";case jd:return"Suspense";case Qd:return"SuspenseList";case Zd:return"Activity";case Kd:return"ViewTransition"}if(typeof e=="object")switch(e.$$typeof){case Ts:return"Portal";case Zl:return e.displayName||"Context";case mb:return(e._context.displayName||"Context")+".Consumer";case $h:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case em:return t=e.displayName||null,t!==null?t:Pd(e.type)||"Memo";case eu:t=e._payload,e=e._init;try{return Pd(e(t))}catch{}}return null}var Ms=Array.isArray,ge=ub.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,Je=pw.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,$u={pending:!1,data:null,method:null,action:null},Wd=[],Io=-1;function ei(e){return{current:e}}function Hn(e){0>Io||(e.current=Wd[Io],Wd[Io]=null,Io--)}function St(e,t){Io++,Wd[Io]=e.current,e.current=t}var Jl=ei(null),qs=ei(null),su=ei(null),Af=ei(null);function Cf(e,t){switch(St(su,t),St(qs,e),St(Jl,null),t.nodeType){case 9:case 11:e=(e=t.documentElement)&&(e=e.namespaceURI)?F1(e):0;break;default:if(e=t.tagName,t=t.namespaceURI)t=F1(t),e=Uy(t,e);else switch(e){case"svg":e=1;break;case"math":e=2;break;default:e=0}}Hn(Jl),St(Jl,e)}function vr(){Hn(Jl),Hn(qs),Hn(su)}function Jd(e){var t=e.memoizedState;t!==null&&(Cr._currentValue=t.memoizedState,St(Af,e)),t=Jl.current;var n=Uy(t,e.type);t!==n&&(St(qs,e),St(Jl,n))}function zf(e){qs.current===e&&(Hn(Jl),Hn(qs)),Af.current===e&&(Hn(Af),Cr._currentValue=$u)}var fd,Rp;function Ii(e){if(fd===void 0)try{throw Error()}catch(n){var t=n.stack.trim().match(/\n( *(at )?)/);fd=t&&t[1]||"",Rp=-1<n.stack.indexOf(`
    at`)?" (<anonymous>)":-1<n.stack.indexOf("@")?"@unknown:0:0":""}return`
`+fd+e+Rp}var dd=!1;function hd(e,t){if(!e||dd)return"";dd=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{var a={DetermineComponentFrameRoot:function(){try{if(t){var h=function(){throw Error()};if(Object.defineProperty(h.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(h,[])}catch(M){var m=M}Reflect.construct(e,[],h)}else{try{h.call()}catch(M){m=M}h=!1;try{var g=Object.getOwnPropertyDescriptor(e.prototype,"props");Object.defineProperty(e.prototype,"props",{configurable:!0,set:function(){throw Error()}}),h=!0,new e}finally{h&&(g!==void 0?Object.defineProperty(e.prototype,"props",g):delete e.prototype.props)}}}else{try{throw Error()}catch(M){m=M}(h=e())&&typeof h.catch=="function"&&h.catch(function(){})}}catch(M){if(M&&m&&typeof M.stack=="string")return[M.stack,m.stack]}return[null,null]}};a.DetermineComponentFrameRoot.displayName="DetermineComponentFrameRoot";var l=Object.getOwnPropertyDescriptor(a.DetermineComponentFrameRoot,"name");l&&l.configurable&&Object.defineProperty(a.DetermineComponentFrameRoot,"name",{value:"DetermineComponentFrameRoot"});var i=a.DetermineComponentFrameRoot(),u=i[0],s=i[1];if(u&&s){var r=u.split(`
`),c=s.split(`
`);for(l=a=0;a<r.length&&!r[a].includes("DetermineComponentFrameRoot");)a++;for(;l<c.length&&!c[l].includes("DetermineComponentFrameRoot");)l++;if(a===r.length||l===c.length)for(a=r.length-1,l=c.length-1;1<=a&&0<=l&&r[a]!==c[l];)l--;for(;1<=a&&0<=l;a--,l--)if(r[a]!==c[l]){if(a!==1||l!==1)do if(a--,l--,0>l||r[a]!==c[l]){var d=`
`+r[a].replace(" at new "," at ");return e.displayName&&d.includes("<anonymous>")&&(d=d.replace("<anonymous>",e.displayName)),d}while(1<=a&&0<=l);break}}}finally{dd=!1,Error.prepareStackTrace=n}return(n=e?e.displayName||e.name:"")?Ii(n):""}function Mw(e,t){switch(e.tag){case 26:case 27:case 5:return Ii(e.type);case 16:return Ii("Lazy");case 13:return e.child!==t&&t!==null?Ii("Suspense Fallback"):Ii("Suspense");case 19:return Ii("SuspenseList");case 0:case 15:return hd(e.type,!1);case 11:return hd(e.type.render,!1);case 1:return hd(e.type,!0);case 31:return Ii("Activity");case 30:return Ii("ViewTransition");default:return""}}function Ap(e){try{var t="",n=null;do t+=Mw(e,n),n=e,e=e.return;while(e);return t}catch(a){return`
Error generating stack: `+a.message+`
`+a.stack}}var Id=Object.prototype.hasOwnProperty,tm=dn.unstable_scheduleCallback,md=dn.unstable_cancelCallback,Rw=dn.unstable_shouldYield,Aw=dn.unstable_requestPaint,Va=dn.unstable_now,Cw=dn.unstable_getCurrentPriorityLevel,gb=dn.unstable_ImmediatePriority,pb=dn.unstable_UserBlockingPriority,Of=dn.unstable_NormalPriority,zw=dn.unstable_LowPriority,bb=dn.unstable_IdlePriority,Ow=dn.log,_w=dn.unstable_setDisableYieldValue,ic=null,ja=null;function au(e){if(typeof Ow=="function"&&_w(e),ja&&typeof ja.setStrictMode=="function")try{ja.setStrictMode(ic,e)}catch{}}var Qa=Math.clz32?Math.clz32:Nw,Dw=Math.log,Lw=Math.LN2;function Nw(e){return e>>>=0,e===0?32:31-(Dw(e)/Lw|0)|0}var Xc=256,qc=262144,Yc=4194304;function Ku(e){var t=e&42;if(t!==0)return t;switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:return 64;case 128:return 128;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:return e&-e;case 262144:case 524288:case 1048576:case 2097152:return e&3932160;case 4194304:case 8388608:case 16777216:case 33554432:return e&62914560;case 67108864:return 67108864;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 0;default:return e}}function n0(e,t,n){var a=e.pendingLanes;if(a===0)return 0;var l=0,i=e.suspendedLanes,u=e.pingedLanes;e=e.warmLanes;var s=a&134217727;return s!==0?(a=s&~i,a!==0?l=Ku(a):(u&=s,u!==0?l=Ku(u):n||(n=s&~e,n!==0&&(l=Ku(n))))):(s=a&~i,s!==0?l=Ku(s):u!==0?l=Ku(u):n||(n=a&~e,n!==0&&(l=Ku(n)))),l===0?0:t!==0&&t!==l&&(t&i)===0&&(i=l&-l,n=t&-t,i>=n||i===32&&(n&4194048)!==0)?t:l}function uc(e,t){return(e.pendingLanes&~(e.suspendedLanes&~e.pingedLanes)&t)===0}function vb(e,t){(t&8)!==0&&(t|=t&32);var n=e.entangledLanes;if(n!==0)for(e=e.entanglements,n&=t;0<n;){var a=31-Qa(n),l=1<<a;t|=e[a],n&=~l}return t}function Bw(e,t){switch(e){case 1:case 2:case 4:case 8:case 64:return t+250;case 16:case 32:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:return-1;case 67108864:case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function yb(){var e=Yc;return Yc<<=1,(Yc&62914560)===0&&(Yc=4194304),e}function gd(e){for(var t=[],n=0;31>n;n++)t.push(e);return t}function oc(e,t){e.pendingLanes|=t,t!==268435456&&(e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0)}function Uw(e,t,n,a,l,i){var u=e.pendingLanes;e.pendingLanes=n,e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0,e.expiredLanes&=n,e.entangledLanes&=n,e.errorRecoveryDisabledLanes&=n,e.shellSuspendCounter=0;var s=e.entanglements,r=e.expirationTimes,c=e.hiddenUpdates;for(n=u&~n;0<n;){var d=31-Qa(n),h=1<<d;s[d]=0,r[d]=-1;var m=c[d];if(m!==null)for(c[d]=null,d=0;d<m.length;d++){var g=m[d];g!==null&&(g.lane&=-536870913)}n&=~h}a!==0&&xb(e,a,0),i!==0&&l===0&&e.tag!==0&&(e.suspendedLanes|=i&~(u&~t))}function xb(e,t,n){e.pendingLanes|=t,e.suspendedLanes&=~t;var a=31-Qa(t);e.entangledLanes|=t,e.entanglements[a]=e.entanglements[a]|1073741824|n&261930}function wb(e,t){var n=e.entangledLanes|=t;for(e=e.entanglements;n;){var a=31-Qa(n),l=1<<a;l&t|e[a]&t&&(e[a]|=t),n&=~l}}function Sb(e,t){var n=t&-t;return n=(n&42)!==0?1:nm(n),(n&(e.suspendedLanes|t))!==0?0:n}function nm(e){switch(e){case 2:e=1;break;case 8:e=4;break;case 32:e=16;break;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:e=128;break;case 268435456:e=134217728;break;default:e=0}return e}function am(e){return e&=-e,2<e?8<e?(e&134217727)!==0?32:268435456:8:2}function Eb(){var e=Je.p;return e!==0?e:(e=window.event,e===void 0?32:l2(e.type))}function Cp(e,t){var n=Je.p;try{return Je.p=e,t()}finally{Je.p=n}}var Ci=Math.random().toString(36).slice(2),Un="__reactFiber$"+Ci,Aa="__reactProps$"+Ci,_r="__reactContainer$"+Ci,zp="__reactEvents$"+Ci,Gw="__reactListeners$"+Ci,Hw="__reactHandles$"+Ci,Op="__reactResources$"+Ci,rc="__reactMarker$"+Ci,_f="__reactLoad$"+Ci;function a0(e){delete e[Un],delete e[Aa],delete e[Gw],delete e[Hw]}function Ju(e){var t;if(t=e[Un])return t;for(var n=e.parentNode;n;){if(t=n[_r]||n[Un]){if(n=t.alternate,t.child!==null||n!==null&&n.child!==null)for(e=Z1(e);e!==null;){if(n=e[Un])return n;e=Z1(e)}return t}e=n,n=e.parentNode}return null}function Dr(e){if(e=e[Un]||e[_r]){var t=e.tag;if(t===5||t===6||t===13||t===31||t===26||t===27||t===3)return e}return null}function Rs(e){var t=e.tag;if(t===5||t===26||t===27||t===6)return e.stateNode;throw Error(N(33))}function rr(e){var t=e[Op];return t||(t=e[Op]={hoistableStyles:new Map,hoistableScripts:new Map}),t}function Mn(e){e[rc]=!0}function Tb(e){e[_f]=void 0}var Mb=new Set,Rb={};function mo(e,t){yr(e,t),yr(e+"Capture",t)}function yr(e,t){for(Rb[e]=t,e=0;e<t.length;e++)Mb.add(t[e])}var Fw=RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"),_p={},Dp={};function kw(e){return Id.call(Dp,e)?!0:Id.call(_p,e)?!1:Fw.test(e)?Dp[e]=!0:(_p[e]=!0,!1)}var Qe=!1;function Lp(){var e=Qe;return Qe=!1,e}function rf(e,t,n){if(kw(t))if(n===null)e.removeAttribute(t);else{switch(typeof n){case"undefined":case"function":case"symbol":e.removeAttribute(t);return;case"boolean":var a=t.toLowerCase().slice(0,5);if(a!=="data-"&&a!=="aria-"){e.removeAttribute(t);return}}e.setAttribute(t,n)}}function Vc(e,t,n){if(n===null)e.removeAttribute(t);else{switch(typeof n){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(t);return}e.setAttribute(t,n)}}function pi(e,t,n,a){if(a===null)e.removeAttribute(n);else{switch(typeof a){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(n);return}e.setAttributeNS(t,n,a)}}function ka(e){switch(typeof e){case"bigint":case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function Ab(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function Xw(e,t,n){var a=Object.getOwnPropertyDescriptor(e.constructor.prototype,t);if(!e.hasOwnProperty(t)&&typeof a<"u"&&typeof a.get=="function"&&typeof a.set=="function"){var l=a.get,i=a.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return l.call(this)},set:function(u){n=""+u,i.call(this,u)}}),Object.defineProperty(e,t,{enumerable:a.enumerable}),{getValue:function(){return n},setValue:function(u){n=""+u},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function $d(e){if(!e._valueTracker){var t=Ab(e)?"checked":"value";e._valueTracker=Xw(e,t,""+e[t])}}function Cb(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var n=t.getValue(),a="";return e&&(a=Ab(e)?e.checked?"true":"false":e.value),e=a,e!==n?(t.setValue(e),!0):!1}var qw=/[\n"\\]/g;function rl(e){return e.replace(qw,function(t){return"\\"+t.charCodeAt(0).toString(16)+" "})}function eh(e,t,n,a,l,i,u,s){e.name="",u!=null&&typeof u!="function"&&typeof u!="symbol"&&typeof u!="boolean"?e.type=u:e.removeAttribute("type"),t!=null?u==="number"?(t===0&&e.value===""||e.value!=t)&&(e.value=""+ka(t)):e.value!==""+ka(t)&&(e.value=""+ka(t)):u!=="submit"&&u!=="reset"||e.removeAttribute("value"),t!=null?u==="number"&&e.value==t?pd(e,ka(e.value)):pd(e,ka(t)):n!=null?pd(e,ka(n)):a!=null&&e.removeAttribute("value"),l==null&&i!=null&&(e.defaultChecked=!!i),l!=null&&(e.checked=l&&typeof l!="function"&&typeof l!="symbol"),s!=null&&typeof s!="function"&&typeof s!="symbol"&&typeof s!="boolean"?e.name=""+ka(s):e.removeAttribute("name")}function zb(e,t,n,a,l,i,u,s){if(i!=null&&typeof i!="function"&&typeof i!="symbol"&&typeof i!="boolean"&&(e.type=i),t!=null||n!=null){if(!(i!=="submit"&&i!=="reset"||t!=null)){$d(e);return}n=n!=null?""+ka(n):"",t=t!=null?""+ka(t):n,s||t===e.value||(e.value=t),e.defaultValue=t}a=a??l,a=typeof a!="function"&&typeof a!="symbol"&&!!a,e.checked=s?e.checked:!!a,e.defaultChecked=!!a,u!=null&&typeof u!="function"&&typeof u!="symbol"&&typeof u!="boolean"&&(e.name=u),$d(e)}function pd(e,t){e.defaultValue!==""+t&&(e.defaultValue=""+t)}function sr(e,t,n,a){if(e=e.options,t){t={};for(var l=0;l<n.length;l++)t["$"+n[l]]=!0;for(n=0;n<e.length;n++)l=t.hasOwnProperty("$"+e[n].value),e[n].selected!==l&&(e[n].selected=l),l&&a&&(e[n].defaultSelected=!0)}else{for(n=""+ka(n),t=null,l=0;l<e.length;l++){if(e[l].value===n){e[l].selected=!0,a&&(e[l].defaultSelected=!0);return}t!==null||e[l].disabled||(t=e[l])}t!==null&&(t.selected=!0)}}function Ob(e,t,n){if(t!=null&&(t=""+ka(t),t!==e.value&&(e.value=t),n==null)){e.defaultValue!==t&&(e.defaultValue=t);return}e.defaultValue=n!=null?""+ka(n):""}function _b(e,t,n,a){if(t==null){if(a!=null){if(n!=null)throw Error(N(92));if(Ms(a)){if(1<a.length)throw Error(N(93));a=a[0]}n=a}n==null&&(n=""),t=n}n=ka(t),e.defaultValue=n,a=e.textContent,a===n&&a!==""&&a!==null&&(e.value=a),$d(e)}function xr(e,t){if(t){var n=e.firstChild;if(n&&n===e.lastChild&&n.nodeType===3){n.nodeValue=t;return}}e.textContent=t}var Yw=new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));function Np(e,t,n){var a=t.indexOf("--")===0;n==null||typeof n=="boolean"||n===""?a?e.setProperty(t,""):t==="float"?e.cssFloat="":e[t]="":a?e.setProperty(t,n):typeof n!="number"||n===0||Yw.has(t)?t==="float"?e.cssFloat=n:e[t]=(""+n).trim():e[t]=n+"px"}function Db(e,t,n){if(t!=null&&typeof t!="object")throw Error(N(62));if(e=e.style,n!=null){for(var a in n)!n.hasOwnProperty(a)||t!=null&&t.hasOwnProperty(a)||(a.indexOf("--")===0?e.setProperty(a,""):a==="float"?e.cssFloat="":e[a]="",Qe=!0);for(var l in t)a=t[l],t.hasOwnProperty(l)&&n[l]!==a&&(Np(e,l,a),Qe=!0)}else for(var i in t)t.hasOwnProperty(i)&&Np(e,i,t[i])}function lm(e){if(e.indexOf("-")===-1)return!1;switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Vw=new Map([["acceptCharset","accept-charset"],["htmlFor","for"],["httpEquiv","http-equiv"],["crossOrigin","crossorigin"],["accentHeight","accent-height"],["alignmentBaseline","alignment-baseline"],["arabicForm","arabic-form"],["baselineShift","baseline-shift"],["capHeight","cap-height"],["clipPath","clip-path"],["clipRule","clip-rule"],["colorInterpolation","color-interpolation"],["colorInterpolationFilters","color-interpolation-filters"],["colorProfile","color-profile"],["colorRendering","color-rendering"],["dominantBaseline","dominant-baseline"],["enableBackground","enable-background"],["fillOpacity","fill-opacity"],["fillRule","fill-rule"],["floodColor","flood-color"],["floodOpacity","flood-opacity"],["fontFamily","font-family"],["fontSize","font-size"],["fontSizeAdjust","font-size-adjust"],["fontStretch","font-stretch"],["fontStyle","font-style"],["fontVariant","font-variant"],["fontWeight","font-weight"],["glyphName","glyph-name"],["glyphOrientationHorizontal","glyph-orientation-horizontal"],["glyphOrientationVertical","glyph-orientation-vertical"],["horizAdvX","horiz-adv-x"],["horizOriginX","horiz-origin-x"],["imageRendering","image-rendering"],["letterSpacing","letter-spacing"],["lightingColor","lighting-color"],["markerEnd","marker-end"],["markerMid","marker-mid"],["markerStart","marker-start"],["maskType","mask-type"],["overlinePosition","overline-position"],["overlineThickness","overline-thickness"],["paintOrder","paint-order"],["panose-1","panose-1"],["pointerEvents","pointer-events"],["renderingIntent","rendering-intent"],["shapeRendering","shape-rendering"],["stopColor","stop-color"],["stopOpacity","stop-opacity"],["strikethroughPosition","strikethrough-position"],["strikethroughThickness","strikethrough-thickness"],["strokeDasharray","stroke-dasharray"],["strokeDashoffset","stroke-dashoffset"],["strokeLinecap","stroke-linecap"],["strokeLinejoin","stroke-linejoin"],["strokeMiterlimit","stroke-miterlimit"],["strokeOpacity","stroke-opacity"],["strokeWidth","stroke-width"],["textAnchor","text-anchor"],["textDecoration","text-decoration"],["textRendering","text-rendering"],["transformOrigin","transform-origin"],["underlinePosition","underline-position"],["underlineThickness","underline-thickness"],["unicodeBidi","unicode-bidi"],["unicodeRange","unicode-range"],["unitsPerEm","units-per-em"],["vAlphabetic","v-alphabetic"],["vHanging","v-hanging"],["vIdeographic","v-ideographic"],["vMathematical","v-mathematical"],["vectorEffect","vector-effect"],["vertAdvY","vert-adv-y"],["vertOriginX","vert-origin-x"],["vertOriginY","vert-origin-y"],["wordSpacing","word-spacing"],["writingMode","writing-mode"],["xmlnsXlink","xmlns:xlink"],["xHeight","x-height"]]),jw=/^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;function sf(e){return jw.test(""+e)?"javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')":e}function Kl(){}var th=null;function im(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var $o=null,cr=null;function Bp(e){var t=Dr(e);if(t&&(e=t.stateNode)){var n=e[Aa]||null;e:switch(e=t.stateNode,t.type){case"input":if(eh(e,n.value,n.defaultValue,n.defaultValue,n.checked,n.defaultChecked,n.type,n.name),t=n.name,n.type==="radio"&&t!=null){for(n=e;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll('input[name="'+rl(""+t)+'"][type="radio"]'),t=0;t<n.length;t++){var a=n[t];if(a!==e&&a.form===e.form){var l=a[Aa]||null;if(!l)throw Error(N(90));eh(a,l.value,l.defaultValue,l.defaultValue,l.checked,l.defaultChecked,l.type,l.name)}}for(t=0;t<n.length;t++)a=n[t],a.form===e.form&&Cb(a)}break e;case"textarea":Ob(e,n.value,n.defaultValue);break e;case"select":t=n.value,t!=null&&sr(e,!!n.multiple,t,!1)}}}var bd=!1;function Lb(e,t,n){if(bd)return e(t,n);bd=!0;try{var a=e(t);return a}finally{if(bd=!1,($o!==null||cr!==null)&&(b0(),$o&&(t=$o,e=cr,cr=$o=null,Bp(t),e)))for(t=0;t<e.length;t++)Bp(e[t])}}function Ys(e,t){var n=e.stateNode;if(n===null)return null;var a=n[Aa]||null;if(a===null)return null;n=a[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(a=!a.disabled)||(e=e.type,a=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!a;break e;default:e=!1}if(e)return null;if(n&&typeof n!="function")throw Error(N(231,t,typeof n));return n}var Si=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),nh=!1;if(Si)try{Vo={},Object.defineProperty(Vo,"passive",{get:function(){nh=!0}}),window.addEventListener("test",Vo,Vo),window.removeEventListener("test",Vo,Vo)}catch{nh=!1}var Vo,lu=null,um=null,cf=null;function Nb(){if(cf)return cf;var e,t=um,n=t.length,a,l="value"in lu?lu.value:lu.textContent,i=l.length;for(e=0;e<n&&t[e]===l[e];e++);var u=n-e;for(a=1;a<=u&&t[n-a]===l[i-a];a++);return cf=l.slice(e,1<a?1-a:void 0)}function ff(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function jc(){return!0}function Up(){return!1}function sa(e){function t(n,a,l,i,u){this._reactName=n,this._targetInst=l,this.type=a,this.nativeEvent=i,this.target=u,this.currentTarget=null;for(var s in e)e.hasOwnProperty(s)&&(n=e[s],this[s]=n?n(i):i[s]);return this.isDefaultPrevented=(i.defaultPrevented!=null?i.defaultPrevented:i.returnValue===!1)?jc:Up,this.isPropagationStopped=Up,this}return mt(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=jc)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=jc)},persist:function(){},isPersistent:jc}),t}var Tu={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},l0=sa(Tu),sc=mt({},Tu,{view:0,detail:0}),Qw=sa(sc),vd,yd,ys,i0=mt({},sc,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:om,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==ys&&(ys&&e.type==="mousemove"?(vd=e.screenX-ys.screenX,yd=e.screenY-ys.screenY):yd=vd=0,ys=e),vd)},movementY:function(e){return"movementY"in e?e.movementY:yd}}),Gp=sa(i0),Zw=mt({},i0,{dataTransfer:0}),Kw=sa(Zw),Pw=mt({},sc,{relatedTarget:0}),xd=sa(Pw),Ww=mt({},Tu,{animationName:0,elapsedTime:0,pseudoElement:0}),Jw=sa(Ww),Iw=mt({},Tu,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),$w=sa(Iw),eS=mt({},Tu,{data:0}),Hp=sa(eS),tS={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},nS={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},aS={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function lS(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=aS[e])?!!t[e]:!1}function om(){return lS}var iS=mt({},sc,{key:function(e){if(e.key){var t=tS[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=ff(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?nS[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:om,charCode:function(e){return e.type==="keypress"?ff(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?ff(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),uS=sa(iS),oS=mt({},i0,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Fp=sa(oS),rS=mt({},Tu,{submitter:0}),sS=sa(rS),cS=mt({},sc,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:om}),fS=sa(cS),dS=mt({},Tu,{propertyName:0,elapsedTime:0,pseudoElement:0}),hS=sa(dS),mS=mt({},i0,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),gS=sa(mS),pS=mt({},Tu,{newState:0,oldState:0,source:0}),bS=sa(pS),vS=[9,13,27,32],rm=Si&&"CompositionEvent"in window,zs=null;Si&&"documentMode"in document&&(zs=document.documentMode);var yS=Si&&"TextEvent"in window&&!zs,Bb=Si&&(!rm||zs&&8<zs&&11>=zs),kp=" ",Xp=!1;function Ub(e,t){switch(e){case"keyup":return vS.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Gb(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var er=!1;function xS(e,t){switch(e){case"compositionend":return Gb(t);case"keypress":return t.which!==32?null:(Xp=!0,kp);case"textInput":return e=t.data,e===kp&&Xp?null:e;default:return null}}function wS(e,t){if(er)return e==="compositionend"||!rm&&Ub(e,t)?(e=Nb(),cf=um=lu=null,er=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return Bb&&t.locale!=="ko"?null:t.data;default:return null}}var SS={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function qp(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!SS[e.type]:t==="textarea"}function Hb(e,t,n,a){$o?cr?cr.push(a):cr=[a]:$o=a,t=$f(t,"onChange"),0<t.length&&(n=new l0("onChange","change",null,n,a),e.push({event:n,listeners:t}))}var Os=null,Vs=null;function ES(e){Ly(e,0)}function u0(e){var t=Rs(e);if(Cb(t))return e}function Yp(e,t){if(e==="change")return t}var Fb=!1;Si&&(Si?(Zc="oninput"in document,Zc||(wd=document.createElement("div"),wd.setAttribute("oninput","return;"),Zc=typeof wd.oninput=="function"),Qc=Zc):Qc=!1,Fb=Qc&&(!document.documentMode||9<document.documentMode));var Qc,Zc,wd;function Vp(){Os&&(Os.detachEvent("onpropertychange",kb),Vs=Os=null)}function kb(e){if(e.propertyName==="value"&&u0(Vs)){var t=[];Hb(t,Vs,e,im(e)),Lb(ES,t)}}function TS(e,t,n){e==="focusin"?(Vp(),Os=t,Vs=n,Os.attachEvent("onpropertychange",kb)):e==="focusout"&&Vp()}function MS(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return u0(Vs)}function RS(e,t){if(e==="click")return u0(t)}function AS(e,t){if(e==="input"||e==="change")return u0(t)}function CS(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var Ka=typeof Object.is=="function"?Object.is:CS;function js(e,t){if(Ka(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var n=Object.keys(e),a=Object.keys(t);if(n.length!==a.length)return!1;for(a=0;a<n.length;a++){var l=n[a];if(!Id.call(t,l)||!Ka(e[l],t[l]))return!1}return!0}function ah(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function jp(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Qp(e,t){var n=jp(e);e=0;for(var a;n;){if(n.nodeType===3){if(a=e+n.textContent.length,e<=t&&a>=t)return{node:n,offset:t-e};e=a}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=jp(n)}}function Xb(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Xb(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function qb(e){e=e!=null&&e.ownerDocument!=null&&e.ownerDocument.defaultView!=null?e.ownerDocument.defaultView:window;for(var t=ah(e.document);t instanceof e.HTMLIFrameElement;){try{var n=typeof t.contentWindow.location.href=="string"}catch{n=!1}if(n)e=t.contentWindow;else break;t=ah(e.document)}return t}function sm(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}var zS=Si&&"documentMode"in document&&11>=document.documentMode,tr=null,lh=null,_s=null,ih=!1;function Zp(e,t,n){var a=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;ih||tr==null||tr!==ah(a)||(a=tr,"selectionStart"in a&&sm(a)?a={start:a.selectionStart,end:a.selectionEnd}:(a=(a.ownerDocument&&a.ownerDocument.defaultView||window).getSelection(),a={anchorNode:a.anchorNode,anchorOffset:a.anchorOffset,focusNode:a.focusNode,focusOffset:a.focusOffset}),_s&&js(_s,a)||(_s=a,a=$f(lh,"onSelect"),0<a.length&&(t=new l0("onSelect","select",null,t,n),e.push({event:t,listeners:a}),t.target=tr)))}function Qu(e,t){var n={};return n[e.toLowerCase()]=t.toLowerCase(),n["Webkit"+e]="webkit"+t,n["Moz"+e]="moz"+t,n}var nr={animationend:Qu("Animation","AnimationEnd"),animationiteration:Qu("Animation","AnimationIteration"),animationstart:Qu("Animation","AnimationStart"),transitionrun:Qu("Transition","TransitionRun"),transitionstart:Qu("Transition","TransitionStart"),transitioncancel:Qu("Transition","TransitionCancel"),transitionend:Qu("Transition","TransitionEnd")},Sd={},Yb={};Si&&(Yb=document.createElement("div").style,"AnimationEvent"in window||(delete nr.animationend.animation,delete nr.animationiteration.animation,delete nr.animationstart.animation),"TransitionEvent"in window||delete nr.transitionend.transition);function go(e){if(Sd[e])return Sd[e];if(!nr[e])return e;var t=nr[e],n;for(n in t)if(t.hasOwnProperty(n)&&n in Yb)return Sd[e]=t[n];return e}var Vb=go("animationend"),jb=go("animationiteration"),Qb=go("animationstart"),OS=go("transitionrun"),_S=go("transitionstart"),DS=go("transitioncancel"),Zb=go("transitionend"),Kb=new Map,uh="abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");uh.push("scrollEnd");function zl(e,t){Kb.set(e,t),mo(t,[e])}var LS=0;function Ei(e,t){if(e.name!=null&&e.name!=="auto")return e.name;if(t.autoName!==null)return t.autoName;e=Cl.identifierPrefix;var n=LS++;return e="_"+e+"t_"+n.toString(32)+"_",t.autoName=e}function Kp(e){if(e==null||typeof e=="string")return e;var t=null,n=br;if(n!==null)for(var a=0;a<n.length;a++){var l=e[n[a]];if(l!=null){if(l==="none")return"none";t=t==null?l:t+(" "+l)}}return t??e.default}function zi(e,t){return e=Kp(e),t=Kp(t),t==null?e==="auto"?null:e:t==="auto"?null:t}var Df=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var t=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)},il=[],ar=0,cm=0;function o0(){for(var e=ar,t=cm=ar=0;t<e;){var n=il[t];il[t++]=null;var a=il[t];il[t++]=null;var l=il[t];il[t++]=null;var i=il[t];if(il[t++]=null,a!==null&&l!==null){var u=a.pending;u===null?l.next=l:(l.next=u.next,u.next=l),a.pending=l}i!==0&&Pb(n,l,i)}}function r0(e,t,n,a){il[ar++]=e,il[ar++]=t,il[ar++]=n,il[ar++]=a,cm|=a,e.lanes|=a,e=e.alternate,e!==null&&(e.lanes|=a)}function fm(e,t,n,a){return r0(e,t,n,a),Lf(e)}function po(e,t){return r0(e,null,null,t),Lf(e)}function Pb(e,t,n){e.lanes|=n;var a=e.alternate;a!==null&&(a.lanes|=n);for(var l=!1,i=e.return;i!==null;)i.childLanes|=n,a=i.alternate,a!==null&&(a.childLanes|=n),i.tag===22&&(e=i.stateNode,e===null||e._visibility&1||(l=!0)),e=i,i=i.return;return e.tag===3?(i=e.stateNode,l&&t!==null&&(l=31-Qa(n),e=i.hiddenUpdates,a=e[l],a===null?e[l]=[t]:a.push(t),t.lane=n|536870912),i):null}function Lf(e){if(50<Xs)throw Xs=0,wf=null,Error(N(185));for(var t=e.return;t!==null;)e=t,t=e.return;return e.tag===3?e.stateNode:null}var lr={};function NS(e,t,n,a){this.tag=e,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.refCleanup=this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=a,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Ta(e,t,n,a){return new NS(e,t,n,a)}function dm(e){return e=e.prototype,!(!e||!e.isReactComponent)}function xi(e,t){var n=e.alternate;return n===null?(n=Ta(e.tag,t,e.key,e.mode),n.elementType=e.elementType,n.type=e.type,n.stateNode=e.stateNode,n.alternate=e,e.alternate=n):(n.pendingProps=t,n.type=e.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=e.flags&1206910976,n.childLanes=e.childLanes,n.lanes=e.lanes,n.child=e.child,n.memoizedProps=e.memoizedProps,n.memoizedState=e.memoizedState,n.updateQueue=e.updateQueue,t=e.dependencies,n.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},n.sibling=e.sibling,n.index=e.index,n.ref=e.ref,n.refCleanup=e.refCleanup,n}function Wb(e,t){e.flags&=1206910978;var n=e.alternate;return n===null?(e.childLanes=0,e.lanes=t,e.child=null,e.subtreeFlags=0,e.memoizedProps=null,e.memoizedState=null,e.updateQueue=null,e.dependencies=null,e.stateNode=null):(e.childLanes=n.childLanes,e.lanes=n.lanes,e.child=n.child,e.subtreeFlags=0,e.deletions=null,e.memoizedProps=n.memoizedProps,e.memoizedState=n.memoizedState,e.updateQueue=n.updateQueue,e.type=n.type,t=n.dependencies,e.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),e}function df(e,t,n,a,l,i){var u=0;if(a=e,typeof a=="function")dm(a)&&(u=1);else if(typeof a=="string")u=uT(e,n,Jl.current)?26:e==="html"||e==="head"||e==="body"?27:5;else e:switch(a){case Zd:return e=Ta(31,n,t,l),e.elementType=Zd,e.lanes=i,e;case Jo:return eo(n.children,l,i,t);case hb:u=8,l|=24;break;case Vd:return e=Ta(12,n,t,l|2),e.elementType=Vd,e.lanes=i,e;case jd:return e=Ta(13,n,t,l),e.elementType=jd,e.lanes=i,e;case Qd:return e=Ta(19,n,t,l),e.elementType=Qd,e.lanes=i,e;case ww:case Kd:return e=l|32,e=Ta(30,n,t,e),e.elementType=Kd,e.lanes=i,e.stateNode={autoName:null,paired:null,clones:null,ref:null},e;default:if(typeof a=="object"&&a!==null)switch(a.$$typeof){case Zl:u=10;break e;case mb:u=9;break e;case $h:u=11;break e;case em:u=14;break e;case eu:u=16,a=null;break e}u=29,n=Error(N(130,e===null?"null":typeof e,"")),a=null}return t=Ta(u,n,t,l),t.elementType=e,t.type=a,t.lanes=i,t}function eo(e,t,n,a){return e=Ta(7,e,a,t),e.lanes=n,e}function Ed(e,t,n){return e=Ta(6,e,null,t),e.lanes=n,e}function Jb(e){var t=Ta(18,null,null,0);return t.stateNode=e,t}function Td(e,t,n){return t=Ta(4,e.children!==null?e.children:[],e.key,t),t.lanes=n,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}var Pp=new WeakMap;function sl(e,t){if(typeof e=="object"&&e!==null){var n=Pp.get(e);return n!==void 0?n:(t={value:e,source:t,stack:Ap(t)},Pp.set(e,t),t)}return{value:e,source:t,stack:Ap(t)}}var ir=[],ur=0,Nf=null,Qs=0,ul=[],ol=0,yu=null,Pl=1,Wl="";function vi(e,t){ir[ur++]=Qs,ir[ur++]=Nf,Nf=e,Qs=t}function Ib(e,t,n){ul[ol++]=Pl,ul[ol++]=Wl,ul[ol++]=yu,yu=e;var a=Pl;e=Wl;var l=32-Qa(a)-1;a&=~(1<<l),n+=1;var i=32-Qa(t)+l;if(30<i){var u=l-l%5;i=(a&(1<<u)-1).toString(32),a>>=u,l-=u,Pl=1<<32-Qa(t)+l|n<<l|a,Wl=i+e}else Pl=1<<i|n<<l|a,Wl=e}function s0(e){e.return!==null&&(vi(e,1),Ib(e,1,0))}function hm(e){for(;e===Nf;)Nf=ir[--ur],ir[ur]=null,Qs=ir[--ur],ir[ur]=null;for(;e===yu;)yu=ul[--ol],ul[ol]=null,Wl=ul[--ol],ul[ol]=null,Pl=ul[--ol],ul[ol]=null}function $b(e,t){ul[ol++]=Pl,ul[ol++]=Wl,ul[ol++]=yu,Pl=t.id,Wl=t.overflow,yu=e}var Rn=null,wt=null,_e=!1,cu=null,cl=!1,oh=Error(N(519));function xu(e){var t=Error(N(418,1<arguments.length&&arguments[1]!==void 0&&arguments[1]?"text":"HTML",""));throw Zs(sl(t,e)),oh}function Wp(e){var t=e.stateNode,n=e.type,a=e.memoizedProps;switch(t[Un]=e,t[Aa]=a,n){case"dialog":Ge("cancel",t),Ge("close",t);break;case"iframe":case"object":case"embed":Ge("load",t);break;case"video":case"audio":for(n=0;n<Js.length;n++)Ge(Js[n],t);break;case"source":Ge("error",t);break;case"img":case"image":case"link":Ge("error",t),Ge("load",t);break;case"details":Ge("toggle",t);break;case"input":Ge("invalid",t),zb(t,a.value,a.defaultValue,a.checked,a.defaultChecked,a.type,a.name,!0);break;case"select":Ge("invalid",t);break;case"textarea":Ge("invalid",t),_b(t,a.value,a.defaultValue,a.children)}n=a.children,typeof n!="string"&&typeof n!="number"&&typeof n!="bigint"||t.textContent===""+n||a.suppressHydrationWarning===!0||By(t.textContent,n)?(a.popover!=null&&(Ge("beforetoggle",t),Ge("toggle",t)),a.onScroll!=null&&Ge("scroll",t),a.onScrollEnd!=null&&Ge("scrollend",t),a.onClick!=null&&(t.onclick=Kl),t=!0):t=!1,t||xu(e,!0)}function Bf(e){for(Rn=e.return;Rn;)switch(Rn.tag){case 5:case 31:case 13:cl=!1;return;case 27:case 3:cl=!0;return;default:Rn=Rn.return}}function jo(e){if(e!==Rn)return!1;if(!_e)return Bf(e),_e=!0,!1;var t=e.tag,n;if((n=t!==3&&t!==27)&&((n=t===5)&&(n=e.type,n=!(n!=="form"&&n!=="button")||jh(e.type,e.memoizedProps)),n=!n),n&&wt&&xu(e),Bf(e),t===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(N(317));wt=Q1(e)}else if(t===31){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(N(317));wt=Q1(e)}else t===27?(t=wt,Mu(e.type)?(e=Ph,Ph=null,wt=e):wt=t):wt=Rn?fl(e.stateNode.nextSibling):null;return!0}function lo(){wt=Rn=null,_e=!1}function Md(){var e=cu;return e!==null&&(Sa===null?Sa=e:Sa.push.apply(Sa,e),cu=null),e}function Zs(e){cu===null?cu=[e]:cu.push(e)}var rh=ei(null),bo=null,yi=null;function iu(e,t,n){St(rh,t._currentValue),t._currentValue=n}function wi(e){e._currentValue=rh.current,Hn(rh)}function hf(e,t,n){for(;e!==null;){var a=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,a!==null&&(a.childLanes|=t)):a!==null&&(a.childLanes&t)!==t&&(a.childLanes|=t),e===n)break;e=e.return}}function sh(e,t,n,a){var l=e.child;for(l!==null&&(l.return=e);l!==null;){var i=l.dependencies;if(i!==null){var u=l.child;i=i.firstContext;e:for(;i!==null;){var s=i;i=l;for(var r=0;r<t.length;r++)if(s.context===t[r]){i.lanes|=n,s=i.alternate,s!==null&&(s.lanes|=n),hf(i.return,n,e),a||(u=null);break e}i=s.next}}else if(l.tag===18){if(u=l.return,u===null)throw Error(N(341));u.lanes|=n,i=u.alternate,i!==null&&(i.lanes|=n),hf(u,n,e),u=null}else l.tag===13&&l.memoizedState!==null&&l.memoizedState.dehydrated===null?(l.lanes|=n,u=l.alternate,u!==null&&(u.lanes|=n),hf(l.return,n,e),u=l.child,u=u!==null?u.sibling:null):u=l.child;if(u!==null)u.return=l;else for(u=l;u!==null;){if(u===e){u=null;break}if(l=u.sibling,l!==null){l.return=u.return,u=l;break}u=u.return}l=u}}function io(e,t,n,a){e=null;for(var l=t,i=!1;l!==null;){if(!i){if((l.flags&524288)!==0)i=!0;else if((l.flags&262144)!==0)break}if(l.tag===10){var u=l.alternate;if(u===null)throw Error(N(387));if(u=u.memoizedProps,u!==null){var s=l.type;Ka(l.pendingProps.value,u.value)||(e!==null?e.push(s):e=[s])}}else if(l===Af.current){if(u=l.alternate,u===null)throw Error(N(387));u.memoizedState.memoizedState!==l.memoizedState.memoizedState&&(e!==null?e.push(Cr):e=[Cr])}l=l.return}return e!==null&&sh(t,e,n,a),t.flags|=262144,e!==null}function Uf(e){for(e=e.firstContext;e!==null;){if(!Ka(e.context._currentValue,e.memoizedValue))return!0;e=e.next}return!1}function uo(e){bo=e,yi=null,e=e.dependencies,e!==null&&(e.firstContext=null)}function Gn(e){return ev(bo,e)}function Kc(e,t){return bo===null&&uo(e),ev(e,t)}function ev(e,t){var n=t._currentValue;if(t={context:t,memoizedValue:n,next:null},yi===null){if(e===null)throw Error(N(308));yi=t,e.dependencies={lanes:0,firstContext:t},e.flags|=524288}else yi=yi.next=t;return n}var BS=typeof AbortController<"u"?AbortController:function(){var e=[],t=this.signal={aborted:!1,addEventListener:function(n,a){e.push(a)}};this.abort=function(){t.aborted=!0,e.forEach(function(n){return n()})}},US=dn.unstable_scheduleCallback,GS=dn.unstable_NormalPriority,$t={$$typeof:Zl,Consumer:null,Provider:null,_currentValue:null,_currentValue2:null,_threadCount:0};function mm(){return{controller:new BS,data:new Map,refCount:0}}function cc(e){e.refCount--,e.refCount===0&&US(GS,function(){e.controller.abort()})}function Jp(e,t){if((e.pendingLanes&4194048)!==0){var n=e.transitionTypes;for(n===null&&(n=e.transitionTypes=[]),e=0;e<t.length;e++){var a=t[e];n.indexOf(a)===-1&&n.push(a)}}}var As=null;function HS(e){var t=e.transitionTypes;return e.transitionTypes=null,t}var Ds=null,ch=0,oo=0,fr=null;function FS(e,t){if(Ds===null){var n=Ds=[];ch=0,oo=qm(),fr={status:"pending",value:void 0,then:function(a){n.push(a)}}}return ch++,t.then(Ip,Ip),t}function Ip(){if(--ch===0&&(As=null,Ds!==null)){fr!==null&&(fr.status="fulfilled");var e=Ds;Ds=null,oo=0,fr=null;for(var t=0;t<e.length;t++)(0,e[t])()}}function kS(e,t){var n=[],a={status:"pending",value:null,reason:null,then:function(l){n.push(l)}};return e.then(function(){a.status="fulfilled",a.value=t;for(var l=0;l<n.length;l++)(0,n[l])(t)},function(l){for(a.status="rejected",a.reason=l,l=0;l<n.length;l++)(0,n[l])(void 0)}),a}var $p=ge.S;ge.S=function(e,t){if(vy=Va(),typeof t=="object"&&t!==null&&typeof t.then=="function"&&FS(e,t),As!==null)for(var n=Mr;n!==null;)Jp(n,As),n=n.next;if(n=e.types,n!==null){for(var a=Mr;a!==null;)Jp(a,n),a=a.next;if(oo!==0){a=As,a===null&&(a=As=[]);for(var l=0;l<n.length;l++){var i=n[l];a.indexOf(i)===-1&&a.push(i)}}}$p!==null&&$p(e,t)};var to=ei(null);function gm(){var e=to.current;return e!==null?e:ht.pooledCache}function mf(e,t){t===null?St(to,to.current):St(to,t.pool)}function tv(){var e=gm();return e===null?null:{parent:$t._currentValue,pool:e}}var Lr=Error(N(460)),pm=Error(N(474)),c0=Error(N(542)),Gf={then:function(){}};function e1(e){return e=e.status,e==="fulfilled"||e==="rejected"}function nv(e,t,n){switch(n=e[n],n===void 0?e.push(t):n!==t&&(t.then(Kl,Kl),t=n),t.status){case"fulfilled":return t.value;case"rejected":throw e=t.reason,n1(e),e===void 0&&!("reason"in t)?Error(N(600)):e;default:if(typeof t.status=="string")t.then(Kl,Kl);else{if(e=ht,e!==null&&100<e.shellSuspendCounter)throw Error(N(482));e=t,e.status="pending",e.then(function(a){if(t.status==="pending"){var l=t;l.status="fulfilled",l.value=a}},function(a){if(t.status==="pending"){var l=t;l.status="rejected",l.reason=a}})}switch(t.status){case"fulfilled":return t.value;case"rejected":throw e=t.reason,n1(e),e}throw no=t,Lr}}function Pu(e){try{var t=e._init;return t(e._payload)}catch(n){throw n!==null&&typeof n=="object"&&typeof n.then=="function"?(no=n,Lr):n}}var no=null;function t1(){if(no===null)throw Error(N(459));var e=no;return no=null,e}function n1(e){if(e===Lr||e===c0)throw Error(N(483))}var dr=null,Ks=0;function Pc(e){var t=Ks;return Ks+=1,dr===null&&(dr=[]),nv(dr,e,t)}function Ji(e,t){t=t.props.ref,e.ref=t!==void 0?t:null}function Wc(e,t){throw t.$$typeof===xw?Error(N(525)):(e=Object.prototype.toString.call(t),Error(N(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e)))}function av(e){function t(v,b){if(e){var y=v.deletions;y===null?(v.deletions=[b],v.flags|=16):y.push(b)}}function n(v,b){if(!e)return null;for(;b!==null;)t(v,b),b=b.sibling;return null}function a(v){for(var b=new Map;v!==null;)v.key===null?b.set(v.index,v):b.set(v.key,v),v=v.sibling;return b}function l(v,b){return v=xi(v,b),v.index=0,v.sibling=null,v}function i(v,b,y){return v.index=y,e?(y=v.alternate,y!==null?(y=y.index,y<b?(v.flags|=2,b):y):(v.flags|=134217730,b)):(v.flags|=1048576,b)}function u(v){return e&&v.alternate===null&&(v.flags|=134217730),v}function s(v,b,y,w){return b===null||b.tag!==6?(b=Ed(y,v.mode,w),b.return=v,b):(b=l(b,y),b.return=v,b)}function r(v,b,y,w){var z=y.type;return z===Jo?(v=d(v,b,y.props.children,w,y.key),Ji(v,y),v):b!==null&&(b.elementType===z||typeof z=="object"&&z!==null&&z.$$typeof===eu&&Pu(z)===b.type)?(b=l(b,y.props),Ji(b,y),b.return=v,b):(b=df(y.type,y.key,y.props,null,v.mode,w),Ji(b,y),b.return=v,b)}function c(v,b,y,w){return b===null||b.tag!==4||b.stateNode.containerInfo!==y.containerInfo||b.stateNode.implementation!==y.implementation?(b=Td(y,v.mode,w),b.return=v,b):(b=l(b,y.children||[]),b.return=v,b)}function d(v,b,y,w,z){return b===null||b.tag!==7?(b=eo(y,v.mode,w,z),b.return=v,b):(b=l(b,y),b.return=v,b)}function h(v,b,y){if(typeof b=="string"&&b!==""||typeof b=="number"||typeof b=="bigint")return b=Ed(""+b,v.mode,y),b.return=v,b;if(typeof b=="object"&&b!==null){switch(b.$$typeof){case kc:return y=df(b.type,b.key,b.props,null,v.mode,y),Ji(y,b),y.return=v,y;case Ts:return b=Td(b,v.mode,y),b.return=v,b;case eu:return b=Pu(b),h(v,b,y)}if(Ms(b)||vs(b))return b=eo(b,v.mode,y,null),b.return=v,b;if(typeof b.then=="function")return h(v,Pc(b),y);if(b.$$typeof===Zl)return h(v,Kc(v,b),y);Wc(v,b)}return null}function m(v,b,y,w){var z=b!==null?b.key:null;if(typeof y=="string"&&y!==""||typeof y=="number"||typeof y=="bigint")return z!==null?null:s(v,b,""+y,w);if(typeof y=="object"&&y!==null){switch(y.$$typeof){case kc:return y.key===z?r(v,b,y,w):null;case Ts:return y.key===z?c(v,b,y,w):null;case eu:return y=Pu(y),m(v,b,y,w)}if(Ms(y)||vs(y))return z!==null?null:d(v,b,y,w,null);if(typeof y.then=="function")return m(v,b,Pc(y),w);if(y.$$typeof===Zl)return m(v,b,Kc(v,y),w);Wc(v,y)}return null}function g(v,b,y,w,z){if(typeof w=="string"&&w!==""||typeof w=="number"||typeof w=="bigint")return v=v.get(y)||null,s(b,v,""+w,z);if(typeof w=="object"&&w!==null){switch(w.$$typeof){case kc:return v=v.get(w.key===null?y:w.key)||null,r(b,v,w,z);case Ts:return v=v.get(w.key===null?y:w.key)||null,c(b,v,w,z);case eu:return w=Pu(w),g(v,b,y,w,z)}if(Ms(w)||vs(w))return v=v.get(y)||null,d(b,v,w,z,null);if(typeof w.then=="function")return g(v,b,y,Pc(w),z);if(w.$$typeof===Zl)return g(v,b,y,Kc(b,w),z);Wc(b,w)}return null}function M(v,b,y,w){for(var z=null,R=null,O=b,C=b=0,F=null;O!==null&&C<y.length;C++){O.index>C?(F=O,O=null):F=O.sibling;var H=m(v,O,y[C],w);if(H===null){O===null&&(O=F);break}e&&O&&H.alternate===null&&t(v,O),b=i(H,b,C),R===null?z=H:R.sibling=H,R=H,O=F}if(C===y.length)return n(v,O),_e&&vi(v,C),z;if(O===null){for(;C<y.length;C++)O=h(v,y[C],w),O!==null&&(b=i(O,b,C),R===null?z=O:R.sibling=O,R=O);return _e&&vi(v,C),z}for(O=a(O);C<y.length;C++)F=g(O,v,C,y[C],w),F!==null&&(e&&(H=F.alternate,H!==null&&O.delete(H.key===null?C:H.key)),b=i(F,b,C),R===null?z=F:R.sibling=F,R=F);return e&&O.forEach(function(ve){return t(v,ve)}),_e&&vi(v,C),z}function A(v,b,y,w){if(y==null)throw Error(N(151));for(var z=null,R=null,O=b,C=b=0,F=null,H=y.next();O!==null&&!H.done;C++,H=y.next()){O.index>C?(F=O,O=null):F=O.sibling;var ve=m(v,O,H.value,w);if(ve===null){O===null&&(O=F);break}e&&O&&ve.alternate===null&&t(v,O),b=i(ve,b,C),R===null?z=ve:R.sibling=ve,R=ve,O=F}if(H.done)return n(v,O),_e&&vi(v,C),z;if(O===null){for(;!H.done;C++,H=y.next())H=h(v,H.value,w),H!==null&&(b=i(H,b,C),R===null?z=H:R.sibling=H,R=H);return _e&&vi(v,C),z}for(O=a(O);!H.done;C++,H=y.next())H=g(O,v,C,H.value,w),H!==null&&(e&&(F=H.alternate,F!==null&&O.delete(F.key===null?C:F.key)),b=i(H,b,C),R===null?z=H:R.sibling=H,R=H);return e&&O.forEach(function(pe){return t(v,pe)}),_e&&vi(v,C),z}function B(v,b,y,w){if(typeof y=="object"&&y!==null&&y.type===Jo&&y.key===null&&y.props.ref===void 0&&(y=y.props.children),typeof y=="object"&&y!==null){switch(y.$$typeof){case kc:e:{for(var z=y.key;b!==null;){if(b.key===z){if(z=y.type,z===Jo){if(b.tag===7){n(v,b.sibling),w=l(b,y.props.children),Ji(w,y),w.return=v,v=w;break e}}else if(b.elementType===z||typeof z=="object"&&z!==null&&z.$$typeof===eu&&Pu(z)===b.type){n(v,b.sibling),w=l(b,y.props),Ji(w,y),w.return=v,v=w;break e}n(v,b);break}else t(v,b);b=b.sibling}y.type===Jo?(w=eo(y.props.children,v.mode,w,y.key),Ji(w,y),w.return=v,v=w):(w=df(y.type,y.key,y.props,null,v.mode,w),Ji(w,y),w.return=v,v=w)}return u(v);case Ts:e:{for(z=y.key;b!==null;){if(b.key===z)if(b.tag===4&&b.stateNode.containerInfo===y.containerInfo&&b.stateNode.implementation===y.implementation){n(v,b.sibling),w=l(b,y.children||[]),w.return=v,v=w;break e}else{n(v,b);break}else t(v,b);b=b.sibling}w=Td(y,v.mode,w),w.return=v,v=w}return u(v);case eu:return y=Pu(y),B(v,b,y,w)}if(Ms(y))return M(v,b,y,w);if(vs(y)){if(z=vs(y),typeof z!="function")throw Error(N(150));return y=z.call(y),A(v,b,y,w)}if(typeof y.then=="function")return B(v,b,Pc(y),w);if(y.$$typeof===Zl)return B(v,b,Kc(v,y),w);Wc(v,y)}return typeof y=="string"&&y!==""||typeof y=="number"||typeof y=="bigint"?(y=""+y,b!==null&&b.tag===6?(n(v,b.sibling),w=l(b,y),w.return=v,v=w):(n(v,b),w=Ed(y,v.mode,w),w.return=v,v=w),u(v)):n(v,b)}return function(v,b,y,w){try{Ks=0;var z=B(v,b,y,w);return dr=null,z}catch(O){if(O===Lr||O===c0)throw O;var R=Ta(29,O,null,v.mode);return R.lanes=w,R.return=v,R}}}var ro=av(!0),lv=av(!1),tu=!1;function bm(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,lanes:0,hiddenCallbacks:null},callbacks:null}}function fh(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,callbacks:null})}function fu(e){return{lane:e,tag:0,payload:null,callback:null,next:null}}function du(e,t,n){var a=e.updateQueue;if(a===null)return null;if(a=a.shared,(We&2)!==0){var l=a.pending;return l===null?t.next=t:(t.next=l.next,l.next=t),a.pending=t,t=Lf(e),Pb(e,null,n),t}return r0(e,a,t,n),Lf(e)}function Ls(e,t,n){if(t=t.updateQueue,t!==null&&(t=t.shared,(n&4194048)!==0)){var a=t.lanes;a&=e.pendingLanes,n|=a,t.lanes=n,wb(e,n)}}function Rd(e,t){var n=e.updateQueue,a=e.alternate;if(a!==null&&(a=a.updateQueue,n===a)){var l=null,i=null;if(n=n.firstBaseUpdate,n!==null){do{var u={lane:n.lane,tag:n.tag,payload:n.payload,callback:null,next:null};i===null?l=i=u:i=i.next=u,n=n.next}while(n!==null);i===null?l=i=t:i=i.next=t}else l=i=t;n={baseState:a.baseState,firstBaseUpdate:l,lastBaseUpdate:i,shared:a.shared,callbacks:a.callbacks},e.updateQueue=n;return}e=n.lastBaseUpdate,e===null?n.firstBaseUpdate=t:e.next=t,n.lastBaseUpdate=t}var dh=!1;function Ns(){if(dh){var e=fr;if(e!==null)throw e}}function Bs(e,t,n,a){dh=!1;var l=e.updateQueue;tu=!1;var i=l.firstBaseUpdate,u=l.lastBaseUpdate,s=l.shared.pending;if(s!==null){l.shared.pending=null;var r=s,c=r.next;r.next=null,u===null?i=c:u.next=c,u=r;var d=e.alternate;d!==null&&(d=d.updateQueue,s=d.lastBaseUpdate,s!==u&&(s===null?d.firstBaseUpdate=c:s.next=c,d.lastBaseUpdate=r))}if(i!==null){var h=l.baseState;u=0,d=c=r=null,s=i;do{var m=s.lane&-536870913,g=m!==s.lane;if(g?(Fe&m)===m:(a&m)===m){m!==0&&m===oo&&(dh=!0),d!==null&&(d=d.next={lane:0,tag:s.tag,payload:s.payload,callback:null,next:null});e:{var M=e,A=s;m=t;var B=n;switch(A.tag){case 1:if(M=A.payload,typeof M=="function"){h=M.call(B,h,m);break e}h=M;break e;case 3:M.flags=M.flags&-65537|128;case 0:if(M=A.payload,m=typeof M=="function"?M.call(B,h,m):M,m==null)break e;h=mt({},h,m);break e;case 2:tu=!0}}m=s.callback,m!==null&&(e.flags|=64,g&&(e.flags|=8192),g=l.callbacks,g===null?l.callbacks=[m]:g.push(m))}else g={lane:m,tag:s.tag,payload:s.payload,callback:s.callback,next:null},d===null?(c=d=g,r=h):d=d.next=g,u|=m;if(s=s.next,s===null){if(s=l.shared.pending,s===null)break;g=s,s=g.next,g.next=null,l.lastBaseUpdate=g,l.shared.pending=null}}while(!0);d===null&&(r=h),l.baseState=r,l.firstBaseUpdate=c,l.lastBaseUpdate=d,i===null&&(l.shared.lanes=0),Eu|=u,e.lanes=u,e.memoizedState=h}}function iv(e,t){if(typeof e!="function")throw Error(N(191,e));e.call(t)}function uv(e,t){var n=e.callbacks;if(n!==null)for(e.callbacks=null,e=0;e<n.length;e++)iv(n[e],t)}var wu=ei(null),Hf=ei(0);function a1(e,t){e=Ai,St(Hf,e),St(wu,t),Ai=e|t.baseLanes}function hh(){St(Hf,Ai),St(wu,wu.current)}function vm(){Ai=Hf.current,Hn(wu),Hn(Hf)}var Xn=ei(null),Kn=null;function hu(e){var t=e.alternate;St(Fn,Fn.current&1),St(Xn,e),Kn===null&&(t===null||wu.current!==null||t.memoizedState!==null)&&(Kn=e)}function mh(e){St(Fn,Fn.current),St(Xn,e),Kn===null&&(Kn=e)}function ov(e){e.tag===22?(St(Fn,Fn.current),St(Xn,e),Kn===null&&(Kn=e)):mu()}function mu(){St(Fn,Fn.current),St(Xn,Xn.current)}function Xa(e){Hn(Xn),Kn===e&&(Kn=null),Hn(Fn)}var Fn=ei(0);function Ps(e,t){St(Xn,Xn.current),St(Fn,t)}function ym(e){Hn(Fn),Hn(Xn),Kn===e&&(Kn=null)}function Ff(e){for(var t=e;t!==null;){if(t.tag===13){var n=t.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||Kh(n)||Qm(n)))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!=="independent"){if((t.flags&128)!==0)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}var Ti=0,we=null,dt=null,It=null,kf=!1,hr=!1,so=!1,Xf=0,Ws=0,mr=null,XS=0;function Gt(){throw Error(N(321))}function xm(e,t){if(t===null)return!1;for(var n=0;n<t.length&&n<e.length;n++)if(!Ka(e[n],t[n]))return!1;return!0}function wm(e,t,n,a,l,i){return Ti=i,we=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,ge.H=e===null||e.memoizedState===null?Hv:Fv,so=!1,i=n(a,l),so=!1,hr&&(i=sv(t,n,a,l)),rv(e),i}function rv(e){ge.H=qf;var t=dt!==null&&dt.next!==null;if(Ti=0,It=dt=we=null,kf=!1,Ws=0,mr=null,t)throw Error(N(300));e===null||en||(e=e.dependencies,e!==null&&Uf(e)&&(en=!0))}function sv(e,t,n,a){we=e;var l=0;do{if(hr&&(mr=null),Ws=0,hr=!1,25<=l)throw Error(N(301));if(l+=1,It=dt=null,e.updateQueue!=null){var i=e.updateQueue;i.lastEffect=null,i.events=null,i.stores=null,i.memoCache!=null&&(i.memoCache.index=0)}ge.H=PS,i=t(n,a)}while(hr);return i}function qS(){var e=ge.H,t=e.useState()[0];return t=typeof t.then=="function"?fc(t):t,e=e.useState()[0],(dt!==null?dt.memoizedState:null)!==e&&(we.flags|=1024),t}function Sm(){var e=Xf!==0;return Xf=0,e}function Em(e,t,n){t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~n}function Tm(e){if(kf){for(e=e.memoizedState;e!==null;){var t=e.queue;t!==null&&(t.pending=null),e=e.next}kf=!1}Ti=0,It=dt=we=null,hr=!1,Ws=Xf=0,mr=null}function ra(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return It===null?we.memoizedState=It=e:It=It.next=e,It}function Zt(){if(dt===null){var e=we.alternate;e=e!==null?e.memoizedState:null}else e=dt.next;var t=It===null?we.memoizedState:It.next;if(t!==null)It=t,dt=e;else{if(e===null)throw we.alternate===null?Error(N(467)):Error(N(310));dt=e,e={memoizedState:dt.memoizedState,baseState:dt.baseState,baseQueue:dt.baseQueue,queue:dt.queue,next:null},It===null?we.memoizedState=It=e:It=It.next=e}return It}function f0(){return{lastEffect:null,events:null,stores:null,memoCache:null}}function fc(e){var t=Ws;return Ws+=1,mr===null&&(mr=[]),e=nv(mr,e,t),t=we,(It===null?t.memoizedState:It.next)===null&&(t=t.alternate,ge.H=t===null||t.memoizedState===null?Hv:Fv),e}function d0(e){if(e!==null&&typeof e=="object"){if(typeof e.then=="function")return fc(e);if(e.$$typeof===Ew)return;if(e.$$typeof===Zl)return Gn(e)}throw Error(N(438,String(e)))}function Mm(e){var t=null,n=we.updateQueue;if(n!==null&&(t=n.memoCache),t==null){var a=we.alternate;a!==null&&(a=a.updateQueue,a!==null&&(a=a.memoCache,a!=null&&(t={data:a.data.map(function(l){return l.slice()}),index:0})))}if(t==null&&(t={data:[],index:0}),n===null&&(n=f0(),we.updateQueue=n),n.memoCache=t,n=t.data[t.index],n===void 0)for(n=t.data[t.index]=Array(e),a=0;a<e;a++)n[a]=Sw;return t.index++,n}function Mi(e,t){return typeof t=="function"?t(e):t}function gf(e){var t=Zt();return Rm(t,dt,e)}function Rm(e,t,n){var a=e.queue;if(a===null)throw Error(N(311));a.lastRenderedReducer=n;var l=e.baseQueue,i=a.pending;if(i!==null){if(l!==null){var u=l.next;l.next=i.next,i.next=u}t.baseQueue=l=i,a.pending=null}if(i=e.baseState,l===null)e.memoizedState=i;else{t=l.next;var s=u=null,r=null,c=t,d=!1;do{var h=c.lane&-536870913;if(h!==c.lane?(Fe&h)===h:(Ti&h)===h){var m=c.revertLane;if(m===0)r!==null&&(r=r.next={lane:0,revertLane:0,gesture:null,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null}),h===oo&&(d=!0);else if((Ti&m)===m){c=c.next,m===oo&&(d=!0);continue}else h={lane:0,revertLane:c.revertLane,gesture:null,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null},r===null?(s=r=h,u=i):r=r.next=h,we.lanes|=m,Eu|=m;h=c.action,so&&n(i,h),i=c.hasEagerState?c.eagerState:n(i,h)}else m={lane:h,revertLane:c.revertLane,gesture:c.gesture,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null},r===null?(s=r=m,u=i):r=r.next=m,we.lanes|=h,Eu|=h;c=c.next}while(c!==null&&c!==t);if(r===null?u=i:r.next=s,!Ka(i,e.memoizedState)&&(en=!0,d&&(n=fr,n!==null)))throw n;e.memoizedState=i,e.baseState=u,e.baseQueue=r,a.lastRenderedState=i}return l===null&&(a.lanes=0),[e.memoizedState,a.dispatch]}function Ad(e){var t=Zt(),n=t.queue;if(n===null)throw Error(N(311));n.lastRenderedReducer=e;var a=n.dispatch,l=n.pending,i=t.memoizedState;if(l!==null){n.pending=null;var u=l=l.next;do i=e(i,u.action),u=u.next;while(u!==l);Ka(i,t.memoizedState)||(en=!0),t.memoizedState=i,t.baseQueue===null&&(t.baseState=i),n.lastRenderedState=i}return[i,a]}function cv(e,t,n){var a=we,l=Zt(),i=_e;if(i){if(n===void 0)throw Error(N(407));n=n()}else n=t();var u=!Ka((dt||l).memoizedState,n);if(u&&(l.memoizedState=n,en=!0),l=l.queue,Am(hv.bind(null,a,l,e),[e]),e=l.getSnapshot!==t||u||It!==null&&(It.memoizedState.tag&1)!==0,wr(e?9:8,{destroy:void 0},dv.bind(null,a,l,n,t),null),e){if(a.flags|=2048,ht===null)throw Error(N(349));i||(Ti&127)!==0||fv(a,t,n)}return n}function fv(e,t,n){e.flags|=16384,e={getSnapshot:t,value:n},t=we.updateQueue,t===null?(t=f0(),we.updateQueue=t,t.stores=[e]):(n=t.stores,n===null?t.stores=[e]:n.push(e))}function dv(e,t,n,a){t.value=n,t.getSnapshot=a,mv(t)&&gv(e)}function hv(e,t,n){return n(function(){mv(t)&&gv(e)})}function mv(e){var t=e.getSnapshot;e=e.value;try{var n=t();return!Ka(e,n)}catch{return!0}}function gv(e){var t=po(e,2);t!==null&&Ma(t,e,2)}function gh(e){var t=ra();if(typeof e=="function"){var n=e;if(e=n(),so){au(!0);try{n()}finally{au(!1)}}}return t.memoizedState=t.baseState=e,t.queue={pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mi,lastRenderedState:e},t}function pv(e,t,n,a){return e.baseState=n,Rm(e,dt,typeof a=="function"?a:Mi)}function YS(e,t,n,a,l){if(m0(e))throw Error(N(485));if(e=t.action,e!==null){var i={payload:l,action:e,next:null,isTransition:!0,status:"pending",value:null,reason:null,listeners:[],then:function(u){i.listeners.push(u)}};ge.T!==null?n(!0):i.isTransition=!1,a(i),n=t.pending,n===null?(i.next=t.pending=i,bv(t,i)):(i.next=n.next,t.pending=n.next=i)}}function bv(e,t){var n=t.action,a=t.payload,l=e.state;if(t.isTransition){var i=ge.T,u={};u.types=i!==null?i.types:null,ge.T=u;try{var s=n(l,a),r=ge.S;r!==null&&r(u,s),l1(e,t,s)}catch(c){ph(e,t,c)}finally{i!==null&&u.types!==null&&(i.types=u.types),ge.T=i}}else try{i=n(l,a),l1(e,t,i)}catch(c){ph(e,t,c)}}function l1(e,t,n){n!==null&&typeof n=="object"&&typeof n.then=="function"?n.then(function(a){i1(e,t,a)},function(a){return ph(e,t,a)}):i1(e,t,n)}function i1(e,t,n){t.status="fulfilled",t.value=n,vv(t),e.state=n,t=e.pending,t!==null&&(n=t.next,n===t?e.pending=null:(n=n.next,t.next=n,bv(e,n)))}function ph(e,t,n){var a=e.pending;if(e.pending=null,a!==null){a=a.next;do t.status="rejected",t.reason=n,vv(t),t=t.next;while(t!==a)}e.action=null}function vv(e){e=e.listeners;for(var t=0;t<e.length;t++)(0,e[t])()}function yv(e,t){return t}function u1(e,t){if(_e){var n=ht.formState;if(n!==null){e:{var a=we;if(_e){if(wt){t:{for(var l=wt,i=cl;l.nodeType!==8;){if(!i){l=null;break t}if(l=fl(l.nextSibling),l===null){l=null;break t}}i=l.data,l=i==="F!"||i==="F"?l:null}if(l){wt=fl(l.nextSibling),a=l.data==="F!";break e}}xu(a)}a=!1}a&&(t=n[0])}}return n=ra(),n.memoizedState=n.baseState=t,a={pending:null,lanes:0,dispatch:null,lastRenderedReducer:yv,lastRenderedState:t},n.queue=a,n=Bv.bind(null,we,a),a.dispatch=n,a=gh(!1),i=_m.bind(null,we,!1,a.queue),a=ra(),l={state:t,dispatch:null,action:e,pending:null},a.queue=l,n=YS.bind(null,we,l,i,n),l.dispatch=n,a.memoizedState=e,[t,n,!1]}function o1(e){var t=Zt();return xv(t,dt,e)}function xv(e,t,n){if(t=Rm(e,t,yv)[0],e=gf(Mi)[0],typeof t=="object"&&t!==null&&typeof t.then=="function")try{var a=fc(t)}catch(u){throw u===Lr?c0:u}else a=t;t=Zt();var l=t.queue,i=l.dispatch;return n!==t.memoizedState&&(we.flags|=2048,wr(9,{destroy:void 0},VS.bind(null,l,n),null)),[a,i,e]}function VS(e,t){e.action=t}function r1(e){var t=Zt(),n=dt;if(n!==null)return xv(t,n,e);Zt(),t=t.memoizedState,n=Zt();var a=n.queue.dispatch;return n.memoizedState=e,[t,a,!1]}function wr(e,t,n,a){return e={tag:e,create:n,deps:a,inst:t,next:null},t=we.updateQueue,t===null&&(t=f0(),we.updateQueue=t),n=t.lastEffect,n===null?t.lastEffect=e.next=e:(a=n.next,n.next=e,e.next=a,t.lastEffect=e),e}function wv(){return Zt().memoizedState}function pf(e,t,n,a){var l=ra();we.flags|=e,l.memoizedState=wr(1|t,{destroy:void 0},n,a===void 0?null:a)}function h0(e,t,n,a){var l=Zt();a=a===void 0?null:a;var i=l.memoizedState.inst;dt!==null&&a!==null&&xm(a,dt.memoizedState.deps)?l.memoizedState=wr(t,i,n,a):(we.flags|=e,l.memoizedState=wr(1|t,i,n,a))}function s1(e,t){pf(8390656,8,e,t)}function Am(e,t){h0(2048,8,e,t)}function jS(e){we.flags|=4;var t=we.updateQueue;if(t===null)t=f0(),we.updateQueue=t,t.events=[e];else{var n=t.events;n===null?t.events=[e]:n.push(e)}}function Sv(e){var t=Zt().memoizedState;return jS({ref:t,nextImpl:e}),function(){if((We&2)!==0)throw Error(N(440));return t.impl.apply(void 0,arguments)}}function Ev(e,t){return h0(4,2,e,t)}function Tv(e,t){return h0(4,4,e,t)}function Mv(e,t){if(typeof t=="function"){e=e();var n=t(e);return function(){typeof n=="function"?n():t(null)}}if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function Rv(e,t,n){n=n!=null?n.concat([e]):null,h0(4,4,Mv.bind(null,t,e),n)}function Cm(){}function Av(e,t){var n=Zt();t=t===void 0?null:t;var a=n.memoizedState;return t!==null&&xm(t,a[1])?a[0]:(n.memoizedState=[e,t],e)}function Cv(e,t){var n=Zt();t=t===void 0?null:t;var a=n.memoizedState;if(t!==null&&xm(t,a[1]))return a[0];if(a=e(),so){au(!0);try{e()}finally{au(!1)}}return n.memoizedState=[a,t],a}function zm(e,t,n){return n===void 0||(Ti&1073741824)!==0&&(Fe&261930)===0?e.memoizedState=t:(e.memoizedState=n,e=xy(),we.lanes|=e,Eu|=e,n)}function zv(e,t,n,a){return Ka(n,t)?n:wu.current!==null?(e=zm(e,n,a),Ka(e,t)||(en=!0),e):(Ti&106)===0||(Ti&1073741824)!==0&&(Fe&261930)===0?(en=!0,e.memoizedState=n):(e=xy(),we.lanes|=e,Eu|=e,t)}function Ov(e,t,n,a,l){var i=Je.p;Je.p=i!==0&&8>i?i:8;var u=ge.T,s={};s.types=u!==null?u.types:null,ge.T=s,_m(e,!1,t,n);try{var r=l(),c=ge.S;if(c!==null&&c(s,r),r!==null&&typeof r=="object"&&typeof r.then=="function"){var d=kS(r,a);Us(e,t,d,Za(e))}else Us(e,t,a,Za(e))}catch(h){Us(e,t,{then:function(){},status:"rejected",reason:h},Za())}finally{Je.p=i,u!==null&&s.types!==null&&(u.types=s.types),ge.T=u}}function QS(){}function bh(e,t,n,a){if(e.tag!==5)throw Error(N(476));var l=_v(e).queue;Ov(e,l,t,$u,n===null?QS:function(){return Dv(e),n(a)})}function _v(e){var t=e.memoizedState;if(t!==null)return t;t={memoizedState:$u,baseState:$u,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mi,lastRenderedState:$u},next:null};var n={};return t.next={memoizedState:n,baseState:n,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mi,lastRenderedState:n},next:null},e.memoizedState=t,e=e.alternate,e!==null&&(e.memoizedState=t),t}function Dv(e){var t=_v(e);t.next===null&&(t=e.alternate.memoizedState),Us(e,t.next.queue,{},Za())}function Om(){return Gn(Cr)}function Lv(){return Zt().memoizedState}function Nv(){return Zt().memoizedState}function ZS(e){for(var t=e.return;t!==null;){switch(t.tag){case 24:case 3:var n=Za();e=fu(n);var a=du(t,e,n);a!==null&&(Ma(a,t,n),Ls(a,t,n)),t={cache:mm()},e.payload=t;return}t=t.return}}function KS(e,t,n){var a=Za();n={lane:a,revertLane:0,gesture:null,action:n,hasEagerState:!1,eagerState:null,next:null},m0(e)?Uv(t,n):(n=fm(e,t,n,a),n!==null&&(Ma(n,e,a),Gv(n,t,a)))}function Bv(e,t,n){var a=Za();Us(e,t,n,a)}function Us(e,t,n,a){var l={lane:a,revertLane:0,gesture:null,action:n,hasEagerState:!1,eagerState:null,next:null};if(m0(e))Uv(t,l);else{var i=e.alternate;if(e.lanes===0&&(i===null||i.lanes===0)&&(i=t.lastRenderedReducer,i!==null))try{var u=t.lastRenderedState,s=i(u,n);if(l.hasEagerState=!0,l.eagerState=s,Ka(s,u))return r0(e,t,l,0),ht===null&&o0(),!1}catch{}if(n=fm(e,t,l,a),n!==null)return Ma(n,e,a),Gv(n,t,a),!0}return!1}function _m(e,t,n,a){if(a={lane:2,revertLane:qm(),gesture:null,action:a,hasEagerState:!1,eagerState:null,next:null},m0(e)){if(t)throw Error(N(479))}else t=fm(e,n,a,2),t!==null&&Ma(t,e,2)}function m0(e){var t=e.alternate;return e===we||t!==null&&t===we}function Uv(e,t){hr=kf=!0;var n=e.pending;n===null?t.next=t:(t.next=n.next,n.next=t),e.pending=t}function Gv(e,t,n){if((n&4194048)!==0){var a=t.lanes;a&=e.pendingLanes,n|=a,t.lanes=n,wb(e,n)}}var qf={readContext:Gn,use:d0,useCallback:Gt,useContext:Gt,useEffect:Gt,useImperativeHandle:Gt,useLayoutEffect:Gt,useInsertionEffect:Gt,useMemo:Gt,useReducer:Gt,useRef:Gt,useState:Gt,useDebugValue:Gt,useDeferredValue:Gt,useTransition:Gt,useSyncExternalStore:Gt,useId:Gt,useHostTransitionStatus:Gt,useFormState:Gt,useActionState:Gt,useOptimistic:Gt,useMemoCache:Gt,useCacheRefresh:Gt,useEffectEvent:Gt},Hv={readContext:Gn,use:d0,useCallback:function(e,t){return ra().memoizedState=[e,t===void 0?null:t],e},useContext:Gn,useEffect:s1,useImperativeHandle:function(e,t,n){n=n!=null?n.concat([e]):null,pf(4194308,4,Mv.bind(null,t,e),n)},useLayoutEffect:function(e,t){return pf(4194308,4,e,t)},useInsertionEffect:function(e,t){pf(4,2,e,t)},useMemo:function(e,t){var n=ra();t=t===void 0?null:t;var a=e();if(so){au(!0);try{e()}finally{au(!1)}}return n.memoizedState=[a,t],a},useReducer:function(e,t,n){var a=ra();if(n!==void 0){var l=n(t);if(so){au(!0);try{n(t)}finally{au(!1)}}}else l=t;return a.memoizedState=a.baseState=l,e={pending:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:l},a.queue=e,e=e.dispatch=KS.bind(null,we,e),[a.memoizedState,e]},useRef:function(e){var t=ra();return e={current:e},t.memoizedState=e},useState:function(e){e=gh(e);var t=e.queue,n=Bv.bind(null,we,t);return t.dispatch=n,[e.memoizedState,n]},useDebugValue:Cm,useDeferredValue:function(e,t){var n=ra();return zm(n,e,t)},useTransition:function(){var e=gh(!1);return e=Ov.bind(null,we,e.queue,!0,!1),ra().memoizedState=e,[!1,e]},useSyncExternalStore:function(e,t,n){var a=we,l=ra();if(_e){if(n===void 0)throw Error(N(407));n=n()}else{if(n=t(),ht===null)throw Error(N(349));(Fe&127)!==0||fv(a,t,n)}l.memoizedState=n;var i={value:n,getSnapshot:t};return l.queue=i,s1(hv.bind(null,a,i,e),[e]),a.flags|=2048,wr(9,{destroy:void 0},dv.bind(null,a,i,n,t),null),n},useId:function(){var e=ra(),t=ht.identifierPrefix;if(_e){var n=Wl,a=Pl;n=(a&~(1<<32-Qa(a)-1)).toString(32)+n,t="_"+t+"R_"+n,n=Xf++,0<n&&(t+="H"+n.toString(32)),t+="_"}else n=XS++,t="_"+t+"r_"+n.toString(32)+"_";return e.memoizedState=t},useHostTransitionStatus:Om,useFormState:u1,useActionState:u1,useOptimistic:function(e){var t=ra();t.memoizedState=t.baseState=e;var n={pending:null,lanes:0,dispatch:null,lastRenderedReducer:null,lastRenderedState:null};return t.queue=n,t=_m.bind(null,we,!0,n),n.dispatch=t,[e,t]},useMemoCache:Mm,useCacheRefresh:function(){return ra().memoizedState=ZS.bind(null,we)},useEffectEvent:function(e){var t=ra(),n={impl:e};return t.memoizedState=n,function(){if((We&2)!==0)throw Error(N(440));return n.impl.apply(void 0,arguments)}}},Fv={readContext:Gn,use:d0,useCallback:Av,useContext:Gn,useEffect:Am,useImperativeHandle:Rv,useInsertionEffect:Ev,useLayoutEffect:Tv,useMemo:Cv,useReducer:gf,useRef:wv,useState:function(){return gf(Mi)},useDebugValue:Cm,useDeferredValue:function(e,t){var n=Zt();return zv(n,dt.memoizedState,e,t)},useTransition:function(){var e=gf(Mi)[0],t=Zt().memoizedState;return[typeof e=="boolean"?e:fc(e),t]},useSyncExternalStore:cv,useId:Lv,useHostTransitionStatus:Om,useFormState:o1,useActionState:o1,useOptimistic:function(e,t){var n=Zt();return pv(n,dt,e,t)},useMemoCache:Mm,useCacheRefresh:Nv,useEffectEvent:Sv},PS={readContext:Gn,use:d0,useCallback:Av,useContext:Gn,useEffect:Am,useImperativeHandle:Rv,useInsertionEffect:Ev,useLayoutEffect:Tv,useMemo:Cv,useReducer:Ad,useRef:wv,useState:function(){return Ad(Mi)},useDebugValue:Cm,useDeferredValue:function(e,t){var n=Zt();return dt===null?zm(n,e,t):zv(n,dt.memoizedState,e,t)},useTransition:function(){var e=Ad(Mi)[0],t=Zt().memoizedState;return[typeof e=="boolean"?e:fc(e),t]},useSyncExternalStore:cv,useId:Lv,useHostTransitionStatus:Om,useFormState:r1,useActionState:r1,useOptimistic:function(e,t){var n=Zt();return dt!==null?pv(n,dt,e,t):(n.baseState=e,[e,n.queue.dispatch])},useMemoCache:Mm,useCacheRefresh:Nv,useEffectEvent:Sv};function Cd(e,t,n,a){t=e.memoizedState,n=n(a,t),n=n==null?t:mt({},t,n),e.memoizedState=n,e.lanes===0&&(e.updateQueue.baseState=n)}var vh={enqueueSetState:function(e,t,n){e=e._reactInternals;var a=Za(),l=fu(a);l.payload=t,n!=null&&(l.callback=n),t=du(e,l,a),t!==null&&(Ma(t,e,a),Ls(t,e,a))},enqueueReplaceState:function(e,t,n){e=e._reactInternals;var a=Za(),l=fu(a);l.tag=1,l.payload=t,n!=null&&(l.callback=n),t=du(e,l,a),t!==null&&(Ma(t,e,a),Ls(t,e,a))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var n=Za(),a=fu(n);a.tag=2,t!=null&&(a.callback=t),t=du(e,a,n),t!==null&&(Ma(t,e,n),Ls(t,e,n))}};function c1(e,t,n,a,l,i,u){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(a,i,u):t.prototype&&t.prototype.isPureReactComponent?!js(n,a)||!js(l,i):!0}function f1(e,t,n,a){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(n,a),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(n,a),t.state!==e&&vh.enqueueReplaceState(t,t.state,null)}function co(e,t){var n=t;if("ref"in t){n={};for(var a in t)a!=="ref"&&(n[a]=t[a])}if(e=e.defaultProps){n===t&&(n=mt({},n));for(var l in e)n[l]===void 0&&(n[l]=e[l])}return n}function kv(e){Df(e)}function Xv(e){console.error(e)}function qv(e){Df(e)}function Yf(e,t){try{var n=e.onUncaughtError;n(t.value,{componentStack:t.stack})}catch(a){setTimeout(function(){throw a})}}function d1(e,t,n){try{var a=e.onCaughtError;a(n.value,{componentStack:n.stack,errorBoundary:t.tag===1?t.stateNode:null})}catch(l){setTimeout(function(){throw l})}}function yh(e,t,n){return n=fu(n),n.tag=3,n.payload={element:null},n.callback=function(){Yf(e,t)},n}function Yv(e){return e=fu(e),e.tag=3,e}function Vv(e,t,n,a){var l=n.type.getDerivedStateFromError;if(typeof l=="function"){var i=a.value;e.payload=function(){return l(i)},e.callback=function(){d1(t,n,a)}}var u=n.stateNode;u!==null&&typeof u.componentDidCatch=="function"&&(e.callback=function(){d1(t,n,a),typeof l!="function"&&(gu===null?gu=new Set([this]):gu.add(this));var s=a.stack;this.componentDidCatch(a.value,{componentStack:s!==null?s:""})})}function WS(e,t,n,a,l){if(n.flags|=32768,a!==null&&typeof a=="object"&&typeof a.then=="function"){if(t=n.alternate,t!==null&&io(t,n,l,!0),n=Xn.current,n!==null){switch(n.tag){case 31:case 13:case 19:return Kn===null?Jf():n.alternate===null&&Ht===0&&(Ht=3),n.flags&=-257,n.flags|=65536,n.lanes=l,a===Gf?n.flags|=16384:(t=n.updateQueue,t===null?n.updateQueue=new Set([a]):t.add(a),Bd(e,a,l)),!1;case 22:return n.flags|=65536,a===Gf?n.flags|=16384:(t=n.updateQueue,t===null?(t={transitions:null,markerInstances:null,retryQueue:new Set([a])},n.updateQueue=t):(n=t.retryQueue,n===null?t.retryQueue=new Set([a]):n.add(a)),Bd(e,a,l)),!1}throw Error(N(435,n.tag))}return Bd(e,a,l),Jf(),!1}if(_e)return t=Xn.current,t!==null?((t.flags&65536)===0&&(t.flags|=256),t.flags|=65536,t.lanes=l,a!==oh&&(e=Error(N(422),{cause:a}),Zs(sl(e,n)))):(a!==oh&&(t=Error(N(423),{cause:a}),Zs(sl(t,n))),e=e.current.alternate,e.flags|=65536,l&=-l,e.lanes|=l,a=sl(a,n),l=yh(e.stateNode,a,l),Rd(e,l),Ht!==4&&(Ht=2)),!1;var i=Error(N(520),{cause:a});if(i=sl(i,n),ks===null?ks=[i]:ks.push(i),Ht!==4&&(Ht=2),t===null)return!0;a=sl(a,n),n=t;do{switch(n.tag){case 3:return n.flags|=65536,e=l&-l,n.lanes|=e,e=yh(n.stateNode,a,e),Rd(n,e),!1;case 1:if(t=n.type,i=n.stateNode,(n.flags&128)===0&&(typeof t.getDerivedStateFromError=="function"||i!==null&&typeof i.componentDidCatch=="function"&&(gu===null||!gu.has(i))))return n.flags|=65536,l&=-l,n.lanes|=l,l=Yv(l),Vv(l,e,n,a),Rd(n,l),!1;break;case 22:if(n.memoizedState!==null)return n.flags|=65536,!1}n=n.return}while(n!==null);return!1}var Dm=Error(N(461)),en=!1;function cn(e,t,n,a){t.child=e===null?lv(t,null,n,a):ro(t,e.child,n,a)}function h1(e,t,n,a,l){n=n.render;var i=t.ref;if("ref"in a){var u={};for(var s in a)s!=="ref"&&(u[s]=a[s])}else u=a;return uo(t),a=wm(e,t,n,u,i,l),s=Sm(),e!==null&&!en?(Em(e,t,l),Ri(e,t,l)):(_e&&s&&s0(t),t.flags|=1,cn(e,t,a,l),t.child)}function m1(e,t,n,a,l){if(e===null){var i=n.type;return typeof i=="function"&&!dm(i)&&i.defaultProps===void 0&&n.compare===null?(t.tag=15,t.type=i,jv(e,t,i,a,l)):(e=df(n.type,null,a,t,t.mode,l),e.ref=t.ref,e.return=t,t.child=e)}if(i=e.child,!Nm(e,l)){var u=i.memoizedProps;if(n=n.compare,n=n!==null?n:js,n(u,a)&&e.ref===t.ref)return Ri(e,t,l)}return t.flags|=1,e=xi(i,a),e.ref=t.ref,e.return=t,t.child=e}function jv(e,t,n,a,l){if(e!==null){var i=e.memoizedProps;if(js(i,a)&&e.ref===t.ref)if(en=!1,t.pendingProps=a=i,Nm(e,l))(e.flags&131072)!==0&&(en=!0);else return t.lanes=e.lanes,Ri(e,t,l)}return xh(e,t,n,a,l)}function Qv(e,t,n,a){var l=a.children,i=e!==null?e.memoizedState:null;if(e===null&&t.stateNode===null&&(t.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),a.mode==="hidden"){if((t.flags&128)!==0){if(i=i!==null?i.baseLanes|n:n,e!==null){for(a=t.child=e.child,l=0;a!==null;)l=l|a.lanes|a.childLanes,a=a.sibling;a=l&~i}else a=0,t.child=null;return g1(e,t,i,n,a)}if((n&536870912)!==0)t.memoizedState={baseLanes:0,cachePool:null},e!==null&&mf(t,i!==null?i.cachePool:null),i!==null?a1(t,i):hh(),ov(t);else return a=t.lanes=536870912,g1(e,t,i!==null?i.baseLanes|n:n,n,a)}else i!==null?(mf(t,i.cachePool),a1(t,i),mu(),t.memoizedState=null):(e!==null&&mf(t,null),hh(),mu());return cn(e,t,l,n),t.child}function Gs(e,t){return e!==null&&e.tag===22||t.stateNode!==null||(t.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),t.sibling}function g1(e,t,n,a,l){var i=gm();return i=i===null?null:{parent:$t._currentValue,pool:i},t.memoizedState={baseLanes:n,cachePool:i},e!==null&&mf(t,null),hh(),ov(t),e!==null&&io(e,t,a,!0),t.childLanes=l,null}function bf(e,t){return t=g0({mode:t.mode,children:t.children},e.mode),t.ref=e.ref,e.child=t,t.return=e,t}function p1(e,t,n){return ro(t,e.child,null,n),e=bf(t,t.pendingProps),e.flags|=2,Xa(t),t.memoizedState=null,e}function JS(e,t,n){var a=t.pendingProps,l=(t.flags&128)!==0;if(t.flags&=-129,e===null){if(_e){if(a.mode==="hidden")return e=bf(t,a),t.lanes=536870912,e.memoizedState={baseLanes:0,cachePool:null},Gs(null,e);if(mh(t),(e=wt)?(e=Qy(e,cl),e=e!==null&&e.data==="&"?e:null,e!==null&&(t.memoizedState={dehydrated:e,treeContext:yu!==null?{id:Pl,overflow:Wl}:null,retryLane:536870912,hydrationErrors:null},n=Jb(e),n.return=t,t.child=n,Rn=t,wt=null)):e=null,e===null)throw xu(t);return t.lanes=536870912,null}return bf(t,a)}var i=e.memoizedState;if(i!==null){var u=i.dehydrated;if(mh(t),l)if(t.flags&256)t.flags&=-257,t=p1(e,t,n);else if(t.memoizedState!==null)t.child=e.child,t.flags|=128,t=null;else throw Error(N(558));else if(en||io(e,t,n,!1),l=(n&e.childLanes)!==0,en||l){if(wu.current===null){if(a=ht,a!==null&&(u=Sb(a,n),u!==0&&u!==i.retryLane))throw i.retryLane=u,po(e,u),Ma(a,e,u),Dm;Jf()}t=p1(e,t,n)}else e=i.treeContext,wt=fl(u.nextSibling),Rn=t,_e=!0,cu=null,cl=!1,e!==null&&$b(t,e),t=bf(t,a),t.flags|=134221824;return t}return e=xi(e.child,{mode:a.mode,children:a.children}),e.ref=t.ref,t.child=e,e.return=t,e}function Zo(e,t){var n=t.ref;if(n===null)e!==null&&e.ref!==null&&(t.flags|=4194816);else{if(typeof n!="function"&&typeof n!="object")throw Error(N(284));(e===null||e.ref!==n)&&(t.flags|=4194816)}}function xh(e,t,n,a,l){return uo(t),n=wm(e,t,n,a,void 0,l),a=Sm(),e!==null&&!en?(Em(e,t,l),Ri(e,t,l)):(_e&&a&&s0(t),t.flags|=1,cn(e,t,n,l),t.child)}function b1(e,t,n,a,l,i){return uo(t),t.updateQueue=null,n=sv(t,a,n,l),rv(e),a=Sm(),e!==null&&!en?(Em(e,t,i),Ri(e,t,i)):(_e&&a&&s0(t),t.flags|=1,cn(e,t,n,i),t.child)}function v1(e,t,n,a,l){if(uo(t),t.stateNode===null){var i=lr,u=n.contextType;typeof u=="object"&&u!==null&&(i=Gn(u)),i=new n(a,i),t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,i.updater=vh,t.stateNode=i,i._reactInternals=t,i=t.stateNode,i.props=a,i.state=t.memoizedState,i.refs={},bm(t),u=n.contextType,i.context=typeof u=="object"&&u!==null?Gn(u):lr,i.state=t.memoizedState,u=n.getDerivedStateFromProps,typeof u=="function"&&(Cd(t,n,u,a),i.state=t.memoizedState),typeof n.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(u=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),u!==i.state&&vh.enqueueReplaceState(i,i.state,null),Bs(t,a,i,l),Ns(),i.state=t.memoizedState),typeof i.componentDidMount=="function"&&(t.flags|=4194308),a=!0}else if(e===null){i=t.stateNode;var s=t.memoizedProps,r=co(n,s);i.props=r;var c=i.context,d=n.contextType;u=lr,typeof d=="object"&&d!==null&&(u=Gn(d));var h=n.getDerivedStateFromProps;d=typeof h=="function"||typeof i.getSnapshotBeforeUpdate=="function",s=t.pendingProps!==s,d||typeof i.UNSAFE_componentWillReceiveProps!="function"&&typeof i.componentWillReceiveProps!="function"||(s||c!==u)&&f1(t,i,a,u),tu=!1;var m=t.memoizedState;i.state=m,Bs(t,a,i,l),Ns(),c=t.memoizedState,s||m!==c||tu?(typeof h=="function"&&(Cd(t,n,h,a),c=t.memoizedState),(r=tu||c1(t,n,r,a,m,c,u))?(d||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount()),typeof i.componentDidMount=="function"&&(t.flags|=4194308)):(typeof i.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=a,t.memoizedState=c),i.props=a,i.state=c,i.context=u,a=r):(typeof i.componentDidMount=="function"&&(t.flags|=4194308),a=!1)}else{i=t.stateNode,fh(e,t),u=t.memoizedProps,d=co(n,u),i.props=d,h=t.pendingProps,m=i.context,c=n.contextType,r=lr,typeof c=="object"&&c!==null&&(r=Gn(c)),s=n.getDerivedStateFromProps,(c=typeof s=="function"||typeof i.getSnapshotBeforeUpdate=="function")||typeof i.UNSAFE_componentWillReceiveProps!="function"&&typeof i.componentWillReceiveProps!="function"||(u!==h||m!==r)&&f1(t,i,a,r),tu=!1,m=t.memoizedState,i.state=m,Bs(t,a,i,l),Ns();var g=t.memoizedState;u!==h||m!==g||tu||e!==null&&e.dependencies!==null&&Uf(e.dependencies)?(typeof s=="function"&&(Cd(t,n,s,a),g=t.memoizedState),(d=tu||c1(t,n,d,a,m,g,r)||e!==null&&e.dependencies!==null&&Uf(e.dependencies))?(c||typeof i.UNSAFE_componentWillUpdate!="function"&&typeof i.componentWillUpdate!="function"||(typeof i.componentWillUpdate=="function"&&i.componentWillUpdate(a,g,r),typeof i.UNSAFE_componentWillUpdate=="function"&&i.UNSAFE_componentWillUpdate(a,g,r)),typeof i.componentDidUpdate=="function"&&(t.flags|=4),typeof i.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof i.componentDidUpdate!="function"||u===e.memoizedProps&&m===e.memoizedState||(t.flags|=4),typeof i.getSnapshotBeforeUpdate!="function"||u===e.memoizedProps&&m===e.memoizedState||(t.flags|=1024),t.memoizedProps=a,t.memoizedState=g),i.props=a,i.state=g,i.context=r,a=d):(typeof i.componentDidUpdate!="function"||u===e.memoizedProps&&m===e.memoizedState||(t.flags|=4),typeof i.getSnapshotBeforeUpdate!="function"||u===e.memoizedProps&&m===e.memoizedState||(t.flags|=1024),a=!1)}return i=a,Zo(e,t),a=(t.flags&128)!==0,i||a?(i=t.stateNode,n=a&&typeof n.getDerivedStateFromError!="function"?null:i.render(),t.flags|=1,e!==null&&a?(t.child=ro(t,e.child,null,l),t.child=ro(t,null,n,l)):cn(e,t,n,l),t.memoizedState=i.state,e=t.child):e=Ri(e,t,l),e}function y1(e,t,n,a){return lo(),t.flags|=256,cn(e,t,n,a),t.child}var wh={dehydrated:null,treeContext:null,retryLane:0,hydrationErrors:null};function Sh(e){return{baseLanes:e,cachePool:tv()}}function Eh(e,t,n){return e=e!==null?e.childLanes&~n:0,t&&(e|=Ya),e}function Zv(e,t,n){var a=t.pendingProps,l=!1,i=(t.flags&128)!==0,u;if((u=i)||(u=e!==null&&e.memoizedState===null?!1:(Fn.current&2)!==0),u&&(l=!0,t.flags&=-129),u=(t.flags&32)!==0,t.flags&=-33,e===null){if(_e){if(l?hu(t):mu(),(e=wt)?(e=Qy(e,cl),e=e!==null&&e.data!=="&"?e:null,e!==null&&(t.memoizedState={dehydrated:e,treeContext:yu!==null?{id:Pl,overflow:Wl}:null,retryLane:536870912,hydrationErrors:null},n=Jb(e),n.return=t,t.child=n,Rn=t,wt=null)):e=null,e===null)throw xu(t);return Qm(e)?t.lanes=32:t.lanes=536870912,null}return i=a.children,a=a.fallback,l?(mu(),l=t.mode,i=g0({mode:"hidden",children:i},l),a=eo(a,l,n,null),i.return=t,a.return=t,i.sibling=a,t.child=i,a=t.child,a.memoizedState=Sh(n),a.childLanes=Eh(e,u,n),t.memoizedState=wh,Gs(null,a)):(hu(t),Lm(t,i))}var s=e.memoizedState;if(s!==null){var r=s.dehydrated;if(r!==null)return IS(e,t,i,u,a,r,s,n)}return l?(mu(),l=a.fallback,i=t.mode,s=e.child,r=s.sibling,a=xi(s,{mode:"hidden",children:a.children}),a.subtreeFlags=s.subtreeFlags&1206910976,r!==null?l=xi(r,l):(l=eo(l,i,n,null),l.flags|=2),l.return=t,a.return=t,a.sibling=l,t.child=a,Gs(null,a),a=t.child,l=e.child.memoizedState,l===null?l=Sh(n):(i=l.cachePool,i!==null?(s=$t._currentValue,i=i.parent!==s?{parent:s,pool:s}:i):i=tv(),l={baseLanes:l.baseLanes|n,cachePool:i}),a.memoizedState=l,a.childLanes=Eh(e,u,n),t.memoizedState=wh,Gs(e.child,a)):(hu(t),n=e.child,e=n.sibling,n=xi(n,{mode:"visible",children:a.children}),n.return=t,n.sibling=null,e!==null&&(u=t.deletions,u===null?(t.deletions=[e],t.flags|=16):u.push(e)),t.child=n,t.memoizedState=null,n)}function Lm(e,t){return t=g0({mode:"visible",children:t},e.mode),t.return=e,e.child=t}function g0(e,t){return e=Ta(22,e,null,t),e.lanes=0,e}function Jc(e,t,n){return ro(t,e.child,null,n),e=Lm(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function IS(e,t,n,a,l,i,u,s){if(n)return t.flags&256?(hu(t),t.flags&=-257,Jc(e,t,s)):t.memoizedState!==null?(mu(),t.child=e.child,t.flags|=128,null):(mu(),i=l.fallback,u=t.mode,l=g0({mode:"visible",children:l.children},u),i=eo(i,u,s,null),i.flags|=2,l.return=t,i.return=t,l.sibling=i,t.child=l,ro(t,e.child,null,s),l=t.child,l.memoizedState=Sh(s),l.childLanes=Eh(e,a,s),t.memoizedState=wh,Gs(null,l));if(hu(t),Qm(i)){if(a=i.nextSibling&&i.nextSibling.dataset,a)var r=a.dgst;return a=r,a!==""&&(l=Error(N(419)),l.stack="",l.digest=a,Zs({value:l,source:null,stack:null})),Jc(e,t,s)}if(en||io(e,t,s,!1),a=(s&e.childLanes)!==0,en||a){if(wu.current!==null)return Jc(e,t,s);if(a=ht,a!==null&&(l=Sb(a,s),l!==0&&l!==u.retryLane))throw u.retryLane=l,po(e,l),Ma(a,e,l),Dm;return Kh(i)||Jf(),Jc(e,t,s)}return Kh(i)?(t.flags|=192,t.child=e.child,null):(e=u.treeContext,wt=fl(i.nextSibling),Rn=t,_e=!0,cu=null,cl=!1,e!==null&&$b(t,e),t=Lm(t,l.children),t.flags|=134221824,t)}function x1(e,t,n){e.lanes|=t;var a=e.alternate;a!==null&&(a.lanes|=t),hf(e.return,t,n)}function w1(e){for(var t=null;e!==null;){var n=e.alternate;n!==null&&Ff(n)===null&&(t=e),e=e.sibling}return t}function Ic(e,t,n,a,l,i){var u=e.memoizedState;u===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:a,tail:n,tailMode:l,treeForkCount:i}:(u.isBackwards=t,u.rendering=null,u.renderingStartTime=0,u.last=a,u.tail=n,u.tailMode=l,u.treeForkCount=i)}function zd(e){var t=e.child;for(e.child=null;t!==null;){var n=t.sibling;t.sibling=e.child,e.child=t,t=n}}function Th(e,t,n){var a=t.pendingProps,l=a.revealOrder,i=a.tail;a=a.children;var u=Fn.current;if(t.flags&128)return Ps(t,u),null;var s=(u&2)!==0;if(s?(u=u&1|2,t.flags|=128):u&=1,Ps(t,u),l==="backwards"&&e!==null?(zd(e),cn(e,t,a,n),zd(e)):cn(e,t,a,n),a=_e?Qs:0,!s&&e!==null&&(e.flags&128)!==0)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&x1(e,n,t);else if(e.tag===19)x1(e,n,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}switch(l){case"backwards":n=w1(t.child),n===null?(l=t.child,t.child=null):(l=n.sibling,n.sibling=null,zd(t)),Ic(t,!0,l,null,i,a);break;case"unstable_legacy-backwards":for(n=null,l=t.child,t.child=null;l!==null;){if(e=l.alternate,e!==null&&Ff(e)===null){t.child=l;break}e=l.sibling,l.sibling=n,n=l,l=e}Ic(t,!0,n,null,i,a);break;case"together":Ic(t,!1,null,null,void 0,a);break;case"independent":t.memoizedState=null;break;default:n=w1(t.child),n===null?(l=t.child,t.child=null):(l=n.sibling,n.sibling=null),Ic(t,!1,l,n,i,a)}return t.child}function S1(e,t,n){var a=t.pendingProps;return iu(t,t.type,a.value),cn(e,t,a.children,n),t.child}function Ri(e,t,n){if(e!==null&&(t.dependencies=e.dependencies),Eu|=t.lanes,(n&t.childLanes)===0)if(e!==null){if(io(e,t,n,!1),(n&t.childLanes)===0)return null}else return null;if(e!==null&&t.child!==e.child)throw Error(N(153));if(t.child!==null){for(e=t.child,n=xi(e,e.pendingProps),t.child=n,n.return=t;e.sibling!==null;)e=e.sibling,n=n.sibling=xi(e,e.pendingProps),n.return=t;n.sibling=null}return t.child}function Nm(e,t){return(e.lanes&t)!==0?!0:(e=e.dependencies,!!(e!==null&&Uf(e)))}function $S(e,t,n){switch(t.tag){case 3:Cf(t,t.stateNode.containerInfo),iu(t,$t,e.memoizedState.cache),lo();break;case 27:case 5:Jd(t);break;case 4:Cf(t,t.stateNode.containerInfo);break;case 10:iu(t,t.type,t.memoizedProps.value);break;case 31:if(t.memoizedState!==null)return t.flags|=128,mh(t),null;break;case 13:var a=t.memoizedState;if(a!==null){if(a.dehydrated!==null)return hu(t),t.flags|=128,null;a=io(e,t,n,!1);var l=t.child.childLanes;return a||(n&l)!==0?Zv(e,t,n):(hu(t),e=Ri(e,t,n),e!==null?e.sibling:null)}hu(t);break;case 19:if(t.flags&128)return Th(e,t,n);if(l=(e.flags&128)!==0,a=(n&t.childLanes)!==0,a||(io(e,t,n,!1),a=(n&t.childLanes)!==0),l){if(a)return Th(e,t,n);t.flags|=128}if(l=t.memoizedState,l!==null&&(l.rendering=null,l.tail=null,l.lastEffect=null),Ps(t,Fn.current),a)break;return null;case 22:return t.lanes=0,Qv(e,t,n,t.pendingProps);case 24:iu(t,$t,e.memoizedState.cache)}return Ri(e,t,n)}function Kv(e,t,n){if(e!==null)if(e.memoizedProps!==t.pendingProps)en=!0;else{if(!Nm(e,n)&&(t.flags&128)===0)return en=!1,$S(e,t,n);en=(e.flags&131072)!==0}else en=!1,_e&&(t.flags&1048576)!==0&&Ib(t,Qs,t.index);switch(t.lanes=0,t.tag){case 16:e:{var a=t.pendingProps;if(e=Pu(t.elementType),t.type=e,typeof e=="function")dm(e)?(a=co(e,a),t.tag=1,t=v1(null,t,e,a,n)):(t.tag=0,t=xh(null,t,e,a,n));else{if(e!=null){var l=e.$$typeof;if(l===$h){t.tag=11,t=h1(null,t,e,a,n);break e}else if(l===em){t.tag=14,t=m1(null,t,e,a,n);break e}else if(l===Zl){t.tag=10,t.type=e,t=S1(null,t,n);break e}}throw t=Pd(e)||e,Error(N(306,t,""))}}return t;case 0:return xh(e,t,t.type,t.pendingProps,n);case 1:return a=t.type,l=co(a,t.pendingProps),v1(e,t,a,l,n);case 3:e:{if(Cf(t,t.stateNode.containerInfo),e===null)throw Error(N(387));a=t.pendingProps;var i=t.memoizedState;l=i.element,fh(e,t),Bs(t,a,null,n);var u=t.memoizedState;if(a=u.cache,iu(t,$t,a),a!==i.cache&&sh(t,[$t],n,!0),Ns(),a=u.element,i.isDehydrated)if(i={element:a,isDehydrated:!1,cache:u.cache},t.updateQueue.baseState=i,t.memoizedState=i,t.flags&256){t=y1(e,t,a,n);break e}else if(a!==l){l=sl(Error(N(424)),t),Zs(l),t=y1(e,t,a,n);break e}else for(e=t.stateNode.containerInfo,e.nodeType===9?e=e.body:e=e.nodeName==="HTML"?e.ownerDocument.body:e,wt=fl(e.firstChild),Rn=t,_e=!0,cu=null,cl=!0,n=lv(t,null,a,n),t.child=n;n;)n.flags=n.flags&-3|134221824,n=n.sibling;else{if(lo(),a===l){t=Ri(e,t,n);break e}cn(e,t,a,n)}t=t.child}return t;case 26:return Zo(e,t),e===null?(n=P1(t.type,null,t.pendingProps,null))?t.memoizedState=n:_e||(t.stateNode=Gy(t.type,t.pendingProps,su.current,t)):t.memoizedState=P1(t.type,e.memoizedProps,t.pendingProps,e.memoizedState),null;case 27:return Jd(t),e===null&&_e&&(a=t.stateNode=Zy(t.type,t.pendingProps,su.current),Rn=t,cl=!0,l=wt,Mu(t.type)?(Ph=l,wt=fl(a.firstChild)):wt=l),cn(e,t,t.pendingProps.children,n),Zo(e,t),e===null&&(t.flags|=4194304),t.child;case 5:return e===null&&_e&&((l=a=wt)&&(a=jE(a,t.type,t.pendingProps,cl),a!==null?(t.stateNode=a,Rn=t,wt=fl(a.firstChild),cl=!1,l=!0):l=!1),l||xu(t)),Jd(t),l=t.type,i=t.pendingProps,u=e!==null?e.memoizedProps:null,a=i.children,jh(l,i)?a=null:u!==null&&jh(l,u)&&(t.flags|=32),t.memoizedState!==null&&(l=wm(e,t,qS,null,null,n),Cr._currentValue=l),Zo(e,t),cn(e,t,a,n),t.child;case 6:return e===null&&_e&&((e=n=wt)&&(n=QE(n,t.pendingProps,cl),n!==null?(t.stateNode=n,Rn=t,wt=null,e=!0):e=!1),e||xu(t)),null;case 13:return Zv(e,t,n);case 4:return Cf(t,t.stateNode.containerInfo),a=t.pendingProps,e===null?t.child=ro(t,null,a,n):cn(e,t,a,n),t.child;case 11:return h1(e,t,t.type,t.pendingProps,n);case 7:return a=t.pendingProps,Zo(e,t),cn(e,t,a,n),t.child;case 8:return cn(e,t,t.pendingProps.children,n),t.child;case 12:return cn(e,t,t.pendingProps.children,n),t.child;case 10:return S1(e,t,n);case 9:return l=t.type._context,a=t.pendingProps.children,uo(t),l=Gn(l),a=a(l),t.flags|=1,cn(e,t,a,n),t.child;case 14:return m1(e,t,t.type,t.pendingProps,n);case 15:return jv(e,t,t.type,t.pendingProps,n);case 19:return Th(e,t,n);case 31:return JS(e,t,n);case 22:return Qv(e,t,n,t.pendingProps);case 24:return uo(t),a=Gn($t),e===null?(l=gm(),l===null&&(l=ht,i=mm(),l.pooledCache=i,i.refCount++,i!==null&&(l.pooledCacheLanes|=n),l=i),t.memoizedState={parent:a,cache:l},bm(t),iu(t,$t,l)):((e.lanes&n)!==0&&(fh(e,t),Bs(t,null,null,n),Ns()),l=e.memoizedState,i=t.memoizedState,l.parent!==a?(l={parent:a,cache:a},t.memoizedState=l,t.lanes===0&&(t.memoizedState=t.updateQueue.baseState=l),iu(t,$t,a)):(a=i.cache,iu(t,$t,a),a!==l.cache&&sh(t,[$t],n,!0))),cn(e,t,t.pendingProps.children,n),t.child;case 30:return t.stateNode===null&&(t.stateNode={autoName:null,paired:null,clones:null,ref:null}),a=t.pendingProps,a.name!=null&&a.name!=="auto"?t.flags|=e===null?18882560:18874368:_e&&s0(t),e!==null&&e.memoizedProps.name!==a.name?t.flags|=4194816:Zo(e,t),cn(e,t,a.children,n),t.child;case 29:throw t.pendingProps}throw Error(N(156,t.tag))}function bi(e){e.flags|=4}function Od(e,t,n,a,l){var i;if((i=(e.mode&32)!==0)&&(i=n===null?I1(t,a):I1(t,a)&&(a.src!==n.src||a.srcSet!==n.srcSet)),i){if(e.flags|=16777216,(l&335544128)===l)if(e.stateNode.complete)e.flags|=8192;else if(Ey())e.flags|=8192;else throw no=Gf,pm}else e.flags&=-16777217}function E1(e,t){if(t.type!=="stylesheet"||(t.state.loading&4)!==0)e.flags&=-16777217;else if(e.flags|=16777216,!Jy(t))if(Ey())e.flags|=8192;else throw no=Gf,pm}function $c(e,t){t!==null&&(e.flags|=4),e.flags&16384&&(t=e.tag!==22?yb():536870912,e.lanes|=t,Sr|=t)}function xs(e,t){if(!_e)switch(e.tailMode){case"visible":break;case"collapsed":for(var n=e.tail,a=null;n!==null;)n.alternate!==null&&(a=n),n=n.sibling;a===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:a.sibling=null;break;default:for(t=e.tail,n=null;t!==null;)t.alternate!==null&&(n=t),t=t.sibling;n===null?e.tail=null:n.sibling=null}}function xt(e){var t=e.alternate!==null&&e.alternate.child===e.child,n=0,a=0;if(t)for(var l=e.child;l!==null;)n|=l.lanes|l.childLanes,a|=l.subtreeFlags&1206910976,a|=l.flags&1206910976,l.return=e,l=l.sibling;else for(l=e.child;l!==null;)n|=l.lanes|l.childLanes,a|=l.subtreeFlags,a|=l.flags,l.return=e,l=l.sibling;return e.subtreeFlags|=a,e.childLanes=n,t}function eE(e,t,n){var a=t.pendingProps;switch(hm(t),t.tag){case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return xt(t),null;case 1:return xt(t),null;case 3:return n=t.stateNode,a=null,e!==null&&(a=e.memoizedState.cache),t.memoizedState.cache!==a&&(t.flags|=2048),wi($t),vr(),n.pendingContext&&(n.context=n.pendingContext,n.pendingContext=null),(e===null||e.child===null)&&(jo(t)?bi(t):e===null||e.memoizedState.isDehydrated&&(t.flags&256)===0||(t.flags|=1024,Md())),xt(t),null;case 26:var l=t.type,i=t.memoizedState;return e===null?(bi(t),i!==null?(xt(t),E1(t,i)):(xt(t),Od(t,l,null,a,n))):i?i!==e.memoizedState?(bi(t),xt(t),E1(t,i)):(xt(t),t.flags&=-16777217):(e=e.memoizedProps,e!==a&&bi(t),xt(t),Od(t,l,e,a,n)),null;case 27:if(zf(t),n=su.current,l=t.type,e!==null&&t.stateNode!=null)e.memoizedProps!==a&&bi(t);else{if(!a){if(t.stateNode===null)throw Error(N(166));return xt(t),t.subtreeFlags&=-33554433,null}e=Jl.current,jo(t)?Wp(t,e):(e=Zy(l,a,n),t.stateNode=e,bi(t))}return xt(t),t.subtreeFlags&=-33554433,null;case 5:if(zf(t),l=t.type,e!==null&&t.stateNode!=null)e.memoizedProps!==a&&bi(t);else{if(!a){if(t.stateNode===null)throw Error(N(166));return xt(t),t.subtreeFlags&=-33554433,null}if(i=Jl.current,jo(t))Wp(t,i);else{var u=$s(su.current);switch(i){case 1:i=u.createElementNS("http://www.w3.org/2000/svg",l);break;case 2:i=u.createElementNS("http://www.w3.org/1998/Math/MathML",l);break;default:switch(l){case"svg":i=u.createElementNS("http://www.w3.org/2000/svg",l);break;case"math":i=u.createElementNS("http://www.w3.org/1998/Math/MathML",l);break;case"script":i=u.createElement("div"),i.innerHTML="<script><\/script>",i=i.removeChild(i.firstChild);break;case"select":i=typeof a.is=="string"?u.createElement("select",{is:a.is}):u.createElement("select"),a.multiple?i.multiple=!0:a.size&&(i.size=a.size);break;default:i=typeof a.is=="string"?u.createElement(l,{is:a.is}):u.createElement(l)}}i[Un]=t,i[Aa]=a;e:for(u=t.child;u!==null;){if(u.tag===5||u.tag===6)i.appendChild(u.stateNode);else if(u.tag!==4&&u.tag!==27&&u.child!==null){u.child.return=u,u=u.child;continue}if(u===t)break e;for(;u.sibling===null;){if(u.return===null||u.return===t)break e;u=u.return}u.sibling.return=u.return,u=u.sibling}t.stateNode=i;e:switch(kn(i,l,a),l){case"button":case"input":case"select":case"textarea":a=!!a.autoFocus;break e;case"img":a=!0;break e;default:a=!1}a&&bi(t)}}return xt(t),t.subtreeFlags&=-33554433,Od(t,t.type,e===null?null:e.memoizedProps,t.pendingProps,n),null;case 6:if(e&&t.stateNode!=null)e.memoizedProps!==a&&bi(t);else{if(typeof a!="string"&&t.stateNode===null)throw Error(N(166));if(e=su.current,jo(t)){if(e=t.stateNode,n=t.memoizedProps,a=null,l=Rn,l!==null)switch(l.tag){case 27:case 5:a=l.memoizedProps}e[Un]=t,e=!!(e.nodeValue===n||a!==null&&a.suppressHydrationWarning===!0||By(e.nodeValue,n)),e||xu(t,!0)}else e=$s(e).createTextNode(a),e[Un]=t,t.stateNode=e}return xt(t),null;case 31:if(n=t.memoizedState,e===null||e.memoizedState!==null){if(a=jo(t),n!==null){if(e===null){if(!a)throw Error(N(318));if(e=t.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(N(557));e[Un]=t}else lo(),(t.flags&128)===0&&(t.memoizedState=null),t.flags|=4;xt(t),e=!1}else n=Md(),e!==null&&e.memoizedState!==null&&(e.memoizedState.hydrationErrors=n),e=!0;if(!e)return t.flags&256?(Xa(t),t):(Xa(t),null);if((t.flags&128)!==0)throw Error(N(558))}return xt(t),null;case 13:if(a=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(l=jo(t),a!==null&&a.dehydrated!==null){if(e===null){if(!l)throw Error(N(318));if(l=t.memoizedState,l=l!==null?l.dehydrated:null,!l)throw Error(N(317));l[Un]=t}else lo(),(t.flags&128)===0&&(t.memoizedState=null),t.flags|=4;xt(t),l=!1}else l=Md(),e!==null&&e.memoizedState!==null&&(e.memoizedState.hydrationErrors=l),l=!0;if(!l)return t.flags&256?(Xa(t),t):(Xa(t),null)}return Xa(t),(t.flags&128)!==0?(t.lanes=n,t):(n=a!==null,e=e!==null&&e.memoizedState!==null,n&&(a=t.child,l=null,a.alternate!==null&&a.alternate.memoizedState!==null&&a.alternate.memoizedState.cachePool!==null&&(l=a.alternate.memoizedState.cachePool.pool),i=null,a.memoizedState!==null&&a.memoizedState.cachePool!==null&&(i=a.memoizedState.cachePool.pool),i!==l&&(a.flags|=2048)),n!==e&&n&&(t.child.flags|=8192),$c(t,t.updateQueue),xt(t),null);case 4:return vr(),e===null&&Ym(t.stateNode.containerInfo),t.flags|=67108864,xt(t),null;case 10:return wi(t.type),xt(t),null;case 19:if(ym(t),a=t.memoizedState,a===null)return xt(t),null;if(l=(t.flags&128)!==0,i=a.rendering,i===null)if(l)xs(a,!1);else{if(Ht!==0||e!==null&&(e.flags&128)!==0)for(e=t.child;e!==null;){if(i=Ff(e),i!==null){for(t.flags|=128,xs(a,!1),e=i.updateQueue,t.updateQueue=e,$c(t,e),t.subtreeFlags=0,e=n,n=t.child;n!==null;)Wb(n,e),n=n.sibling;return Ps(t,Fn.current&1|2),_e&&vi(t,a.treeForkCount),t.child}e=e.sibling}a.tail!==null&&Va()>Pf&&(t.flags|=128,l=!0,xs(a,!1),t.lanes=4194304)}else{if(!l)if(e=Ff(i),e!==null){if(t.flags|=128,l=!0,e=e.updateQueue,t.updateQueue=e,$c(t,e),xs(a,!0),a.tail===null&&a.tailMode!=="collapsed"&&a.tailMode!=="visible"&&!i.alternate&&!_e)return xt(t),null}else 2*Va()-a.renderingStartTime>Pf&&n!==536870912&&(t.flags|=128,l=!0,xs(a,!1),t.lanes=4194304);a.isBackwards?(i.sibling=t.child,t.child=i):(e=a.last,e!==null?e.sibling=i:t.child=i,a.last=i)}if(a.tail!==null){e=a.tail;e:{for(n=e;n!==null;){if(n.alternate!==null){n=!1;break e}n=n.sibling}n=!0}return a.rendering=e,a.tail=e.sibling,a.renderingStartTime=Va(),e.sibling=null,i=Fn.current,i=l?i&1|2:i&1,a.tailMode==="visible"||a.tailMode==="collapsed"||!n||_e?Ps(t,i):(n=i,St(Xn,t),St(Fn,n),Kn===null&&(Kn=t)),_e&&vi(t,a.treeForkCount),e}return xt(t),null;case 22:case 23:return Xa(t),vm(),a=t.memoizedState!==null,e!==null?e.memoizedState!==null!==a&&(t.flags|=8192):a&&(t.flags|=8192),a?(n&536870912)!==0&&(t.flags&128)===0&&(xt(t),t.subtreeFlags&6&&(t.flags|=8192)):xt(t),n=t.updateQueue,n!==null&&$c(t,n.retryQueue),n=null,e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(n=e.memoizedState.cachePool.pool),a=null,t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(a=t.memoizedState.cachePool.pool),a!==n&&(t.flags|=2048),e!==null&&Hn(to),null;case 24:return n=null,e!==null&&(n=e.memoizedState.cache),t.memoizedState.cache!==n&&(t.flags|=2048),wi($t),xt(t),null;case 25:return null;case 30:return t.flags|=33554432,xt(t),null}throw Error(N(156,t.tag))}function tE(e,t){switch(hm(t),t.tag){case 1:return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return wi($t),vr(),e=t.flags,(e&65536)!==0&&(e&128)===0?(t.flags=e&-65537|128,t):null;case 26:case 27:case 5:return zf(t),null;case 31:if(t.memoizedState!==null){if(Xa(t),t.alternate===null)throw Error(N(340));lo()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 13:if(Xa(t),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(N(340));lo()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return ym(t),e=t.flags,e&65536?(t.flags=e&-65537|128,e=t.memoizedState,e!==null&&(e.rendering=null,e.tail=null),t.flags|=4,t):null;case 4:return vr(),null;case 10:return wi(t.type),null;case 22:case 23:return Xa(t),vm(),e!==null&&Hn(to),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 24:return wi($t),null;case 25:return null;default:return null}}function Pv(e,t){switch(hm(t),t.tag){case 3:wi($t),vr();break;case 26:case 27:case 5:zf(t);break;case 4:vr();break;case 31:t.memoizedState!==null&&Xa(t);break;case 13:Xa(t);break;case 19:ym(t);break;case 10:wi(t.type);break;case 22:case 23:Xa(t),vm(),e!==null&&Hn(to);break;case 24:wi($t)}}function dc(e,t){try{var n=t.updateQueue,a=n!==null?n.lastEffect:null;if(a!==null){var l=a.next;n=l;do{if((n.tag&e)===e){a=void 0;var i=n.create,u=n.inst;a=i(),u.destroy=a}n=n.next}while(n!==l)}}catch(s){ot(t,t.return,s)}}function Su(e,t,n){try{var a=t.updateQueue,l=a!==null?a.lastEffect:null;if(l!==null){var i=l.next;a=i;do{if((a.tag&e)===e){var u=a.inst,s=u.destroy;if(s!==void 0){u.destroy=void 0,l=t;var r=n,c=s;try{c()}catch(d){ot(l,r,d)}}}a=a.next}while(a!==i)}}catch(d){ot(t,t.return,d)}}function Wv(e){var t=e.updateQueue;if(t!==null){var n=e.stateNode;try{uv(t,n)}catch(a){ot(e,e.return,a)}}}function Jv(e,t,n){n.props=co(e.type,e.memoizedProps),n.state=e.memoizedState;try{n.componentWillUnmount()}catch(a){ot(e,t,a)}}function jl(e,t){try{var n=e.ref;if(n!==null){switch(e.tag){case 26:case 27:case 5:var a=e.stateNode;break;case 30:var l=e.stateNode,i=Ei(e.memoizedProps,l);(l.ref===null||l.ref.name!==i)&&(l.ref=Xy(i)),a=l.ref;break;case 7:if(e.stateNode===null){var u=new Pa(e);Ra(e.child,!1,YE,u,void 0,void 0),e.stateNode=u}a=e.stateNode;break;default:a=e.stateNode}typeof n=="function"?e.refCleanup=n(a):n.current=a}}catch(s){ot(e,t,s)}}function Bn(e,t){var n=e.ref,a=e.refCleanup;if(n!==null)if(typeof a=="function")try{a()}catch(l){ot(e,t,l)}finally{e.refCleanup=null,e=e.alternate,e!=null&&(e.refCleanup=null)}else if(typeof n=="function")try{n(null)}catch(l){ot(e,t,l)}else n.current=null}function Vf(e,t){if((e.tag===5||e.tag===27||e.tag===6)&&e.alternate===null&&t!==null)for(var n=0;n<t.length;n++)jy(e.stateNode,t[n])}function T1(e){for(var t=e.return;t!==null&&(Um(t)&&jy(e.stateNode,t.stateNode),!Bm(t));)t=t.return}function Hs(e){for(var t=e.return;t!==null&&(Um(t)&&VE(e.stateNode,t.stateNode),!Bm(t));)t=t.return}function Bm(e){return e.tag===5||e.tag===3||e.tag===27}function Um(e){return e&&e.tag===7&&e.stateNode!==null}function Mh(e){var t=e.type,n=e.memoizedProps,a=e.stateNode;try{e:switch(t){case"button":case"input":case"select":case"textarea":n.autoFocus&&a.focus();break e;case"img":n.src?a.src=n.src:n.srcSet&&(a.srcset=n.srcSet)}}catch(l){ot(e,e.return,l)}}function _d(e,t,n){try{var a=e.stateNode;ME(a,e.type,n,t),a[Aa]=t}catch(l){ot(e,e.return,l)}}function Iv(e){return e.tag===5||e.tag===3||e.tag===26||e.tag===27&&Mu(e.type)||e.tag===4}function Dd(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||Iv(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.tag===27&&Mu(e.type)||e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function Rh(e,t,n,a){var l=e.tag;if(l===5||l===6)l=e.stateNode,t?(n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n).insertBefore(l,t):(t=n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n,t.appendChild(l),n=n._reactRootContainer,n!=null||t.onclick!==null||(t.onclick=Kl)),Vf(e,a),Qe=!0;else if(l!==4&&(l===27&&(Vf(e,a),a=null,Mu(e.type)&&(n=e.stateNode,t=null)),e=e.child,e!==null))for(Rh(e,t,n,a),e=e.sibling;e!==null;)Rh(e,t,n,a),e=e.sibling}function jf(e,t,n,a){var l=e.tag;if(l===5||l===6)l=e.stateNode,t?n.insertBefore(l,t):n.appendChild(l),Vf(e,a),Qe=!0;else if(l!==4&&(l===27&&(Vf(e,a),a=null,Mu(e.type)&&(n=e.stateNode)),e=e.child,e!==null))for(jf(e,t,n,a),e=e.sibling;e!==null;)jf(e,t,n,a),e=e.sibling}function $v(e){var t=e.stateNode,n=e.memoizedProps;try{for(var a=e.type,l=t.attributes;l.length;)t.removeAttributeNode(l[0]);kn(t,a,n),t[Un]=e,t[Aa]=n}catch(i){ot(e,e.return,i)}}var Qf=!1,qa=null;function M1(e){(e.tag===30||(e.subtreeFlags&33554432)!==0)&&(Qf=!0)}var Ql=null;function R1(){var e=Ql;return Ql=null,e}var Ea=0;function Nr(e,t,n,a,l){return Ea=0,ey(e.child,t,n,a,l)}function ey(e,t,n,a,l){for(var i=!1;e!==null;){if(e.tag===5){var u=e.stateNode;if(a!==null){var s=Qh(u);a.push(s),s.view&&(i=!0)}else i||Qh(u).view&&(i=!0);Qf=!0,Hy(u,Ea===0?t:t+"_"+Ea,n),Ea++}else(e.tag!==22||e.memoizedState===null)&&(e.tag===30&&l||ey(e.child,t,n,a,l)&&(i=!0));e=e.sibling}return i}function $l(e,t){for(;e!==null;)e.tag===5?Fy(e.stateNode,e.memoizedProps):(e.tag!==22||e.memoizedState===null)&&(e.tag===30&&t||$l(e.child,t)),e=e.sibling}function vf(e){if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if((e.tag!==22||e.memoizedState===null)&&(vf(e),e.tag===30&&(e.flags&18874368)!==0&&e.stateNode.paired)){var t=e.memoizedProps;if(t.name==null||t.name==="auto")throw Error(N(544));var n=t.name;t=zi(t.default,t.share),t!=="none"&&(Nr(e,n,t,null,!1)||$l(e.child,!1))}e=e.sibling}}function Ah(e,t){if(e.tag===30){var n=e.stateNode,a=e.memoizedProps,l=Ei(a,n),i=zi(a.default,n.paired?a.share:a.enter);i!=="none"?Nr(e,l,i,null,!1)?(vf(e),n.paired||t||Er(e,a.onEnter)):$l(e.child,!1):vf(e)}else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)Ah(e,t),e=e.sibling;else vf(e)}function Ch(e){if(qa!==null&&qa.size!==0){var t=qa;if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if(e.tag!==22||e.memoizedState===null){if(e.tag===30&&(e.flags&18874368)!==0){var n=e.memoizedProps,a=n.name;if(a!=null&&a!=="auto"){var l=t.get(a);if(l!==void 0){var i=zi(n.default,n.share);if(i!=="none"&&(Nr(e,a,i,null,!1)?(i=e.stateNode,l.paired=i,i.paired=l,Er(e,n.onShare)):$l(e.child,!1)),t.delete(a),t.size===0)break}}}Ch(e)}e=e.sibling}}}function zh(e){if(e.tag===30){var t=e.memoizedProps,n=Ei(t,e.stateNode),a=qa!==null?qa.get(n):void 0,l=zi(t.default,a!==void 0?t.share:t.exit);l!=="none"&&(Nr(e,n,l,null,!1)?a!==void 0?(l=e.stateNode,a.paired=l,l.paired=a,qa.delete(n),Er(e,t.onShare)):Er(e,t.onExit):$l(e.child,!1)),qa!==null&&Ch(e)}else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)zh(e),e=e.sibling;else qa!==null&&Ch(e)}function ty(e){for(e=e.child;e!==null;){if(e.tag===30){var t=e.memoizedProps,n=Ei(t,e.stateNode);t=zi(t.default,t.update),e.flags&=-5,t!=="none"&&Nr(e,n,t,e.memoizedState=[],!1)}else(e.subtreeFlags&33554432)!==0&&ty(e);e=e.sibling}}function Oh(e){if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if(e.tag!==22||e.memoizedState===null){if(e.tag===30&&(e.flags&18874368)!==0){var t=e.stateNode;t.paired!==null&&(t.paired=null,$l(e.child,!1))}Oh(e)}e=e.sibling}}function yf(e){if(e.tag===30)e.stateNode.paired=null,$l(e.child,!1),Oh(e);else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)yf(e),e=e.sibling;else Oh(e)}function ny(e){for(e=e.child;e!==null;)e.tag===30?$l(e.child,!1):(e.subtreeFlags&33554432)!==0&&ny(e),e=e.sibling}function Gm(e,t,n,a,l,i,u){for(var s=!1;t!==null;){if(t.tag===5){var r=t.stateNode;if(i!==null&&Ea<i.length){var c=i[Ea],d=Qh(r);(c.view||d.view)&&(s=!0);var h;if(h=(e.flags&4)===0)if(d.clip)h=!0;else{h=c.rect;var m=d.rect;h=h.y!==m.y||h.x!==m.x||h.height!==m.height||h.width!==m.width}h&&(e.flags|=4),d.abs?d=!c.abs:(c=c.rect,d=d.rect,d=c.height!==d.height||c.width!==d.width),d&&(e.flags|=32)}else e.flags|=32;(e.flags&4)!==0&&Hy(r,Ea===0?n:n+"_"+Ea,l),s&&(e.flags&4)!==0||(Ql===null&&(Ql=[]),Ql.push(r,Ea===0?a:a+"_"+Ea,t.memoizedProps)),Ea++}else(t.tag!==22||t.memoizedState===null)&&(t.tag===30&&u?e.flags|=t.flags&32:Gm(e,t.child,n,a,l,i,u)&&(s=!0));t=t.sibling}return s}function ay(e,t){for(e=e.child;e!==null;){if(e.tag===30){var n=e.memoizedProps,a=e.stateNode,l=Ei(n,a),i=zi(n.default,n.update);if(t){a=a.clones;var u=a===null?null:a.map(_E)}else u=e.memoizedState,e.memoizedState=null;a=e;var s=e.child;Ea=0,l=Gm(a,s,l,l,i,u,!1),(e.flags&4)!==0&&l&&(t||Er(e,n.onUpdate))}else(e.subtreeFlags&33554432)!==0&&ay(e,t);e=e.sibling}}var En=!1,at=!1,ql=!1,Ld=!1,A1=typeof WeakSet=="function"?WeakSet:Set,Tn=null,Yl=!1,Cs=!1,Zf=!1,_h=!1;function nE(e,t,n){if(e=e.containerInfo,Yh=zr,e=qb(e),sm(e)){if("selectionStart"in e)var a={start:e.selectionStart,end:e.selectionEnd};else e:{a=(a=e.ownerDocument)&&a.defaultView||window;var l=a.getSelection&&a.getSelection();if(l&&l.rangeCount!==0){a=l.anchorNode;var i=l.anchorOffset,u=l.focusNode;l=l.focusOffset;try{a.nodeType,u.nodeType}catch{a=null;break e}var s=0,r=-1,c=-1,d=0,h=0,m=e,g=null;t:for(;;){for(var M;m!==a||i!==0&&m.nodeType!==3||(r=s+i),m!==u||l!==0&&m.nodeType!==3||(c=s+l),m.nodeType===3&&(s+=m.nodeValue.length),(M=m.firstChild)!==null;)g=m,m=M;for(;;){if(m===e)break t;if(g===a&&++d===i&&(r=s),g===u&&++h===l&&(c=s),(M=m.nextSibling)!==null)break;m=g,g=m.parentNode}m=M}a=r===-1||c===-1?null:{start:r,end:c}}else a=null}a=a||{start:0,end:0}}else a=null;for(Vh={focusedElem:e,selectionRange:a},zr=!1,n=(n&335544064)===n,Tn=t,t=n?9270:1024;Tn!==null;){if(e=Tn,n&&(a=e.deletions,a!==null))for(i=0;i<a.length;i++)n&&zh(a[i]);if(e.alternate===null&&(e.flags&2)!==0)n&&M1(e),ef(n);else{if(e.tag===22){if(a=e.alternate,e.memoizedState!==null){a!==null&&a.memoizedState===null&&n&&zh(a),ef(n);continue}else if(a!==null&&a.memoizedState!==null){n&&M1(e),ef(n);continue}}a=e.child,(e.subtreeFlags&t)!==0&&a!==null?(a.return=e,Tn=a):(n&&ty(e),ef(n))}}qa=null}function ef(e){for(;Tn!==null;){var t=Tn,n=e,a=t.alternate,l=t.flags;switch(t.tag){case 0:case 11:case 15:break;case 1:if((l&1024)!==0&&a!==null){n=void 0,l=a.memoizedProps,a=a.memoizedState;var i=t.stateNode;try{var u=co(t.type,l);n=i.getSnapshotBeforeUpdate(u,a),i.__reactInternalSnapshotBeforeUpdate=n}catch(s){ot(t,t.return,s)}}break;case 3:if((l&1024)!==0){if(a=t.stateNode.containerInfo,n=a.nodeType,n===9)Zh(a);else if(n===1)switch(a.nodeName){case"HEAD":case"HTML":case"BODY":Zh(a);break;default:a.textContent=""}}break;case 5:case 26:case 27:case 6:case 4:case 17:break;case 30:n&&a!==null&&(n=Ei(a.memoizedProps,a.stateNode),l=t.memoizedProps,l=zi(l.default,l.update),l!=="none"&&Nr(a,n,l,a.memoizedState=[],!0));break;default:if((l&1024)!==0)throw Error(N(163))}if(a=t.sibling,a!==null){a.return=t.return,Tn=a;break}Tn=t.return}}function ly(e,t,n){var a=n.flags;switch(n.tag){case 0:case 11:case 15:Vl(e,n),a&4&&dc(5,n);break;case 1:if(Vl(e,n),a&4)if(e=n.stateNode,t===null)try{e.componentDidMount()}catch(u){ot(n,n.return,u)}else{var l=co(n.type,t.memoizedProps);t=t.memoizedState;try{e.componentDidUpdate(l,t,e.__reactInternalSnapshotBeforeUpdate)}catch(u){ot(n,n.return,u)}}a&64&&Wv(n),a&512&&jl(n,n.return);break;case 3:if(Vl(e,n),a&64&&(e=n.updateQueue,e!==null)){if(t=null,n.child!==null)switch(n.child.tag){case 27:case 5:t=n.child.stateNode;break;case 1:t=n.child.stateNode}try{uv(e,t)}catch(u){ot(n,n.return,u)}}break;case 27:t===null&&a&4&&$v(n);case 26:case 5:Vl(e,n),t===null&&a&4&&Mh(n),a&512&&jl(n,n.return);break;case 12:Vl(e,n);break;case 31:Vl(e,n),a&4&&ry(e,n);break;case 13:Vl(e,n),a&4&&sy(e,n),a&64&&(e=n.memoizedState,e!==null&&(e=e.dehydrated,e!==null&&(n=mE.bind(null,n),ZE(e,n))));break;case 22:if(a=n.memoizedState!==null||En,!a){var i=t!==null&&t.memoizedState!==null||at;t=En,l=at,En=a,(at=i)&&!l?(a=2,(n.subtreeFlags&8772)!==0&&(a|=1),Ml(e,n,a)):Vl(e,n),En=t,at=l}break;case 30:Vl(e,n),a&512&&jl(n,n.return);break;case 7:a&512&&jl(n,n.return);default:Vl(e,n)}}function Dh(e,t){for(e=e.child;e!==null;)iy(e,t),e=e.sibling}function iy(e,t){switch(e.tag){case 5:case 26:try{var n=e.stateNode;if(t){var a=n.style;typeof a.setProperty=="function"?a.setProperty("display","none","important"):a.display="none"}else{var l=e.stateNode,i=e.memoizedProps.style,u=i!=null&&i.hasOwnProperty("display")?i.display:null;l.style.display=u==null||typeof u=="boolean"?"":(""+u).trim()}}catch(r){ot(e,e.return,r)}Lh(e,t);break;case 6:try{e.stateNode.nodeValue=t?"":e.memoizedProps,Qe=!0}catch(r){ot(e,e.return,r)}break;case 18:try{var s=e.stateNode;t?Y1(s,!0):Y1(e.stateNode,!1)}catch(r){ot(e,e.return,r)}break;case 22:case 23:e.memoizedState===null&&Dh(e,t);break;default:Dh(e,t)}}function Lh(e,t){if(e.subtreeFlags&67108864)for(e=e.child;e!==null;){e:{var n=e,a=t;switch(n.tag){case 4:iy(n,a);break e;case 22:n.memoizedState===null&&Lh(n,a);break e;default:Lh(n,a)}}e=e.sibling}}function uy(e){var t=e.alternate;t!==null&&(e.alternate=null,uy(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&a0(t)),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}var Rt=null,wa=!1;function Tl(e,t,n){for(n=n.child;n!==null;)oy(e,t,n),n=n.sibling}function oy(e,t,n){if(ja&&typeof ja.onCommitFiberUnmount=="function")try{ja.onCommitFiberUnmount(ic,n)}catch{}switch(n.tag){case 26:at||Bn(n,t),Tl(e,t,n),n.memoizedState?n.memoizedState.count--:n.stateNode&&!at&&(n=n.stateNode,n.parentNode.removeChild(n));break;case 27:at||Bn(n,t),Hs(n);var a=Rt,l=wa;Mu(n.type)&&(Rt=n.stateNode,wa=!1),Tl(e,t,n),Ky(n.stateNode,n.type,n.memoizedProps),Rt=a,wa=l;break;case 5:at||Bn(n,t),Hs(n);case 6:if(n.tag===6&&Hs(n),a=Rt,l=wa,Rt=null,Tl(e,t,n),Rt=a,wa=l,Rt!==null)if(wa)try{(Rt.nodeType===9?Rt.body:Rt.nodeName==="HTML"?Rt.ownerDocument.body:Rt).removeChild(n.stateNode),Qe=!0}catch(i){ot(n,t,i)}else try{Rt.removeChild(n.stateNode),Qe=!0}catch(i){ot(n,t,i)}break;case 18:Rt!==null&&(wa?(e=Rt,q1(e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,n.stateNode),Or(e)):q1(Rt,n.stateNode));break;case 4:a=Rt,l=wa,Rt=n.stateNode.containerInfo,wa=!0,Tl(e,t,n),Rt=a,wa=l;break;case 0:case 11:case 14:case 15:Su(2,n,t),at||Su(4,n,t),Tl(e,t,n);break;case 1:at||(Bn(n,t),a=n.stateNode,typeof a.componentWillUnmount=="function"&&Jv(n,t,a)),Tl(e,t,n);break;case 21:Tl(e,t,n);break;case 22:at=(a=at)||n.memoizedState!==null,Tl(e,t,n),at=a;break;case 30:Bn(n,t),Tl(e,t,n);break;case 7:at||Bn(n,t),Tl(e,t,n);break;default:Tl(e,t,n)}}function ry(e,t){if(t.memoizedState===null&&(e=t.alternate,e!==null&&(e=e.memoizedState,e!==null))){e=e.dehydrated;try{Or(e)}catch(n){ot(t,t.return,n)}}}function sy(e,t){if(t.memoizedState===null&&(e=t.alternate,e!==null&&(e=e.memoizedState,e!==null&&(e=e.dehydrated,e!==null))))try{Or(e)}catch(n){ot(t,t.return,n)}}function aE(e){switch(e.tag){case 31:case 13:case 19:var t=e.stateNode;return t===null&&(t=e.stateNode=new A1),t;case 22:return e=e.stateNode,t=e._retryCache,t===null&&(t=e._retryCache=new A1),t;default:throw Error(N(435,e.tag))}}function tf(e,t){var n=aE(e);t.forEach(function(a){if(!n.has(a)){n.add(a);var l=gE.bind(null,e,a);a.then(l,l)}})}function ua(e,t,n){var a=t.deletions;if(a!==null)for(var l=0;l<a.length;l++){var i=a[l],u=e,s=t,r=s;e:for(;r!==null;){switch(r.tag){case 27:if(Mu(r.type)){Rt=r.stateNode,wa=!1;break e}break;case 5:Rt=r.stateNode,wa=!1;break e;case 3:case 4:Rt=r.stateNode.containerInfo,wa=!0;break e}r=r.return}if(Rt===null)throw Error(N(160));oy(u,s,i),Rt=null,wa=!1,u=i.alternate,u!==null&&(u.return=null),i.return=null}if(t.subtreeFlags&13886)for(t=t.child;t!==null;)cy(t,e,n),t=t.sibling}var Rl=null;function cy(e,t,n){var a=e.alternate,l=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(l&4&&(a=e.updateQueue,a=a!==null?a.events:null,a!==null))for(var i=0;i<a.length;i++){var u=a[i];u.ref.impl=u.nextImpl}ua(t,e,n),oa(e),l&4&&(Su(3,e,e.return),dc(3,e),Su(5,e,e.return));break;case 1:ua(t,e,n),oa(e),l&512&&(at||a===null||Bn(a,a.return)),l&64&&En&&(e=e.updateQueue,e!==null&&(t=e.callbacks,t!==null&&(n=e.shared.hiddenCallbacks,e.shared.hiddenCallbacks=n===null?t:n.concat(t))));break;case 26:if(i=Rl,ua(t,e,n),oa(e),l&512&&(at||a===null||Bn(a,a.return)),l&4)if(l=a!==null?a.memoizedState:null,n=e.memoizedState,a===null)if(n===null)if(e.stateNode===null)if(En)e.stateNode=Gy(e.type,e.memoizedProps,t.containerInfo,e);else{e:{t=e.type,n=e.memoizedProps,l=i.ownerDocument||i;t:switch(t){case"title":a=l.getElementsByTagName("title")[0],(!a||a[rc]||a[Un]||a.namespaceURI==="http://www.w3.org/2000/svg"||a.hasAttribute("itemprop"))&&(a=l.createElement(t),l.head.insertBefore(a,l.querySelector("head > title"))),kn(a,t,n),a[Un]=e,Mn(a),t=a;break e;case"link":if(i=J1("link","href",l).get(t+(n.href||""))){for(u=0;u<i.length;u++)if(a=i[u],a.getAttribute("href")===(n.href==null||n.href===""?null:n.href)&&a.getAttribute("rel")===(n.rel==null?null:n.rel)&&a.getAttribute("title")===(n.title==null?null:n.title)&&a.getAttribute("crossorigin")===(n.crossOrigin==null?null:n.crossOrigin)){i.splice(u,1);break t}}a=l.createElement(t),kn(a,t,n),l.head.appendChild(a);break;case"meta":if(i=J1("meta","content",l).get(t+(n.content||""))){for(u=0;u<i.length;u++)if(a=i[u],a.getAttribute("content")===(n.content==null?null:""+n.content)&&a.getAttribute("name")===(n.name==null?null:n.name)&&a.getAttribute("property")===(n.property==null?null:n.property)&&a.getAttribute("http-equiv")===(n.httpEquiv==null?null:n.httpEquiv)&&a.getAttribute("charset")===(n.charSet==null?null:n.charSet)){i.splice(u,1);break t}}a=l.createElement(t),kn(a,t,n),l.head.appendChild(a);break;default:throw Error(N(468,t))}a[Un]=e,Mn(a),t=a}e.stateNode=t}else En||Wh(i,e.type,e.stateNode);else e.stateNode=W1(i,n,e.memoizedProps);else l!==n?(l===null?(t=a.stateNode,t===null||at||t.parentNode.removeChild(t)):l.count--,n===null?En||Wh(i,e.type,e.stateNode):W1(i,n,e.memoizedProps)):n===null&&e.stateNode!==null&&_d(e,e.memoizedProps,a.memoizedProps);break;case 27:ua(t,e,n),oa(e),l&512&&(at||a===null||Bn(a,a.return)),a!==null&&l&4&&_d(e,e.memoizedProps,a.memoizedProps);break;case 5:if(i=ql,ql=!1,ua(t,e,n),ql=i,oa(e),l&512&&(at||a===null||Bn(a,a.return)),e.flags&32){t=e.stateNode;try{xr(t,""),Qe=!0}catch(d){ot(e,e.return,d)}}l&4&&e.stateNode!=null&&(t=e.memoizedProps,_d(e,t,a!==null?a.memoizedProps:t)),l&1024&&(Ld=!0);break;case 6:if(ua(t,e,n),oa(e),l&4){if(e.stateNode===null)throw Error(N(162));t=e.memoizedProps,n=e.stateNode;try{n.nodeValue=t,Qe=!0}catch(d){ot(e,e.return,d)}}break;case 3:if(Qe=!1,Ef=null,i=Rl,Rl=ec(t.containerInfo),ua(t,e,n),Rl=i,oa(e),l&4&&a!==null&&a.memoizedState.isDehydrated)try{Or(t.containerInfo)}catch(d){ot(e,e.return,d)}Ld&&(Ld=!1,fy(e)),Qe=!1;break;case 4:l=ql,ql=En,a=Lp(),i=Rl,Rl=ec(e.stateNode.containerInfo),ua(t,e,n),oa(e),Rl=i,Qe&&Cs&&(Zf=!0),Qe=a,ql=l;break;case 12:ua(t,e,n),oa(e);break;case 31:ua(t,e,n),oa(e),l&4&&(t=e.updateQueue,t!==null&&(e.updateQueue=null,tf(e,t)));break;case 13:ua(t,e,n),oa(e),e.child.flags&8192&&e.memoizedState!==null!=(a!==null&&a.memoizedState!==null)&&(p0=Va()),l&4&&(t=e.updateQueue,t!==null&&(e.updateQueue=null,tf(e,t)));break;case 22:i=e.memoizedState!==null,u=a!==null&&a.memoizedState!==null;var s=En,r=at,c=ql;En=s||i,ql=c||i,at=r||u,ua(t,e,n),at=r,ql=c,En=s,oa(e),l&8192&&(t=e.stateNode,t._visibility=i?t._visibility&-2:t._visibility|1,!i||a===null||u||En||at||(t=u||at,n=En,a=at,En=i||En,at=t,$i(e,2),En=n,at=a),!i&&ql||Dh(e,i)),l&4&&(t=e.updateQueue,t!==null&&(n=t.retryQueue,n!==null&&(t.retryQueue=null,tf(e,n))));break;case 19:ua(t,e,n),oa(e),l&4&&(t=e.updateQueue,t!==null&&(e.updateQueue=null,tf(e,t)));break;case 30:l&512&&(at||a===null||Bn(a,a.return)),l=Lp(),i=Cs,u=(n&335544064)===n,s=e.memoizedProps,Cs=u&&zi(s.default,s.update)!=="none",ua(t,e,n),oa(e),u&&a!==null&&Qe&&(e.flags|=4),Cs=i,Qe=l;break;case 21:break;case 7:l&512&&(at||a===null||Bn(a,a.return)),a&&a.stateNode!==null&&(a.stateNode._fragmentFiber=e);default:ua(t,e,n),oa(e)}}function oa(e){var t=e.flags;if(t&2){try{for(var n,a=e.return;a!==null;){if(Iv(a)){n=a;break}a=a.return}a=null;for(var l=e.return;l!==null;){if(Um(l)){var i=l.stateNode;a===null?a=[i]:a.push(i)}if(Bm(l))break;l=l.return}var u=a;if(n==null)throw Error(N(160));switch(n.tag){case 27:var s=n.stateNode,r=Dd(e);jf(e,r,s,u);break;case 5:var c=n.stateNode;n.flags&32&&(xr(c,""),n.flags&=-33);var d=Dd(e);jf(e,d,c,u);break;case 3:case 4:var h=n.stateNode.containerInfo,m=Dd(e);Rh(e,m,h,u);break;default:throw Error(N(161))}}catch(g){ot(e,e.return,g)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function fy(e){if(e.subtreeFlags&1024)for(e=e.child;e!==null;){var t=e;fy(t),t.tag===5&&t.flags&1024&&(t=t.stateNode,zr=!0,t.reset(),zr=!1),e=e.sibling}}function Qo(e,t){if(t.subtreeFlags&9270)for(t=t.child;t!==null;)dy(t,e),t=t.sibling;else ay(t,!1)}function dy(e,t){var n=e.alternate;if(n===null)Ah(e,!1);else switch(e.tag){case 3:if(_h=Yl=!1,R1(),Qo(t,e),!Yl&&!Zf){if(e=Ql,e!==null)for(var a=0;a<e.length;a+=3){n=e[a];var l=e[a+1];Fy(n,e[a+2]),n=n.ownerDocument.documentElement,n!==null&&n.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group("+l+")"})}e=t.containerInfo,e=e.nodeType===9?e.documentElement:e.ownerDocument.documentElement,e!==null&&e.style.viewTransitionName===""&&(e.style.viewTransitionName="none",e.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group(root)"}),e.animate({width:[0,0],height:[0,0]},{duration:0,fill:"forwards",pseudoElement:"::view-transition"})),_h=!0}Ql=null;break;case 5:Qo(t,e);break;case 4:a=Yl,Yl=!1,Qo(t,e),Yl&&(Zf=!0),Yl=a;break;case 22:e.memoizedState===null&&(n.memoizedState!==null?Ah(e,!1):Qo(t,e));break;case 30:a=Yl,l=R1(),Yl=!1,Qo(t,e),Yl&&(e.flags|=4);var i=e.memoizedProps,u=e.stateNode;t=Ei(i,u),u=Ei(n.memoizedProps,u);var s=zi(i.default,i.update);s==="none"?t=!1:(i=n.memoizedState,n.memoizedState=null,n=e.child,Ea=0,t=Gm(e,n,t,u,s,i,!0),Ea!==(i===null?0:i.length)&&(e.flags|=32)),(e.flags&4)!==0&&t?(Er(e,e.memoizedProps.onUpdate),Ql=l):l!==null&&(l.push.apply(l,Ql),Ql=l),Yl=(e.flags&32)!==0?!0:a;break;default:Qo(t,e)}}function Vl(e,t){if(t.subtreeFlags&8772)for(t=t.child;t!==null;)ly(e,t.alternate,t),t=t.sibling}function $i(e,t){for(e=e.child;e!==null;){var n=e,a=t;switch(n.tag){case 0:case 11:case 14:case 15:Su(4,n,n.return),$i(n,a);break;case 1:Bn(n,n.return);var l=n.stateNode;typeof l.componentWillUnmount=="function"&&Jv(n,n.return,l),$i(n,a);break;case 27:(a&2)!==0&&Ky(n.stateNode,n.type,n.memoizedProps);case 5:Bn(n,n.return),n.tag!==5&&n.tag!==27||Hs(n),$i(n,a);break;case 6:Hs(n);break;case 26:Bn(n,n.return),l=n.stateNode,n.memoizedState!==null||l===null||at||l.parentNode.removeChild(l),$i(n,a);break;case 22:n.memoizedState===null&&$i(n,a);break;case 30:Bn(n,n.return),$i(n,a);break;case 7:Bn(n,n.return);default:$i(n,a)}e=e.sibling}}function Ml(e,t,n){for(n=(t.subtreeFlags&8772)!==0?n:n&-2,t=t.child;t!==null;){var a=t.alternate,l=e,i=t,u=i.flags,s=(n&1)!==0;switch(i.tag){case 0:case 11:case 15:Ml(l,i,n),dc(4,i);break;case 1:if(Ml(l,i,n),a=i,l=a.stateNode,typeof l.componentDidMount=="function")try{l.componentDidMount()}catch(d){ot(a,a.return,d)}if(a=i,l=a.updateQueue,l!==null){var r=a.stateNode;try{var c=l.shared.hiddenCallbacks;if(c!==null)for(l.shared.hiddenCallbacks=null,l=0;l<c.length;l++)iv(c[l],r)}catch(d){ot(a,a.return,d)}}s&&u&64&&Wv(i),jl(i,i.return);break;case 27:(n&2)!==0&&$v(i);case 5:i.tag!==5&&i.tag!==27||T1(i),Ml(l,i,n),s&&a===null&&u&4&&Mh(i),jl(i,i.return);break;case 6:T1(i);break;case 26:r=i.stateNode,i.memoizedState!==null||r===null||En||Wh(ec(r.ownerDocument),i.type,r),Ml(l,i,n),s&&a===null&&u&4&&Mh(i),jl(i,i.return);break;case 12:Ml(l,i,n);break;case 31:Ml(l,i,n),s&&u&4&&ry(l,i);break;case 13:Ml(l,i,n),s&&u&4&&sy(l,i);break;case 22:i.memoizedState===null&&Ml(l,i,n),jl(i,i.return);break;case 30:Ml(l,i,n),jl(i,i.return);break;case 7:jl(i,i.return);default:Ml(l,i,n)}t=t.sibling}}function Hm(e,t){var n=null;e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(n=e.memoizedState.cachePool.pool),e=null,t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(e=t.memoizedState.cachePool.pool),e!==n&&(e!=null&&e.refCount++,n!=null&&cc(n))}function Fm(e,t){e=null,t.alternate!==null&&(e=t.alternate.memoizedState.cache),t=t.memoizedState.cache,t!==e&&(t.refCount++,e!=null&&cc(e))}function ll(e,t,n,a){var l=(n&335544064)===n;if(t.subtreeFlags&(l?10262:10256))for(t=t.child;t!==null;)hy(e,t,n,a),t=t.sibling;else l&&ny(t)}function hy(e,t,n,a){var l=(n&335544064)===n;l&&t.alternate===null&&t.return!==null&&t.return.alternate!==null&&yf(t);var i=t.flags;switch(t.tag){case 0:case 11:case 15:ll(e,t,n,a),i&2048&&dc(9,t);break;case 1:ll(e,t,n,a);break;case 3:ll(e,t,n,a),l&&_h&&(e=e.containerInfo,e=e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,e.style.viewTransitionName==="root"&&(e.style.viewTransitionName=""),e=e.ownerDocument.documentElement,e!==null&&e.style.viewTransitionName==="none"&&(e.style.viewTransitionName="")),i&2048&&(i=null,t.alternate!==null&&(i=t.alternate.memoizedState.cache),t=t.memoizedState.cache,t!==i&&(t.refCount++,i!=null&&cc(i)));break;case 12:if(i&2048){ll(e,t,n,a),i=t.stateNode;try{var u=t.memoizedProps,s=u.id,r=u.onPostCommit;typeof r=="function"&&r(s,t.alternate===null?"mount":"update",i.passiveEffectDuration,-0)}catch(c){ot(t,t.return,c)}}else ll(e,t,n,a);break;case 31:ll(e,t,n,a);break;case 13:ll(e,t,n,a);break;case 23:break;case 22:u=t.stateNode,s=t.alternate,t.memoizedState!==null?(l&&s!==null&&s.memoizedState===null&&yf(s),u._visibility&2?ll(e,t,n,a):Fs(e,t)):(l&&s!==null&&s.memoizedState!==null&&yf(t),u._visibility&2?ll(e,t,n,a):(u._visibility|=2,Ko(e,t,n,a,(t.subtreeFlags&10256)!==0||!1))),i&2048&&Hm(s,t);break;case 24:ll(e,t,n,a),i&2048&&Fm(t.alternate,t);break;case 30:l&&(i=t.alternate,i!==null&&($l(i.child,!0),$l(t.child,!0))),ll(e,t,n,a);break;default:ll(e,t,n,a)}}function Ko(e,t,n,a,l){for(l=l&&((t.subtreeFlags&10256)!==0||!1),t=t.child;t!==null;){var i=e,u=t,s=n,r=a,c=u.flags;switch(u.tag){case 0:case 11:case 15:Ko(i,u,s,r,l),dc(8,u);break;case 23:break;case 22:var d=u.stateNode;u.memoizedState!==null?d._visibility&2?Ko(i,u,s,r,l):Fs(i,u):(d._visibility|=2,Ko(i,u,s,r,l)),l&&c&2048&&Hm(u.alternate,u);break;case 24:Ko(i,u,s,r,l),l&&c&2048&&Fm(u.alternate,u);break;default:Ko(i,u,s,r,l)}t=t.sibling}}function Fs(e,t){if(t.subtreeFlags&10256)for(t=t.child;t!==null;){var n=e,a=t,l=a.flags;switch(a.tag){case 22:Fs(n,a),l&2048&&Hm(a.alternate,a);break;case 24:Fs(n,a),l&2048&&Fm(a.alternate,a);break;default:Fs(n,a)}t=t.sibling}}var Wu=8192;function Zu(e,t,n){if(e.subtreeFlags&Wu)for(e=e.child;e!==null;)my(e,t,n),e=e.sibling}function my(e,t,n){switch(e.tag){case 26:Zu(e,t,n),e.flags&Wu&&(e.memoizedState!==null?oT(n,Rl,e.memoizedState,e.memoizedProps):(e=e.stateNode,(t&335544128)===t&&$1(n,e)));break;case 5:Zu(e,t,n),e.flags&Wu&&(e=e.stateNode,(t&335544128)===t&&$1(n,e));break;case 3:case 4:var a=Rl;Rl=ec(e.stateNode.containerInfo),Zu(e,t,n),Rl=a;break;case 22:e.memoizedState===null&&(a=e.alternate,a!==null&&a.memoizedState!==null?(a=Wu,Wu=16777216,Zu(e,t,n),Wu=a):Zu(e,t,n));break;case 30:if((e.flags&Wu)!==0&&(a=e.memoizedProps.name,a!=null&&a!=="auto")){var l=e.stateNode;l.paired=null,qa===null&&(qa=new Map),qa.set(a,l)}Zu(e,t,n);break;default:Zu(e,t,n)}}function gy(e){var t=e.alternate;if(t!==null&&(e=t.child,e!==null)){t.child=null;do t=e.sibling,e.sibling=null,e=t;while(e!==null)}}function ws(e){var t=e.deletions;if((e.flags&16)!==0){if(t!==null)for(var n=0;n<t.length;n++){var a=t[n];Tn=a,by(a,e)}gy(e)}if(e.subtreeFlags&10256)for(e=e.child;e!==null;)py(e),e=e.sibling}function py(e){switch(e.tag){case 0:case 11:case 15:ws(e),e.flags&2048&&Su(9,e,e.return);break;case 3:ws(e);break;case 12:ws(e);break;case 22:var t=e.stateNode;e.memoizedState!==null&&t._visibility&2&&(e.return===null||e.return.tag!==13)?(t._visibility&=-3,xf(e)):ws(e);break;default:ws(e)}}function xf(e){var t=e.deletions;if((e.flags&16)!==0){if(t!==null)for(var n=0;n<t.length;n++){var a=t[n];Tn=a,by(a,e)}gy(e)}for(e=e.child;e!==null;){switch(t=e,t.tag){case 0:case 11:case 15:Su(8,t,t.return),xf(t);break;case 22:n=t.stateNode,n._visibility&2&&(n._visibility&=-3,xf(t));break;default:xf(t)}e=e.sibling}}function by(e,t){for(;Tn!==null;){var n=Tn;switch(n.tag){case 0:case 11:case 15:Su(8,n,t);break;case 23:case 22:if(n.memoizedState!==null&&n.memoizedState.cachePool!==null){var a=n.memoizedState.cachePool.pool;a!=null&&a.refCount++}break;case 24:cc(n.memoizedState.cache)}if(a=n.child,a!==null)a.return=n,Tn=a;else e:for(n=e;Tn!==null;){a=Tn;var l=a.sibling,i=a.return;if(uy(a),a===n){Tn=null;break e}if(l!==null){l.return=i,Tn=l;break e}Tn=i}}}var lE={getCacheForType:function(e){var t=Gn($t),n=t.data.get(e);return n===void 0&&(n=e(),t.data.set(e,n)),n},cacheSignal:function(){return Gn($t).controller.signal}},iE=typeof WeakMap=="function"?WeakMap:Map,We=0,ht=null,He=null,Fe=0,it=0,Fa=null,uu=!1,Br=!1,km=!1,Ai=0,Ht=0,Eu=0,ao=0,Kf=0,Ya=0,Sr=0,ks=null,Sa=null,Nh=!1,p0=0,vy=0,Pf=1/0,Wf=null,gu=null,_t=0,Cl=null,fo=null,Il=0,Bh=0,Uh=null,yy=null,gr=null,pr=null,br=null,Xs=0,wf=null;function Za(){return(We&2)!==0&&Fe!==0?Fe&-Fe:ge.T!==null?qm():Eb()}function xy(){if(Ya===0)if((Fe&536870912)===0||_e){var e=qc;qc<<=1,(qc&3932160)===0&&(qc=262144),Ya=e}else Ya=536870912;return e=Xn.current,e!==null&&(e.flags|=32),Ya}function Er(e,t){if(t!=null){var n=e.stateNode,a=n.ref;a===null&&(a=n.ref=Xy(Ei(e.memoizedProps,n))),pr===null&&(pr=[]),pr.push(t.bind(null,a))}}function Ma(e,t,n){(e===ht&&(it===2||it===9)||e.cancelPendingCommit!==null)&&(Tr(e,0),ou(e,Fe,Ya,!1)),oc(e,n),((We&2)===0||e!==ht)&&(e===ht&&((We&2)===0&&(ao|=n),Ht===4&&ou(e,Fe,Ya,!1)),ti(e))}function wy(e,t,n){if((We&6)!==0)throw Error(N(327));var a=!n&&(t&127)===0&&(t&e.expiredLanes)===0||uc(e,t),l=a?rE(e,t):Nd(e,t,!0),i=a;do{if(l===0){Br&&!a&&ou(e,t,0,!1);break}else{if(n=e.current.alternate,i&&!uE(n)){l=Nd(e,t,!1),i=!1;continue}if(l===2){if(i=t,e.errorRecoveryDisabledLanes&i)var u=0;else u=e.pendingLanes&-536870913,u=u!==0?u:u&536870912?536870912:0;if(u!==0){t=u;e:{var s=e;l=ks;var r=s.current.memoizedState.isDehydrated;if(r&&(Tr(s,u).flags|=256),u=Nd(s,u,!1),u!==2&&u!==6){if(km&&!r){s.errorRecoveryDisabledLanes|=i,ao|=i,l=4;break e}i=Sa,Sa=l,i!==null&&(Sa===null?Sa=i:Sa.push.apply(Sa,i))}l=u}if(i=!1,l!==2)continue}}if(l===1){Tr(e,0),ou(e,t,0,!0);break}e:{switch(a=e,i=l,i){case 0:case 1:throw Error(N(345));case 4:if((t&4194048)!==t&&(t&62914560)!==t)break;case 6:ou(a,t,Ya,!uu);break e;case 2:Sa=null;break;case 3:case 5:break;default:throw Error(N(329))}if((t&62914560)===t&&(l=p0+300-Va(),10<l)){if(ou(a,t,Ya,!uu),n0(a,0,!0)!==0)break e;Il=t,a.timeoutHandle=Vm(C1.bind(null,a,n,Sa,Wf,Nh,t,Ya,ao,Sr,uu,i,"Throttled",-0,0),l);break e}C1(a,n,Sa,Wf,Nh,t,Ya,ao,Sr,uu,i,null,-0,0)}}break}while(!0);ti(e)}function C1(e,t,n,a,l,i,u,s,r,c,d,h,m,g){e.timeoutHandle=-1;var M=t.subtreeFlags,A=(i&335544064)===i;if(h=null,(A||M&8192||(M&16785408)===16785408)&&(h={stylesheets:null,count:0,imgCount:0,imgBytes:0,suspenseyImages:[],waitingForImages:!0,waitingForViewTransition:!1,unsuspend:Kl},qa=null,my(t,i,h),A&&(M=h,A=e.containerInfo,A=(A.nodeType===9?A:A.ownerDocument).__reactViewTransition,A!=null&&(M.count++,M.waitingForViewTransition=!0,M=tc.bind(M),A.finished.then(M,M))),M=(i&62914560)===i?p0-Va():(i&4194048)===i?vy-Va():0,M=rT(h,M),M!==null)){Il=i,e.cancelPendingCommit=M(O1.bind(null,e,t,i,n,a,l,u,s,r,c,d,h,null,m,g)),ou(e,i,u,!c);return}O1(e,t,i,n,a,l,u,s,r,c,d,h)}function uE(e){for(var t=e;;){var n=t.tag;if((n===0||n===11||n===15)&&t.flags&16384&&(n=t.updateQueue,n!==null&&(n=n.stores,n!==null)))for(var a=0;a<n.length;a++){var l=n[a],i=l.getSnapshot;l=l.value;try{if(!Ka(i(),l))return!1}catch{return!1}}if(n=t.child,t.subtreeFlags&16384&&n!==null)n.return=t,t=n;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function ou(e,t,n,a){t=vb(e,t),t&=~Kf,t&=~ao,e.suspendedLanes|=t,e.pingedLanes&=~t,a&&(e.warmLanes|=t),a=e.expirationTimes;for(var l=t;0<l;){var i=31-Qa(l),u=1<<i;a[i]=-1,l&=~u}n!==0&&xb(e,n,t)}function b0(){return(We&6)===0?(hc(0,!1),!1):!0}function Xm(){if(He!==null){if(it===0)var e=He.return;else e=He,yi=bo=null,Tm(e),dr=null,Ks=0,e=He;for(;e!==null;)Pv(e.alternate,e),e=e.return;He=null}}function Tr(e,t){var n=e.timeoutHandle;return n!==-1&&(e.timeoutHandle=-1,CE(n)),n=e.cancelPendingCommit,n!==null&&(e.cancelPendingCommit=null,n()),Il=0,Xm(),ht=e,He=n=xi(e.current,null),Fe=t,it=0,Fa=null,uu=!1,Br=uc(e,t),km=!1,Sr=Ya=Kf=ao=Eu=Ht=0,Sa=ks=null,Nh=!1,Ai=vb(e,t),o0(),n}function Sy(e,t){we=null,ge.H=qf,t===Lr||t===c0?(t=t1(),it=3):t===pm?(t=t1(),it=4):it=t===Dm?8:t!==null&&typeof t=="object"&&typeof t.then=="function"?6:1,Fa=t,He===null&&(Ht=1,Yf(e,sl(t,e.current)))}function Ey(){var e=Xn.current;return e===null?!0:(Fe&4194048)===Fe?Kn===null:(Fe&62914560)===Fe||(Fe&536870912)!==0?e===Kn:!1}function Ty(){var e=ge.H;return ge.H=qf,e===null?qf:e}function My(){var e=ge.A;return ge.A=lE,e}function Jf(){Ht=4,uu||(Fe&4194048)!==Fe&&Xn.current!==null||(Br=!0),(Eu&134217727)===0&&(ao&134217727)===0||ht===null||ou(ht,Fe,Ya,!1)}function Nd(e,t,n){var a=We;We|=2;var l=Ty(),i=My();(ht!==e||Fe!==t)&&(Wf=null,Tr(e,t)),t=!1;var u=Ht;e:do try{if(it!==0&&He!==null){var s=He,r=Fa;switch(it){case 8:Xm(),u=6;break e;case 3:case 2:case 9:case 6:Xn.current===null&&(t=!0);var c=it;if(it=0,Fa=null,or(e,s,r,c),n&&Br){u=0;break e}break;default:c=it,it=0,Fa=null,or(e,s,r,c)}}oE(),u=Ht;break}catch(d){Sy(e,d)}while(!0);return t&&e.shellSuspendCounter++,yi=bo=null,We=a,ge.H=l,ge.A=i,He===null&&(ht=null,Fe=0,o0()),u}function oE(){for(;He!==null;)Ry(He)}function rE(e,t){var n=We;We|=2;var a=Ty(),l=My();ht!==e||Fe!==t?(Wf=null,Pf=Va()+500,Tr(e,t)):Br=uc(e,t);e:do try{if(it!==0&&He!==null){t=He;var i=Fa;t:switch(it){case 1:it=0,Fa=null,or(e,t,i,1);break;case 2:case 9:if(e1(i)){it=0,Fa=null,z1(t);break}t=function(){it!==2&&it!==9||ht!==e||(it=7),ti(e)},i.then(t,t);break e;case 3:it=7;break e;case 4:it=5;break e;case 7:e1(i)?(it=0,Fa=null,z1(t)):(it=0,Fa=null,or(e,t,i,7));break;case 5:var u=null;switch(He.tag){case 26:u=He.memoizedState;case 5:case 27:var s=He;if(u?Jy(u):s.stateNode.complete){it=0,Fa=null;var r=s.sibling;if(r!==null)He=r;else{var c=s.return;c!==null?(He=c,v0(c)):He=null}break t}}it=0,Fa=null,or(e,t,i,5);break;case 6:it=0,Fa=null,or(e,t,i,6);break;case 8:Xm(),Ht=6;break e;default:throw Error(N(462))}}sE();break}catch(d){Sy(e,d)}while(!0);return yi=bo=null,ge.H=a,ge.A=l,We=n,He!==null?0:(ht=null,Fe=0,o0(),Ht)}function sE(){for(;He!==null&&!Rw();)Ry(He)}function Ry(e){var t=Kv(e.alternate,e,Ai);e.memoizedProps=e.pendingProps,t===null?v0(e):He=t}function z1(e){var t=e,n=t.alternate;switch(t.tag){case 15:case 0:t=b1(n,t,t.pendingProps,t.type,void 0,Fe);break;case 11:t=b1(n,t,t.pendingProps,t.type.render,t.ref,Fe);break;case 5:Tm(t);var a=t;a===Rn&&(_e?(Bf(a),a.tag===5&&a.stateNode!=null&&(wt=a.stateNode)):(Bf(a),_e=!0));default:Pv(n,t),t=He=Wb(t,Ai),t=Kv(n,t,Ai)}e.memoizedProps=e.pendingProps,t===null?v0(e):He=t}function or(e,t,n,a){yi=bo=null,Tm(t),dr=null,Ks=0;var l=t.return;try{if(WS(e,l,t,n,Fe)){Ht=1,Yf(e,sl(n,e.current)),He=null;return}}catch(i){if(l!==null)throw He=l,i;Ht=1,Yf(e,sl(n,e.current)),He=null;return}t.flags&32768?(_e||a===1?e=!0:Br||(Fe&536870912)!==0?e=!1:(uu=e=!0,(a===2||a===9||a===3||a===6)&&(a=Xn.current,a!==null&&a.tag===13&&(a.flags|=16384))),Ay(t,e)):v0(t)}function v0(e){var t=e;do{if((t.flags&32768)!==0){Ay(t,uu);return}e=t.return;var n=eE(t.alternate,t,Ai);if(n!==null){He=n;return}if(t=t.sibling,t!==null){He=t;return}He=t=e}while(t!==null);Ht===0&&(Ht=5)}function Ay(e,t){do{var n=tE(e.alternate,e);if(n!==null){n.flags&=32767,He=n;return}if(n=e.return,n!==null&&(n.flags|=32768,n.subtreeFlags=0,n.deletions=null),!t&&(e=e.sibling,e!==null)){He=e;return}He=e=n}while(e!==null);Ht=6,He=null}function O1(e,t,n,a,l,i,u,s,r,c,d,h){e.cancelPendingCommit=null;do y0();while(_t!==0);if((We&6)!==0)throw Error(N(327));if(t!==null){if(t===e.current)throw Error(N(177));e===ht&&(He=ht=null,Fe=0),fo=t,Cl=e,Il=n,Uh=l,yy=a,cE(e,t,n,u,s,r,h)}}function cE(e,t,n,a,l,i,u){var s=t.lanes|t.childLanes;if(Bh=s,s|=cm,Uw(e,n,s,a,l,i),pr=null,(n&335544064)===n?(br=HS(e),a=10262):(br=null,a=10256),(t.subtreeFlags&a)!==0||(t.flags&a)!==0?(e.callbackNode=null,e.callbackPriority=0,pE(Of,function(){return kh(),null})):(e.callbackNode=null,e.callbackPriority=0),Qf=!1,a=(t.flags&13878)!==0,(t.subtreeFlags&13878)!==0||a){a=ge.T,ge.T=null,l=Je.p,Je.p=2,i=We,We|=4;try{nE(e,t,n)}finally{We=i,Je.p=l,ge.T=a}}_t=1,Qf?gr=NE(u,e.containerInfo,br,Gh,Hh,dE,Fh,kh,fE,null,null):(Gh(),Hh(),Fh())}function fE(e){if(_t!==0){var t=Cl.onRecoverableError;t(e,{componentStack:null})}}function dE(){_t===3&&(_t=0,dy(fo,Cl),_t=4)}function Gh(){if(_t===1){_t=0;var e=Cl,t=fo,n=Il,a=(t.flags&13878)!==0;if((t.subtreeFlags&13878)!==0||a){a=ge.T,ge.T=null;var l=Je.p;Je.p=2;var i=We;We|=4;try{Cs=Zf=!1,cy(t,e,n),n=Vh;var u=qb(e.containerInfo),s=n.focusedElem,r=n.selectionRange;if(u!==s&&s&&s.ownerDocument&&Xb(s.ownerDocument.documentElement,s)){if(r!==null&&sm(s)){var c=r.start,d=r.end;if(d===void 0&&(d=c),"selectionStart"in s)s.selectionStart=c,s.selectionEnd=Math.min(d,s.value.length);else{var h=s.ownerDocument||document,m=h&&h.defaultView||window;if(m.getSelection){var g=m.getSelection(),M=s.textContent.length,A=Math.min(r.start,M),B=r.end===void 0?A:Math.min(r.end,M);!g.extend&&A>B&&(u=B,B=A,A=u);var v=Qp(s,A),b=Qp(s,B);if(v&&b&&(g.rangeCount!==1||g.anchorNode!==v.node||g.anchorOffset!==v.offset||g.focusNode!==b.node||g.focusOffset!==b.offset)){var y=h.createRange();y.setStart(v.node,v.offset),g.removeAllRanges(),A>B?(g.addRange(y),g.extend(b.node,b.offset)):(y.setEnd(b.node,b.offset),g.addRange(y))}}}}for(h=[],g=s;g=g.parentNode;)g.nodeType===1&&h.push({element:g,left:g.scrollLeft,top:g.scrollTop});for(typeof s.focus=="function"&&s.focus(),s=0;s<h.length;s++){var w=h[s];w.element.scrollLeft=w.left,w.element.scrollTop=w.top}}zr=!!Yh,Vh=Yh=null}finally{We=i,Je.p=l,ge.T=a}}e.current=t,_t=2}}function Hh(){if(_t===2){_t=0;var e=Cl,t=fo,n=(t.flags&8772)!==0;if((t.subtreeFlags&8772)!==0||n){n=ge.T,ge.T=null;var a=Je.p;Je.p=2;var l=We;We|=4;try{ly(e,t.alternate,t)}finally{We=l,Je.p=a,ge.T=n}}_t=3}}function Fh(){if(_t===4||_t===3){_t=0;var e=gr;gr=null,Aw();var t=Cl,n=fo,a=Il,l=yy,i=(a&335544064)===a?10262:10256;if((n.subtreeFlags&i)!==0||(n.flags&i)!==0?_t=5:(_t=0,fo=Cl=null,Cy(t,t.pendingLanes)),i=t.pendingLanes,i===0&&(gu=null),am(a),n=n.stateNode,ja&&typeof ja.onCommitFiberRoot=="function")try{ja.onCommitFiberRoot(ic,n,void 0,(n.current.flags&128)===128)}catch{}if(l!==null){n=ge.T,i=Je.p,Je.p=2,ge.T=null;try{for(var u=t.onRecoverableError,s=0;s<l.length;s++){var r=l[s];u(r.value,{componentStack:r.stack})}}finally{ge.T=n,Je.p=i}}if(l=pr,u=br,br=null,l!==null&&(pr=null,u===null&&(u=[]),e!==null))for(r=0;r<l.length;r++)n=(0,l[r])(u),n!==void 0&&e.finished.finally(n);(Il&3)!==0&&y0(),ti(t),i=t.pendingLanes,(a&261930)!==0&&(i&42)!==0?t===wf?Xs++:(Xs=0,wf=t):(Xs=0,wf=null),hc(0,!1)}}function Cy(e,t){(e.pooledCacheLanes&=t)===0&&(t=e.pooledCache,t!=null&&(e.pooledCache=null,cc(t)))}function y0(){return gr!==null&&(gr.skipTransition(),gr=null),Gh(),Hh(),Fh(),kh()}function kh(){if(_t!==5)return!1;var e=Cl,t=Bh;Bh=0;var n=am(Il),a=ge.T,l=Je.p;try{Je.p=32>n?32:n,ge.T=null,n=Uh,Uh=null;var i=Cl,u=Il;if(_t=0,fo=Cl=null,Il=0,(We&6)!==0)throw Error(N(331));var s=We;if(We|=4,py(i.current),hy(i,i.current,u,n),We=s,hc(0,!1),ja&&typeof ja.onPostCommitFiberRoot=="function")try{ja.onPostCommitFiberRoot(ic,i)}catch{}return!0}finally{Je.p=l,ge.T=a,Cy(e,t)}}function _1(e,t,n){t=sl(n,t),t=yh(e.stateNode,t,2),e=du(e,t,2),e!==null&&(oc(e,2),ti(e))}function ot(e,t,n){if(e.tag===3)_1(e,e,n);else for(;t!==null;){if(t.tag===3){_1(t,e,n);break}else if(t.tag===1){var a=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof a.componentDidCatch=="function"&&(gu===null||!gu.has(a))){e=sl(n,e),n=Yv(2),a=du(t,n,2),a!==null&&(Vv(n,a,t,e),oc(a,2),ti(a));break}}t=t.return}}function Bd(e,t,n){var a=e.pingCache;if(a===null){a=e.pingCache=new iE;var l=new Set;a.set(t,l)}else l=a.get(t),l===void 0&&(l=new Set,a.set(t,l));l.has(n)||(km=!0,l.add(n),e=hE.bind(null,e,t,n),t.then(e,e))}function hE(e,t,n){var a=e.pingCache;a!==null&&a.delete(t),e.pingedLanes|=e.suspendedLanes&n,e.warmLanes&=~n,ht===e&&(Fe&n)===n&&((Ht===4||Ht===3&&(Fe&62914560)===Fe&&300>Va()-p0)&&(We&2)===0?Tr(e,0):Kf|=n,Sr===Fe&&(Sr=0)),ti(e)}function zy(e,t){t===0&&(t=yb()),e=po(e,t),e!==null&&(oc(e,t),ti(e))}function mE(e){var t=e.memoizedState,n=0;t!==null&&(n=t.retryLane),zy(e,n)}function gE(e,t){var n=0;switch(e.tag){case 31:case 13:var a=e.stateNode,l=e.memoizedState;l!==null&&(n=l.retryLane);break;case 19:a=e.stateNode;break;case 22:a=e.stateNode._retryCache;break;default:throw Error(N(314))}a!==null&&a.delete(t),zy(e,n)}function pE(e,t){return tm(e,t)}var Mr=null,Po=null,Xh=!1,If=!1,Ud=!1,ru=0;function ti(e){e!==Po&&e.next===null&&(Po===null?Mr=Po=e:Po=Po.next=e),If=!0,Xh||(Xh=!0,vE())}function hc(e,t){if(!Ud&&If){Ud=!0;do for(var n=!1,a=Mr;a!==null;){if(!t)if(e!==0){var l=a.pendingLanes;if(l===0)var i=0;else{var u=a.suspendedLanes,s=a.pingedLanes;i=(1<<31-Qa(42|e)+1)-1,i&=l&~(u&~s),i=i&201326741?i&201326741|1:i?i|2:0}i!==0&&(n=!0,D1(a,i))}else i=Fe,i=n0(a,a===ht?i:0,a.cancelPendingCommit!==null||a.timeoutHandle!==-1),(i&3)===0||uc(a,i)||(n=!0,D1(a,i));a=a.next}while(n);Ud=!1}}function bE(){Oy()}function Oy(){If=Xh=!1;var e=0;ru!==0&&AE()&&(e=ru);for(var t=Va(),n=null,a=Mr;a!==null;){var l=a.next,i=_y(a,t);i===0?(a.next=null,n===null?Mr=l:n.next=l,l===null&&(Po=n)):(n=a,(e!==0||(i&3)!==0)&&(If=!0)),a=l}_t!==0&&_t!==5||hc(e,!1),ru!==0&&(ru=0)}function _y(e,t){for(var n=e.suspendedLanes,a=e.pingedLanes,l=e.expirationTimes,i=e.pendingLanes&-62914561;0<i;){var u=31-Qa(i),s=1<<u,r=l[u];r===-1?((s&n)===0||(s&a)!==0)&&(l[u]=Bw(s,t)):r<=t&&(e.expiredLanes|=s),i&=~s}if(t=ht,n=Fe,n=n0(e,e===t?n:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),a=e.callbackNode,n===0||e===t&&(it===2||it===9)||e.cancelPendingCommit!==null)return a!==null&&a!==null&&md(a),e.callbackNode=null,e.callbackPriority=0;if((n&3)===0||uc(e,n)){if(t=n&-n,t===e.callbackPriority)return t;switch(a!==null&&md(a),am(n)){case 2:case 8:n=pb;break;case 32:n=Of;break;case 268435456:n=bb;break;default:n=Of}return a=Dy.bind(null,e),n=tm(n,a),e.callbackPriority=t,e.callbackNode=n,t}return a!==null&&a!==null&&md(a),e.callbackPriority=2,e.callbackNode=null,2}function Dy(e,t){if(_t!==0&&_t!==5)return e.callbackNode=null,e.callbackPriority=0,null;var n=e.callbackNode;if(y0()&&e.callbackNode!==n)return null;var a=Fe;return a=n0(e,e===ht?a:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),a===0?null:(wy(e,a,t),_y(e,Va()),e.callbackNode!=null&&e.callbackNode===n?Dy.bind(null,e):null)}function D1(e,t){if(y0())return null;wy(e,t,!0)}function vE(){zE(function(){(We&6)!==0?tm(gb,bE):Oy()})}function qm(){if(ru===0){var e=oo;e===0&&(e=Xc,Xc<<=1,(Xc&261888)===0&&(Xc=256)),ru=e}return ru}function L1(e){return e==null||typeof e=="symbol"||typeof e=="boolean"?null:typeof e=="function"?e:sf(e)}function yE(e,t,n,a,l){if(t==="submit"&&n&&n.stateNode===l){var i=L1((l[Aa]||null).action),u=a.submitter;u&&(t=(t=u[Aa]||null)?L1(t.formAction):u.getAttribute("formAction"),t!==null&&(i=t,u=null));var s=new l0("action","action",null,a,l);e.push({event:s,listeners:[{instance:null,listener:function(){if(a.defaultPrevented){if(ru!==0){var r=new FormData(l,u);bh(n,{pending:!0,data:r,method:l.method,action:i},null,r)}}else typeof i=="function"&&(s.preventDefault(),r=new FormData(l,u),bh(n,{pending:!0,data:r,method:l.method,action:i},i,r))},currentTarget:l}]})}}for(nf=0;nf<uh.length;nf++)af=uh[nf],N1=af.toLowerCase(),B1=af[0].toUpperCase()+af.slice(1),zl(N1,"on"+B1);var af,N1,B1,nf;zl(Vb,"onAnimationEnd");zl(jb,"onAnimationIteration");zl(Qb,"onAnimationStart");zl("dblclick","onDoubleClick");zl("focusin","onFocus");zl("focusout","onBlur");zl(OS,"onTransitionRun");zl(_S,"onTransitionStart");zl(DS,"onTransitionCancel");zl(Zb,"onTransitionEnd");yr("onMouseEnter",["mouseout","mouseover"]);yr("onMouseLeave",["mouseout","mouseover"]);yr("onPointerEnter",["pointerout","pointerover"]);yr("onPointerLeave",["pointerout","pointerover"]);mo("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));mo("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));mo("onBeforeInput",["compositionend","keypress","textInput","paste"]);mo("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));mo("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));mo("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Js="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),xE=new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(Js));function Ly(e,t){t=(t&4)!==0;for(var n=0;n<e.length;n++){var a=e[n],l=a.event;a=a.listeners;e:{var i=void 0;if(t)for(var u=a.length-1;0<=u;u--){var s=a[u],r=s.instance,c=s.currentTarget;if(s=s.listener,r!==i&&l.isPropagationStopped())break e;i=s,l.currentTarget=c;try{i(l)}catch(d){Df(d)}l.currentTarget=null,i=r}else for(u=0;u<a.length;u++){if(s=a[u],r=s.instance,c=s.currentTarget,s=s.listener,r!==i&&l.isPropagationStopped())break e;i=s,l.currentTarget=c;try{i(l)}catch(d){Df(d)}l.currentTarget=null,i=r}}}}function Ge(e,t){var n=t[zp];n===void 0&&(n=t[zp]=new Set);var a=e+"__bubble";n.has(a)||(Ny(t,e,2,!1),n.add(a))}function Gd(e,t,n){var a=0;t&&(a|=4),Ny(n,e,a,t)}var lf="_reactListening"+Math.random().toString(36).slice(2);function Ym(e){if(!e[lf]){e[lf]=!0,Mb.forEach(function(n){n!=="selectionchange"&&(xE.has(n)||Gd(n,!1,e),Gd(n,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[lf]||(t[lf]=!0,Gd("selectionchange",!1,t))}}function Ny(e,t,n,a){switch(l2(t)){case 2:var l=dT;break;case 8:l=hT;break;default:l=Wm}n=l.bind(null,t,n,e),l=void 0,!nh||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(l=!0),a?l!==void 0?e.addEventListener(t,n,{capture:!0,passive:l}):e.addEventListener(t,n,!0):l!==void 0?e.addEventListener(t,n,{passive:l}):e.addEventListener(t,n,!1)}function Hd(e,t,n,a,l){var i=a;if((t&1)===0&&(t&2)===0&&a!==null)e:for(;;){if(a===null)return;var u=a.tag;if(u===3||u===4){var s=a.stateNode.containerInfo;if(s===l)break;if(u===4)for(u=a.return;u!==null;){var r=u.tag;if((r===3||r===4)&&u.stateNode.containerInfo===l)return;u=u.return}for(;s!==null;){if(u=Ju(s),u===null)return;if(r=u.tag,r===5||r===6||r===26||r===27){a=i=u;continue e}s=s.parentNode}}a=a.return}Lb(function(){var c=i,d=im(n),h=[];e:{var m=Kb.get(e);if(m!==void 0){var g=l0,M=e;switch(e){case"keypress":if(ff(n)===0)break e;case"keydown":case"keyup":g=uS;break;case"focusin":M="focus",g=xd;break;case"focusout":M="blur",g=xd;break;case"beforeblur":case"afterblur":g=xd;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":g=Gp;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":g=Kw;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":g=fS;break;case Vb:case jb:case Qb:g=Jw;break;case Zb:g=hS;break;case"scroll":case"scrollend":g=Qw;break;case"wheel":g=gS;break;case"copy":case"cut":case"paste":g=$w;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":g=Fp;break;case"submit":g=sS;break;case"toggle":case"beforetoggle":g=bS}var A=(t&4)!==0,B=!A&&(e==="scroll"||e==="scrollend"),v=A?m!==null?m+"Capture":null:m;A=[];for(var b=c,y;b!==null;){var w=b;if(y=w.stateNode,w=w.tag,w!==5&&w!==26&&w!==27||y===null||v===null||(w=Ys(b,v),w!=null&&A.push(Is(b,w,y))),B)break;b=b.return}0<A.length&&(m=new g(m,M,null,n,d),h.push({event:m,listeners:A}))}}if((t&7)===0){e:{if(g=e==="mouseover"||e==="pointerover",m=e==="mouseout"||e==="pointerout",g&&n!==th&&(M=n.relatedTarget||n.fromElement)&&(Ju(M)||M[_r]))break e;(m||g)&&(M=d.window===d?d:(g=d.ownerDocument)?g.defaultView||g.parentWindow:window,m?(g=n.relatedTarget||n.toElement,m=c,g=g?Ju(g):null,g!==null&&(B=lc(g),A=g.tag,g!==B||A!==5&&A!==27&&A!==6)&&(g=null)):(m=null,g=c),m!==g&&(A=Gp,w="onMouseLeave",v="onMouseEnter",b="mouse",(e==="pointerout"||e==="pointerover")&&(A=Fp,w="onPointerLeave",v="onPointerEnter",b="pointer"),B=m==null?M:Rs(m),y=g==null?M:Rs(g),M=new A(w,b+"leave",m,n,d),M.target=B,M.relatedTarget=y,w=null,Ju(d)===c&&(A=new A(v,b+"enter",g,n,d),A.target=y,A.relatedTarget=B,w=A),B=w,A=m&&g?Yd(m,g,wE):null,m!==null&&U1(h,M,m,A,!1),g!==null&&B!==null&&U1(h,B,g,A,!0)))}e:{if(m=c?Rs(c):window,g=m.nodeName&&m.nodeName.toLowerCase(),g==="select"||g==="input"&&m.type==="file")var z=Yp;else if(qp(m))if(Fb)z=AS;else{z=MS;var R=TS}else g=m.nodeName,!g||g.toLowerCase()!=="input"||m.type!=="checkbox"&&m.type!=="radio"?c&&lm(c.elementType)&&(z=Yp):z=RS;if(z&&(z=z(e,c))){Hb(h,z,n,d);break e}R&&R(e,m,c)}switch(R=c?Rs(c):window,e){case"focusin":(qp(R)||R.contentEditable==="true")&&(tr=R,lh=c,_s=null);break;case"focusout":_s=lh=tr=null;break;case"mousedown":ih=!0;break;case"contextmenu":case"mouseup":case"dragend":ih=!1,Zp(h,n,d);break;case"selectionchange":if(zS)break;case"keydown":case"keyup":Zp(h,n,d)}var O;if(rm)e:{switch(e){case"compositionstart":var C="onCompositionStart";break e;case"compositionend":C="onCompositionEnd";break e;case"compositionupdate":C="onCompositionUpdate";break e}C=void 0}else er?Ub(e,n)&&(C="onCompositionEnd"):e==="keydown"&&n.keyCode===229&&(C="onCompositionStart");C&&(Bb&&n.locale!=="ko"&&(er||C!=="onCompositionStart"?C==="onCompositionEnd"&&er&&(O=Nb()):(lu=d,um="value"in lu?lu.value:lu.textContent,er=!0)),R=$f(c,C),0<R.length&&(C=new Hp(C,e,null,n,d),h.push({event:C,listeners:R}),O?C.data=O:(O=Gb(n),O!==null&&(C.data=O)))),(O=yS?xS(e,n):wS(e,n))&&(C=$f(c,"onBeforeInput"),0<C.length&&(R=new Hp("onBeforeInput","beforeinput",null,n,d),h.push({event:R,listeners:C}),R.data=O)),yE(h,e,c,n,d)}Ly(h,t)})}function Is(e,t,n){return{instance:e,listener:t,currentTarget:n}}function $f(e,t){for(var n=t+"Capture",a=[];e!==null;){var l=e,i=l.stateNode;if(l=l.tag,l!==5&&l!==26&&l!==27||i===null||(l=Ys(e,n),l!=null&&a.unshift(Is(e,l,i)),l=Ys(e,t),l!=null&&a.push(Is(e,l,i))),e.tag===3)return a;e=e.return}return[]}function wE(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5&&e.tag!==27);return e||null}function U1(e,t,n,a,l){for(var i=t._reactName,u=[];n!==null&&n!==a;){var s=n,r=s.alternate,c=s.stateNode;if(s=s.tag,r!==null&&r===a)break;s!==5&&s!==26&&s!==27||c===null||(r=c,l?(c=Ys(n,i),c!=null&&u.unshift(Is(n,c,r))):l||(c=Ys(n,i),c!=null&&u.push(Is(n,c,r)))),n=n.return}u.length!==0&&e.push({event:t,listeners:u})}var SE=/\r\n?/g,EE=/\u0000|\uFFFD/g;function G1(e){return(typeof e=="string"?e:""+e).replace(SE,`
`).replace(EE,"")}function By(e,t){return t=G1(t),G1(e)===t}function ut(e,t,n,a,l,i){switch(n){case"children":if(typeof a=="string")t==="body"||t==="textarea"&&a===""||xr(e,a);else if(typeof a=="number"||typeof a=="bigint")t!=="body"&&xr(e,""+a);else return;break;case"className":Vc(e,"class",a);break;case"tabIndex":Vc(e,"tabindex",a);break;case"dir":case"role":case"viewBox":case"width":case"height":Vc(e,n,a);break;case"style":Db(e,a,i);return;case"data":if(t!=="object"){Vc(e,"data",a);break}case"src":case"href":if(a===""&&(t!=="a"||n!=="href")){e.removeAttribute(n);break}if(a==null||typeof a=="function"||typeof a=="symbol"||typeof a=="boolean"){e.removeAttribute(n);break}a=sf(a),e.setAttribute(n,a);break;case"action":case"formAction":if(typeof a=="function"){e.setAttribute(n,"javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");break}else typeof i=="function"&&(n==="formAction"?(t!=="input"&&ut(e,t,"name",l.name,l,null),ut(e,t,"formEncType",l.formEncType,l,null),ut(e,t,"formMethod",l.formMethod,l,null),ut(e,t,"formTarget",l.formTarget,l,null)):(ut(e,t,"encType",l.encType,l,null),ut(e,t,"method",l.method,l,null),ut(e,t,"target",l.target,l,null)));if(a==null||typeof a=="symbol"||typeof a=="boolean"){e.removeAttribute(n);break}a=sf(a),e.setAttribute(n,a);break;case"onClick":a!=null&&(e.onclick=Kl);return;case"onScroll":a!=null&&Ge("scroll",e);return;case"onScrollEnd":a!=null&&Ge("scrollend",e);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(N(61));if(n=a.__html,n!=null){if(l.children!=null)throw Error(N(60));i?.__html!==n&&(e.innerHTML=n)}}break;case"multiple":e.multiple=a&&typeof a!="function"&&typeof a!="symbol";break;case"muted":e.muted=a&&typeof a!="function"&&typeof a!="symbol";break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"defaultValue":case"defaultChecked":case"innerHTML":case"ref":break;case"autoFocus":break;case"xlinkHref":if(a==null||typeof a=="function"||typeof a=="boolean"||typeof a=="symbol"){e.removeAttribute("xlink:href");break}n=sf(a),e.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",n);break;case"contentEditable":case"spellCheck":case"draggable":case"value":case"autoReverse":case"externalResourcesRequired":case"focusable":case"preserveAlpha":a!=null&&typeof a!="function"&&typeof a!="symbol"?e.setAttribute(n,a):e.removeAttribute(n);break;case"inert":case"allowFullScreen":case"async":case"autoPlay":case"controls":case"credentialless":case"default":case"defer":case"disabled":case"disablePictureInPicture":case"disableRemotePlayback":case"formNoValidate":case"hidden":case"loop":case"noModule":case"noValidate":case"open":case"playsInline":case"readOnly":case"required":case"reversed":case"scoped":case"seamless":case"itemScope":a&&typeof a!="function"&&typeof a!="symbol"?e.setAttribute(n,""):e.removeAttribute(n);break;case"capture":case"download":a===!0?e.setAttribute(n,""):a!==!1&&a!=null&&typeof a!="function"&&typeof a!="symbol"?e.setAttribute(n,a):e.removeAttribute(n);break;case"cols":case"rows":case"size":case"span":a!=null&&typeof a!="function"&&typeof a!="symbol"&&!isNaN(a)&&1<=a?e.setAttribute(n,a):e.removeAttribute(n);break;case"rowSpan":case"start":a==null||typeof a=="function"||typeof a=="symbol"||isNaN(a)?e.removeAttribute(n):e.setAttribute(n,a);break;case"popover":Ge("beforetoggle",e),Ge("toggle",e),rf(e,"popover",a);break;case"xlinkActuate":pi(e,"http://www.w3.org/1999/xlink","xlink:actuate",a);break;case"xlinkArcrole":pi(e,"http://www.w3.org/1999/xlink","xlink:arcrole",a);break;case"xlinkRole":pi(e,"http://www.w3.org/1999/xlink","xlink:role",a);break;case"xlinkShow":pi(e,"http://www.w3.org/1999/xlink","xlink:show",a);break;case"xlinkTitle":pi(e,"http://www.w3.org/1999/xlink","xlink:title",a);break;case"xlinkType":pi(e,"http://www.w3.org/1999/xlink","xlink:type",a);break;case"xmlBase":pi(e,"http://www.w3.org/XML/1998/namespace","xml:base",a);break;case"xmlLang":pi(e,"http://www.w3.org/XML/1998/namespace","xml:lang",a);break;case"xmlSpace":pi(e,"http://www.w3.org/XML/1998/namespace","xml:space",a);break;case"is":rf(e,"is",a);break;case"innerText":case"textContent":return;default:if(!(2<n.length)||n[0]!=="o"&&n[0]!=="O"||n[1]!=="n"&&n[1]!=="N")n=Vw.get(n)||n,rf(e,n,a);else return}Qe=!0}function qh(e,t,n,a,l,i){switch(n){case"style":Db(e,a,i);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(N(61));if(n=a.__html,n!=null){if(l.children!=null)throw Error(N(60));i?.__html!==n&&(e.innerHTML=n)}}break;case"children":if(typeof a=="string")xr(e,a);else if(typeof a=="number"||typeof a=="bigint")xr(e,""+a);else return;break;case"onScroll":a!=null&&Ge("scroll",e);return;case"onScrollEnd":a!=null&&Ge("scrollend",e);return;case"onClick":a!=null&&(e.onclick=Kl);return;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"innerHTML":case"ref":return;case"innerText":case"textContent":return;default:if(!Rb.hasOwnProperty(n))e:{if(n[0]==="o"&&n[1]==="n"&&(l=n.endsWith("Capture"),i=n.slice(2,l?n.length-7:void 0),t=e[Aa]||null,t=t!=null?t[n]:null,typeof t=="function"&&e.removeEventListener(i,t,l),typeof a=="function")){typeof t!="function"&&t!==null&&(n in e?e[n]=null:e.hasAttribute(n)&&e.removeAttribute(n)),e.addEventListener(i,a,l);break e}Qe=!0,n in e?e[n]=a:a===!0?e.setAttribute(n,""):rf(e,n,a)}return}Qe=!0}function kn(e,t,n){switch(t){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"img":Ge("error",e),Ge("load",e);var a=!1,l=!1,i;for(i in n)if(n.hasOwnProperty(i)){var u=n[i];if(u!=null)switch(i){case"src":a=!0;break;case"srcSet":l=!0;break;case"children":case"dangerouslySetInnerHTML":throw Error(N(137,t));default:ut(e,t,i,u,n,null)}}l&&ut(e,t,"srcSet",n.srcSet,n,null),a&&ut(e,t,"src",n.src,n,null);return;case"input":Ge("invalid",e);var s=i=u=l=null,r=null,c=null;for(a in n)if(n.hasOwnProperty(a)){var d=n[a];if(d!=null)switch(a){case"name":l=d;break;case"type":u=d;break;case"checked":r=d;break;case"defaultChecked":c=d;break;case"value":i=d;break;case"defaultValue":s=d;break;case"children":case"dangerouslySetInnerHTML":if(d!=null)throw Error(N(137,t));break;default:ut(e,t,a,d,n,null)}}zb(e,i,s,r,c,u,l,!1);return;case"select":Ge("invalid",e),a=u=i=null;for(l in n)if(n.hasOwnProperty(l)&&(s=n[l],s!=null))switch(l){case"value":i=s;break;case"defaultValue":u=s;break;case"multiple":a=s;default:ut(e,t,l,s,n,null)}t=i,n=u,e.multiple=!!a,t!=null?sr(e,!!a,t,!1):n!=null&&sr(e,!!a,n,!0);return;case"textarea":Ge("invalid",e),i=l=a=null;for(u in n)if(n.hasOwnProperty(u)&&(s=n[u],s!=null))switch(u){case"value":a=s;break;case"defaultValue":l=s;break;case"children":i=s;break;case"dangerouslySetInnerHTML":if(s!=null)throw Error(N(91));break;default:ut(e,t,u,s,n,null)}_b(e,a,l,i);return;case"option":for(r in n)n.hasOwnProperty(r)&&(a=n[r],a!=null)&&(r==="selected"?e.selected=a&&typeof a!="function"&&typeof a!="symbol":ut(e,t,r,a,n,null));return;case"dialog":Ge("beforetoggle",e),Ge("toggle",e),Ge("cancel",e),Ge("close",e);break;case"iframe":case"object":Ge("load",e);break;case"video":case"audio":for(a=0;a<Js.length;a++)Ge(Js[a],e);break;case"image":Ge("error",e),Ge("load",e);break;case"details":Ge("toggle",e);break;case"embed":case"source":case"link":Ge("error",e),Ge("load",e);case"area":case"base":case"br":case"col":case"hr":case"keygen":case"meta":case"param":case"track":case"wbr":case"menuitem":for(c in n)if(n.hasOwnProperty(c)&&(a=n[c],a!=null))switch(c){case"children":case"dangerouslySetInnerHTML":throw Error(N(137,t));default:ut(e,t,c,a,n,null)}return;default:if(lm(t)){for(d in n)n.hasOwnProperty(d)&&(a=n[d],a!==void 0&&qh(e,t,d,a,n,void 0));return}}for(s in n)n.hasOwnProperty(s)&&(a=n[s],a!=null&&ut(e,t,s,a,n,null))}var TE={};function ME(e,t,n,a){switch(t){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"input":var l=null,i=null,u=null,s=null,r=null,c=null,d=null;for(g in n){var h=n[g];if(n.hasOwnProperty(g)&&h!=null)switch(g){case"checked":break;case"value":break;case"defaultValue":r=h;default:a.hasOwnProperty(g)||ut(e,t,g,null,a,h)}}for(var m in a){var g=a[m];if(h=n[m],a.hasOwnProperty(m)&&(g!=null||h!=null))switch(m){case"type":g!==h&&(Qe=!0),i=g;break;case"name":g!==h&&(Qe=!0),l=g;break;case"checked":g!==h&&(Qe=!0),c=g;break;case"defaultChecked":g!==h&&(Qe=!0),d=g;break;case"value":g!==h&&(Qe=!0),u=g;break;case"defaultValue":g!==h&&(Qe=!0),s=g;break;case"children":case"dangerouslySetInnerHTML":if(g!=null)throw Error(N(137,t));break;default:g!==h&&ut(e,t,m,g,a,h)}}eh(e,u,s,r,c,d,i,l);return;case"select":g=u=s=m=null;for(i in n)if(r=n[i],n.hasOwnProperty(i)&&r!=null)switch(i){case"value":break;case"multiple":g=r;default:a.hasOwnProperty(i)||ut(e,t,i,null,a,r)}for(l in a)if(i=a[l],r=n[l],a.hasOwnProperty(l)&&(i!=null||r!=null))switch(l){case"value":i!==r&&(Qe=!0),m=i;break;case"defaultValue":i!==r&&(Qe=!0),s=i;break;case"multiple":i!==r&&(Qe=!0),u=i;default:i!==r&&ut(e,t,l,i,a,r)}t=s,n=u,a=g,m!=null?sr(e,!!n,m,!1):!!a!=!!n&&(t!=null?sr(e,!!n,t,!0):sr(e,!!n,n?[]:"",!1));return;case"textarea":g=m=null;for(s in n)if(l=n[s],n.hasOwnProperty(s)&&l!=null&&!a.hasOwnProperty(s))switch(s){case"value":break;case"children":break;default:ut(e,t,s,null,a,l)}for(u in a)if(l=a[u],i=n[u],a.hasOwnProperty(u)&&(l!=null||i!=null))switch(u){case"value":l!==i&&(Qe=!0),m=l;break;case"defaultValue":l!==i&&(Qe=!0),g=l;break;case"children":break;case"dangerouslySetInnerHTML":if(l!=null)throw Error(N(91));break;default:l!==i&&ut(e,t,u,l,a,i)}Ob(e,m,g);return;case"option":for(var M in n)m=n[M],n.hasOwnProperty(M)&&m!=null&&!a.hasOwnProperty(M)&&(M==="selected"?e.selected=!1:ut(e,t,M,null,a,m));for(r in a)m=a[r],g=n[r],a.hasOwnProperty(r)&&m!==g&&(m!=null||g!=null)&&(r==="selected"?(m!==g&&(Qe=!0),e.selected=m&&typeof m!="function"&&typeof m!="symbol"):ut(e,t,r,m,a,g));return;case"img":case"link":case"area":case"base":case"br":case"col":case"embed":case"hr":case"keygen":case"meta":case"param":case"source":case"track":case"wbr":case"menuitem":for(var A in n)m=n[A],n.hasOwnProperty(A)&&m!=null&&!a.hasOwnProperty(A)&&ut(e,t,A,null,a,m);for(c in a)if(m=a[c],g=n[c],a.hasOwnProperty(c)&&m!==g&&(m!=null||g!=null))switch(c){case"children":case"dangerouslySetInnerHTML":if(m!=null)throw Error(N(137,t));break;default:ut(e,t,c,m,a,g)}return;default:if(lm(t)){for(var B in n)m=n[B],n.hasOwnProperty(B)&&m!==void 0&&!a.hasOwnProperty(B)&&qh(e,t,B,void 0,a,m);for(d in a)m=a[d],g=n[d],!a.hasOwnProperty(d)||m===g||m===void 0&&g===void 0||qh(e,t,d,m,a,g);return}}for(var v in n)m=n[v],n.hasOwnProperty(v)&&m!=null&&!a.hasOwnProperty(v)&&ut(e,t,v,null,a,m);for(h in a)m=a[h],g=n[h],!a.hasOwnProperty(h)||m===g||m==null&&g==null||ut(e,t,h,m,a,g)}function H1(e){switch(e){case"css":case"script":case"font":case"img":case"image":case"input":case"link":return!0;default:return!1}}function RE(){if(typeof performance.getEntriesByType=="function"){for(var e=0,t=0,n=performance.getEntriesByType("resource"),a=0;a<n.length;a++){var l=n[a],i=l.transferSize,u=l.initiatorType,s=l.duration;if(i&&s&&H1(u)){for(u=0,s=l.responseEnd,a+=1;a<n.length;a++){var r=n[a],c=r.startTime;if(c>s)break;var d=r.transferSize,h=r.initiatorType;d&&H1(h)&&(r=r.responseEnd,u+=d*(r<s?1:(s-c)/(r-c)))}if(--a,t+=8*(i+u)/(l.duration/1e3),e++,10<e)break}}if(0<e)return t/e/1e6}return navigator.connection&&(e=navigator.connection.downlink,typeof e=="number")?e:5}var Yh=null,Vh=null;function $s(e){return e.nodeType===9?e:e.ownerDocument}function F1(e){switch(e){case"http://www.w3.org/2000/svg":return 1;case"http://www.w3.org/1998/Math/MathML":return 2;default:return 0}}function Uy(e,t){if(e===0)switch(t){case"svg":return 1;case"math":return 2;default:return 0}return e===1&&t==="foreignObject"?0:e}function Gy(e,t,n,a){return n=$s(n).createElement(e),n[Un]=a,n[Aa]=t,kn(n,e,t),Mn(n),n}function jh(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.children=="bigint"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var Fd=null;function AE(){var e=window.event;return e&&e.type==="popstate"?e===Fd?!1:(Fd=e,!0):(Fd=null,!1)}var Vm=typeof setTimeout=="function"?setTimeout:void 0,CE=typeof clearTimeout=="function"?clearTimeout:void 0,k1=typeof Promise=="function"?Promise:void 0,X1=typeof requestAnimationFrame=="function"?requestAnimationFrame:Vm,zE=typeof queueMicrotask=="function"?queueMicrotask:typeof k1<"u"?function(e){return k1.resolve(null).then(e).catch(OE)}:Vm;function OE(e){setTimeout(function(){throw e})}function Mu(e){return e==="head"}function q1(e,t){var n=t,a=0;do{var l=n.nextSibling;if(e.removeChild(n),l&&l.nodeType===8)if(n=l.data,n==="/$"||n==="/&"){if(a===0){e.removeChild(l),Or(t);return}a--}else if(n==="$"||n==="$?"||n==="$~"||n==="$!"||n==="&")a++;else if(n==="html")Xd(e.ownerDocument.documentElement);else if(n==="head"){n=e.ownerDocument.head,Xd(n);for(var i=n.firstChild;i;){var u=i.nextSibling,s=i.nodeName;i[rc]||s==="SCRIPT"||s==="STYLE"||s==="LINK"&&i.rel.toLowerCase()==="stylesheet"||n.removeChild(i),i=u}}else n==="body"&&Xd(e.ownerDocument.body);n=l}while(n);Or(t)}function Y1(e,t){var n=e;e=0;do{var a=n.nextSibling;if(n.nodeType===1?t?(n._stashedDisplay=n.style.display,n.style.display="none"):(n.style.display=n._stashedDisplay||"",n.getAttribute("style")===""&&n.removeAttribute("style")):n.nodeType===3&&(t?(n._stashedText=n.nodeValue,n.nodeValue=""):n.nodeValue=n._stashedText||""),a&&a.nodeType===8)if(n=a.data,n==="/$"){if(e===0)break;e--}else n!=="$"&&n!=="$?"&&n!=="$~"&&n!=="$!"||e++;n=a}while(n)}function Hy(e,t,n){if(t=CSS.escape(t)!==t?"r-"+btoa(t).replace(/=/g,""):t,e.style.viewTransitionName=t,n!=null&&(e.style.viewTransitionClass=n),n=getComputedStyle(e),n.display==="inline"){if(t=e.getClientRects(),t.length===1)var a=1;else for(var l=a=0;l<t.length;l++){var i=t[l];0<i.width&&0<i.height&&a++}a===1&&(e=e.style,e.display=t.length===1?"inline-block":"block",e.marginTop="-"+n.paddingTop,e.marginBottom="-"+n.paddingBottom)}}function Fy(e,t){e=e.style,t=t.style;var n=t!=null?t.hasOwnProperty("viewTransitionName")?t.viewTransitionName:t.hasOwnProperty("view-transition-name")?t["view-transition-name"]:null:null;e.viewTransitionName=n==null||typeof n=="boolean"?"":(""+n).trim(),n=t!=null?t.hasOwnProperty("viewTransitionClass")?t.viewTransitionClass:t.hasOwnProperty("view-transition-class")?t["view-transition-class"]:null:null,e.viewTransitionClass=n==null||typeof n=="boolean"?"":(""+n).trim(),e.display==="inline-block"&&(t==null?e.display=e.margin="":(n=t.display,e.display=n==null||typeof n=="boolean"?"":n,n=t.margin,n!=null?e.margin=n:(n=t.hasOwnProperty("marginTop")?t.marginTop:t["margin-top"],e.marginTop=n==null||typeof n=="boolean"?"":n,t=t.hasOwnProperty("marginBottom")?t.marginBottom:t["margin-bottom"],e.marginBottom=t==null||typeof t=="boolean"?"":t)))}function ky(e,t,n){return n=n.ownerDocument.defaultView,{rect:e,abs:t.position==="absolute"||t.position==="fixed",clip:t.clipPath!=="none"||t.overflow!=="visible"||t.filter!=="none"||t.mask!=="none"||t.mask!=="none"||t.borderRadius!=="0px",view:0<=e.bottom&&0<=e.right&&e.top<=n.innerHeight&&e.left<=n.innerWidth}}function Qh(e){var t=e.getBoundingClientRect(),n=getComputedStyle(e);return ky(t,n,e)}function _E(e){var t=e.getBoundingClientRect();t=new DOMRect(t.x+2e4,t.y+2e4,t.width,t.height);var n=getComputedStyle(e);return ky(t,n,e)}function DE(e){return e.documentElement.clientHeight}function LE(e){this.addEventListener("load",e),this.addEventListener("error",e)}function NE(e,t,n,a,l,i,u,s,r){var c=t.nodeType===9?t:t.ownerDocument;try{var d=c.startViewTransition({update:function(){var m=c.defaultView,g=m.navigation&&m.navigation.transition,M=c.fonts.status;a();var A=[];if(M==="loaded"&&(DE(c),c.fonts.status==="loading"&&A.push(c.fonts.ready)),M=A.length,e!==null)for(var B=e.suspenseyImages,v=0,b=0;b<B.length;b++){var y=B[b];if(!y.complete){var w=y.getBoundingClientRect();if(0<w.bottom&&0<w.right&&w.top<m.innerHeight&&w.left<m.innerWidth){if(v+=Iy(y),v>Tf){A.length=M;break}y=new Promise(LE.bind(y)),A.push(y)}}}if(0<A.length)return m=Promise.race([Promise.all(A),new Promise(function(z){return setTimeout(z,500)})]).then(l,l),(g?Promise.allSettled([g.finished,m]):m).then(i,i);if(l(),g)return g.finished.then(i,i);i()},types:n});c.__reactViewTransition=d;var h=[];return d.ready.then(function(){for(var m=c.documentElement.getAnimations({subtree:!0}),g=0;g<m.length;g++){var M=m[g],A=M.effect,B=A.pseudoElement;if(B!=null&&B.startsWith("::view-transition")){h.push(M),M=A.getKeyframes();for(var v=B=void 0,b=!0,y=0;y<M.length;y++){var w=M[y],z=w.width;if(B===void 0)B=z;else if(B!==z){b=!1;break}if(z=w.height,v===void 0)v=z;else if(v!==z){b=!1;break}delete w.width,delete w.height,w.transform==="none"&&delete w.transform}b&&B!==void 0&&v!==void 0&&(A.setKeyframes(M),b=getComputedStyle(A.target,A.pseudoElement),b.width!==B||b.height!==v)&&(b=M[0],b.width=B,b.height=v,b=M[M.length-1],b.width=B,b.height=v,A.setKeyframes(M))}}u()},function(m){c.__reactViewTransition===d&&(c.__reactViewTransition=null);try{typeof m=="object"&&m!==null&&m.name==="InvalidStateError"&&(m.message==="View transition was skipped because document visibility state is hidden."||m.message==="Skipping view transition because document visibility state has become hidden."||m.message==="Skipping view transition because viewport size changed."||m.message==="Transition was aborted because of invalid state")&&(m=null),m!==null&&r(m)}finally{a(),l(),u()}}),d.finished.finally(function(){for(var m=0;m<h.length;m++)h[m].cancel();c.__reactViewTransition===d&&(c.__reactViewTransition=null),s()}),d}catch{return a(),l(),u(),null}}function Iu(e,t){this._scope=document.documentElement,this._selector="::view-transition-"+e+"("+t+")"}Iu.prototype.animate=function(e,t){return t=typeof t=="number"?{duration:t}:mt({},t),t.pseudoElement=this._selector,this._scope.animate(e,t)};Iu.prototype.getAnimations=function(){for(var e=this._scope,t=this._selector,n=e.getAnimations({subtree:!0}),a=[],l=0;l<n.length;l++){var i=n[l].effect;i!==null&&i.target===e&&i.pseudoElement===t&&a.push(n[l])}return a};Iu.prototype.getComputedStyle=function(){return getComputedStyle(this._scope,this._selector)};function Xy(e){return{name:e,group:new Iu("group",e),imagePair:new Iu("image-pair",e),old:new Iu("old",e),new:new Iu("new",e)}}function Pa(e){this._fragmentFiber=e,this._observers=this._eventListeners=null}Pa.prototype.addEventListener=function(e,t,n){var a=null,l=null;if(!(n!=null&&typeof n!="boolean"&&(a=n.signal||null,a!==null&&a.aborted))){this._eventListeners===null&&(this._eventListeners=[]);var i=this._eventListeners;if(qy(i,e,t,n)===-1){var u=this,s=t;n!=null&&typeof n!="boolean"&&n.once===!0&&(s=function(r){u.removeEventListener(e,t,n),typeof t=="function"?t.call(this,r):t.handleEvent(r)}),a!==null&&(l=u.removeEventListener.bind(u,e,t,n),a.addEventListener("abort",l,{once:!0}),l=a.removeEventListener.bind(a,"abort",l)),a=Rr(n),i.push({type:e,listener:t,optionsOrUseCapture:n,attachedListener:s,cleanup:l}),Ra(this._fragmentFiber.child,!1,BE,e,s,a)}this._eventListeners=i}};function BE(e,t,n,a){return fn(e).addEventListener(t,n,a),!1}Pa.prototype.removeEventListener=function(e,t,n){var a=this._eventListeners;if(a!==null&&(t=qy(a,e,t,n),t!==-1)){var l=a[t];n=l.attachedListener;var i=l.cleanup;l=Rr(l.optionsOrUseCapture),Ra(this._fragmentFiber.child,!1,UE,e,n,l),a.splice(t,1),i!==null&&i()}};function UE(e,t,n,a){return fn(e).removeEventListener(t,n,a),!1}function Rr(e){return e!=null&&typeof e!="boolean"&&(e.once===!0||e.signal instanceof AbortSignal)?{capture:e.capture,passive:e.passive}:e}function V1(e){return e==null?"c=0":typeof e=="boolean"?"c="+(e?"1":"0"):"c="+(e.capture?"1":"0")}function qy(e,t,n,a){if(e.length===0)return-1;a=V1(a);for(var l=0;l<e.length;l++){var i=e[l];if(i.type===t&&i.listener===n&&V1(i.optionsOrUseCapture)===a)return l}return-1}Pa.prototype.dispatchEvent=function(e){var t=ho(this._fragmentFiber);if(t===null)return!0;t=fn(t);var n=this._eventListeners;if(n!==null&&0<n.length||!e.bubbles){var a=t.nodeType===9?t.createComment(""):document.createTextNode("");if(n)for(var l=0;l<n.length;l++){var i=n[l];a.addEventListener(i.type,i.attachedListener,Rr(i.optionsOrUseCapture))}if(t.appendChild(a),e=a.dispatchEvent(e),n)for(l=0;l<n.length;l++)i=n[l],a.removeEventListener(i.type,i.attachedListener,Rr(i.optionsOrUseCapture));return t.removeChild(a),e}return t.dispatchEvent(e)};Pa.prototype.focus=function(e){Ra(this._fragmentFiber.child,!0,Yy,e,void 0,void 0)};function Yy(e,t){return e.tag===6?!1:(e=fn(e),KE(e,t))}Pa.prototype.focusLast=function(e){var t=[];Ra(this._fragmentFiber.child,!0,jm,t,void 0,void 0);for(var n=t.length-1;0<=n&&!Yy(t[n],e);n--);};function jm(e,t){return t.push(e),!1}Pa.prototype.blur=function(){var e=ho(this._fragmentFiber);e!==null&&(e=fn(e),e=$s(e).activeElement,e!==null&&Ra(this._fragmentFiber.child,!1,GE,e,void 0,void 0))};function GE(e,t){return e.tag===6?!1:(e=fn(e),e===t||e.contains(t)?(t.blur(),!0):!1)}Pa.prototype.observeUsing=function(e){this._observers===null&&(this._observers=new Set),this._observers.add(e),Ra(this._fragmentFiber.child,!1,HE,e,void 0,void 0)};function HE(e,t){return e.tag===6||(e=fn(e),t.observe(e)),!1}Pa.prototype.unobserveUsing=function(e){var t=this._observers;if(t!==null&&t.has(e)){t.delete(e),Ra(this._fragmentFiber.child,!1,FE,e,void 0,void 0);for(var n=t=0;n<Al.length;n++){var a=Al[n];a.fragmentInstance===this&&a.observer===e?e.unobserve(a.instance):Al[t++]=a}Al.length=t}};function FE(e,t){return e.tag===6||(e=fn(e),t.unobserve(e)),!1}var Al=[],kd=!1;function kE(e,t,n){Al.push({fragmentInstance:e,observer:t,instance:n}),kd||(kd=!0,PE(function(){kd=!1;var a=Al;Al=[];for(var l=0;l<a.length;l++){var i=a[l];i.observer.unobserve(i.instance)}}))}Pa.prototype.getClientRects=function(){var e=[];return Ra(this._fragmentFiber.child,!1,XE,e,void 0,void 0),e};function XE(e,t){if(e.tag===6){e=e.stateNode;var n=e.ownerDocument.createRange();n.selectNodeContents(e),t.push.apply(t,n.getClientRects())}else e=fn(e),t.push.apply(t,e.getClientRects());return!1}Pa.prototype.getRootNode=function(e){var t=ho(this._fragmentFiber);return t===null?this:fn(t).getRootNode(e)};Pa.prototype.compareDocumentPosition=function(e){var t=ho(this._fragmentFiber);if(t===null)return Node.DOCUMENT_POSITION_DISCONNECTED;var n=[];Ra(this._fragmentFiber.child,!1,jm,n,void 0,void 0);var a=fn(t);if(n.length===0){if(n=a,Ep(this._fragmentFiber)){e:{for(t=this._fragmentFiber.return;t!==null;){if(t.tag===4){t=t.stateNode.containerInfo;break e}if(t.tag===3||t.tag===5||t.tag===27)break;t=t.return}t=null}t!=null&&(n=t)}t=this._fragmentFiber;var l=a=n.compareDocumentPosition(e);return n===e?l=Node.DOCUMENT_POSITION_CONTAINS:a&Node.DOCUMENT_POSITION_CONTAINED_BY&&(n=fb(t)[1],n===null?l=Node.DOCUMENT_POSITION_PRECEDING:(e=fn(n).compareDocumentPosition(e),l=e===0||e&Node.DOCUMENT_POSITION_FOLLOWING?Node.DOCUMENT_POSITION_FOLLOWING:Node.DOCUMENT_POSITION_PRECEDING)),l|=Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC}t=fn(n[0]),l=fn(n[n.length-1]);var i=Ep(this._fragmentFiber)?t.parentElement:a;if(i==null)return Node.DOCUMENT_POSITION_DISCONNECTED;a=i.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_CONTAINED_BY,i=i.compareDocumentPosition(l)&Node.DOCUMENT_POSITION_CONTAINED_BY;var u=t.compareDocumentPosition(e),s=l.compareDocumentPosition(e),r=u&Node.DOCUMENT_POSITION_CONTAINED_BY||s&Node.DOCUMENT_POSITION_CONTAINED_BY;return s=a&&i&&u&Node.DOCUMENT_POSITION_FOLLOWING&&s&Node.DOCUMENT_POSITION_PRECEDING,t=a&&t===e||i&&l===e||r||s?Node.DOCUMENT_POSITION_CONTAINED_BY:!a&&t===e||!i&&l===e?Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC:u,t&Node.DOCUMENT_POSITION_DISCONNECTED||t&Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC||qE(t,this._fragmentFiber,n[0],n[n.length-1],e)?t:Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC};function qE(e,t,n,a,l){var i=Ju(l);if(e&Node.DOCUMENT_POSITION_CONTAINED_BY){if(n=!!i)e:{for(;i!==null;){if(i.tag===7&&(i===t||i.alternate===t)){n=!0;break e}i=i.return}n=!1}return n}if(e&Node.DOCUMENT_POSITION_CONTAINS){if(i===null)return i=l.ownerDocument,l===i||l===i.documentElement||l===i.body;e:{for(i=t,t=ho(t);i!==null;){if(!(i.tag!==5&&i.tag!==3&&i.tag!==27||i!==t&&i.alternate!==t)){i=!0;break e}i=i.return}i=!1}return i}return e&Node.DOCUMENT_POSITION_PRECEDING?((t=!!i)&&!(t=i===n)&&(t=Yd(n,i,Tp),t===null?t=!1:(Ra(t,!0,vw,i,n),i=Wo,Wo=null,t=i!==null)),t):e&Node.DOCUMENT_POSITION_FOLLOWING?((t=!!i)&&!(t=i===a)&&(t=Yd(a,i,Tp),t===null?t=!1:(Ra(t,!0,yw,i,a),i=Wo,qd=Wo=null,t=i!==null)),t):!1}function j1(e,t){var n=e.ownerDocument.createRange();n.selectNodeContents(e),e=n.getBoundingClientRect(),window.scrollTo(window.scrollX+e.left,t?window.scrollY+e.top:window.scrollY+e.bottom-window.innerHeight)}Pa.prototype.scrollIntoView=function(e){if(typeof e=="object")throw Error(N(566));var t=[];Ra(this._fragmentFiber.child,!1,jm,t,void 0,void 0);var n=e!==!1;if(t.length===0){var a=fb(this._fragmentFiber);if(a=n?a[1]||a[0]||ho(this._fragmentFiber):a[0]||a[1],a===null)return;if(a.tag===6){e=fn(a),j1(e,n);return}if(a=fn(a),a.nodeType!==9){if(a.nodeType===11){n="host"in a?a.host:null,n!==null&&n.scrollIntoView(e);return}a.scrollIntoView(e)}}for(a=n?t.length-1:0;a!==(n?-1:t.length);){var l=t[a];l.tag===6?(l=fn(l),j1(l,n)):fn(l).scrollIntoView(e),a+=n?-1:1}};function YE(e,t){return e=fn(e),Vy(e,t),!1}function Vy(e,t){e.reactFragments==null&&(e.reactFragments=new Set),e.reactFragments.add(t)}function jy(e,t){var n=t._eventListeners;if(n!==null)for(var a=0;a<n.length;a++){var l=n[a];e.addEventListener(l.type,l.attachedListener,Rr(l.optionsOrUseCapture))}e.nodeType!==3&&(n=t._observers,n!==null&&n.forEach(function(i){for(var u=0,s=0;s<Al.length;s++){var r=Al[s];(r.fragmentInstance!==t||r.observer!==i||r.instance!==e)&&(Al[u++]=r)}Al.length=u,i.observe(e)}),Vy(e,t))}function VE(e,t){var n=t._eventListeners;if(n!==null)for(var a=0;a<n.length;a++){var l=n[a];e.removeEventListener(l.type,l.attachedListener,Rr(l.optionsOrUseCapture))}e.nodeType!==3&&(n=t._observers,n!==null&&n.forEach(function(i){typeof i.rootMargin=="string"?kE(t,i,e):i.unobserve(e)}),e.reactFragments!=null&&e.reactFragments.delete(t))}function Zh(e){var t=e.firstChild;for(t&&t.nodeType===10&&(t=t.nextSibling);t;){var n=t;switch(t=t.nextSibling,n.nodeName){case"HTML":case"HEAD":case"BODY":Zh(n),a0(n);continue;case"SCRIPT":case"STYLE":continue;case"LINK":if(n.rel.toLowerCase()==="stylesheet")continue}e.removeChild(n)}}function jE(e,t,n,a){for(;e.nodeType===1;){var l=n;if(e.nodeName.toLowerCase()!==t.toLowerCase()){if(!a&&(e.nodeName!=="INPUT"||e.type!=="hidden"))break}else if(a){if(!e[rc])switch(t){case"meta":if(!e.hasAttribute("itemprop"))break;return e;case"link":if(i=e.getAttribute("rel"),i==="stylesheet"&&e.hasAttribute("data-precedence"))break;if(i!==l.rel||e.getAttribute("href")!==(l.href==null||l.href===""?null:l.href)||e.getAttribute("crossorigin")!==(l.crossOrigin==null?null:l.crossOrigin)||e.getAttribute("title")!==(l.title==null?null:l.title))break;return e;case"style":if(e.hasAttribute("data-precedence"))break;return e;case"script":if(i=e.getAttribute("src"),(i!==(l.src==null?null:l.src)||e.getAttribute("type")!==(l.type==null?null:l.type)||e.getAttribute("crossorigin")!==(l.crossOrigin==null?null:l.crossOrigin))&&i&&e.hasAttribute("async")&&!e.hasAttribute("itemprop"))break;return e;default:return e}}else if(t==="input"&&e.type==="hidden"){var i=l.name==null?null:""+l.name;if(l.type==="hidden"&&e.getAttribute("name")===i)return e}else return e;if(e=fl(e.nextSibling),e===null)break}return null}function QE(e,t,n){if(t==="")return null;for(;e.nodeType!==3;)if((e.nodeType!==1||e.nodeName!=="INPUT"||e.type!=="hidden")&&!n||(e=fl(e.nextSibling),e===null))return null;return e}function Qy(e,t){for(;e.nodeType!==8;)if((e.nodeType!==1||e.nodeName!=="INPUT"||e.type!=="hidden")&&!t||(e=fl(e.nextSibling),e===null))return null;return e}function Kh(e){return e.data==="$?"||e.data==="$~"}function Qm(e){return e.data==="$!"||e.data==="$?"&&e.ownerDocument.readyState!=="loading"}function ZE(e,t){var n=e.ownerDocument;if(e.data==="$~")e._reactRetry=t;else if(e.data!=="$?"||n.readyState!=="loading")t();else{var a=function(){t(),n.removeEventListener("DOMContentLoaded",a)};n.addEventListener("DOMContentLoaded",a),e._reactRetry=a}}function fl(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?"||t==="$~"||t==="&"||t==="F!"||t==="F")break;if(t==="/$"||t==="/&")return null}}return e}var Ph=null;function Q1(e){e=e.nextSibling;for(var t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="/$"||n==="/&"){if(t===0)return fl(e.nextSibling);t--}else n!=="$"&&n!=="$!"&&n!=="$?"&&n!=="$~"&&n!=="&"||t++}e=e.nextSibling}return null}function Z1(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="$"||n==="$!"||n==="$?"||n==="$~"||n==="&"){if(t===0)return e;t--}else n!=="/$"&&n!=="/&"||t++}e=e.previousSibling}return null}function KE(e,t){function n(){a=!0}if(e.ownerDocument.activeElement===e)return!0;var a=!1;try{e.ownerDocument.addEventListener("focus",n,!0),(e.focus||HTMLElement.prototype.focus).call(e,t)}finally{e.ownerDocument.removeEventListener("focus",n,!0)}return a}function PE(e){X1(function(){X1(function(t){return e(t)})})}function Zy(e,t,n){switch(t=$s(n),e){case"html":if(e=t.documentElement,!e)throw Error(N(452));return e;case"head":if(e=t.head,!e)throw Error(N(453));return e;case"body":if(e=t.body,!e)throw Error(N(454));return e;default:throw Error(N(451))}}function Ky(e,t,n){for(var a in n){var l=n[a];n.hasOwnProperty(a)&&l!=null&&ut(e,t,a,null,TE,l)}n.dangerouslySetInnerHTML!=null&&(e.textContent=""),e.onclick===Kl&&(e.onclick=null),a0(e)}function Xd(e){for(var t=e.attributes;t.length;)e.removeAttributeNode(t[0]);a0(e)}var dl=new Map,K1=new Set;function ec(e){if(typeof e.getRootNode=="function"){var t=e.getRootNode();if(t.nodeType===9||t.nodeType===11)return t}return e.nodeType===9?e:e.ownerDocument}var Oi=Je.d;Je.d={f:WE,r:JE,D:IE,C:$E,L:eT,m:tT,X:aT,S:nT,M:lT};function WE(){var e=Oi.f(),t=b0();return e||t}function JE(e){var t=Dr(e);t!==null&&t.tag===5&&t.type==="form"?Dv(t):Oi.r(e)}var Ur=typeof document>"u"?null:document;function Py(e,t,n){var a=Ur;if(a&&typeof t=="string"&&t){var l=rl(t);l='link[rel="'+e+'"][href="'+l+'"]',typeof n=="string"&&(l+='[crossorigin="'+n+'"]'),K1.has(l)||(K1.add(l),e={rel:e,crossOrigin:n,href:t},a.querySelector(l)===null&&(t=a.createElement("link"),kn(t,"link",e),Mn(t),a.head.appendChild(t)))}}function IE(e){Oi.D(e),Py("dns-prefetch",e,null)}function $E(e,t){Oi.C(e,t),Py("preconnect",e,t)}function eT(e,t,n){Oi.L(e,t,n);var a=Ur;if(a&&e&&t){var l='link[rel="preload"][as="'+rl(t)+'"]';t==="image"&&n&&n.imageSrcSet?(l+='[imagesrcset="'+rl(n.imageSrcSet)+'"]',typeof n.imageSizes=="string"&&(l+='[imagesizes="'+rl(n.imageSizes)+'"]')):l+='[href="'+rl(e)+'"]';var i=l;switch(t){case"style":i=Ar(e);break;case"script":i=Gr(e)}if(!(dl.has(i)||(e=mt({rel:"preload",href:t==="image"&&n&&n.imageSrcSet?void 0:e,as:t},n),dl.set(i,e),a.querySelector(l)!==null||t==="style"&&a.querySelector(mc(i))||t==="script"&&a.querySelector(gc(i))))){var u=a.createElement("link");kn(u,"link",e),t==="style"&&(u[_f]=!0,u.onload=u.onerror=function(){Tb(u)}),Mn(u),a.head.appendChild(u)}}}function tT(e,t){Oi.m(e,t);var n=Ur;if(n&&e){var a=t&&typeof t.as=="string"?t.as:"script",l='link[rel="modulepreload"][as="'+rl(a)+'"][href="'+rl(e)+'"]',i=l;switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":i=Gr(e)}if(!dl.has(i)&&(e=mt({rel:"modulepreload",href:e},t),dl.set(i,e),n.querySelector(l)===null)){switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":if(n.querySelector(gc(i)))return}a=n.createElement("link"),kn(a,"link",e),Mn(a),n.head.appendChild(a)}}}function nT(e,t,n){Oi.S(e,t,n);var a=Ur;if(a&&e){var l=rr(a).hoistableStyles,i=Ar(e);t=t||"default";var u=l.get(i);if(!u){var s={loading:0,preload:null};if(u=a.querySelector(mc(i)))s.loading=5;else{e=mt({rel:"stylesheet",href:e,"data-precedence":t},n),(n=dl.get(i))&&Zm(e,n);var r=u=a.createElement("link");Mn(r),kn(r,"link",e),r._p=new Promise(function(c,d){r.onload=c,r.onerror=d}),r.addEventListener("load",function(){s.loading|=1}),r.addEventListener("error",function(){s.loading|=2}),s.loading|=4,Sf(u,t,a)}u={type:"stylesheet",instance:u,count:1,state:s},l.set(i,u)}}}function aT(e,t){Oi.X(e,t);var n=Ur;if(n&&e){var a=rr(n).hoistableScripts,l=Gr(e),i=a.get(l);i||(i=n.querySelector(gc(l)),i||(e=mt({src:e,async:!0},t),(t=dl.get(l))&&Km(e,t),i=n.createElement("script"),Mn(i),kn(i,"link",e),n.head.appendChild(i)),i={type:"script",instance:i,count:1,state:null},a.set(l,i))}}function lT(e,t){Oi.M(e,t);var n=Ur;if(n&&e){var a=rr(n).hoistableScripts,l=Gr(e),i=a.get(l);i||(i=n.querySelector(gc(l)),i||(e=mt({src:e,async:!0,type:"module"},t),(t=dl.get(l))&&Km(e,t),i=n.createElement("script"),Mn(i),kn(i,"link",e),n.head.appendChild(i)),i={type:"script",instance:i,count:1,state:null},a.set(l,i))}}function P1(e,t,n,a){var l=(l=su.current)?ec(l):null;if(!l)throw Error(N(446));switch(e){case"meta":case"title":return null;case"style":return typeof n.precedence=="string"&&typeof n.href=="string"?(n=Ar(n.href),t=rr(l).hoistableStyles,a=t.get(n),a||(a={type:"style",instance:null,count:0,state:null},t.set(n,a)),a):{type:"void",instance:null,count:0,state:null};case"link":if(n.rel==="stylesheet"&&typeof n.href=="string"&&typeof n.precedence=="string"){e=Ar(n.href);var i=rr(l).hoistableStyles,u=i.get(e);if(u||(l=l.ownerDocument||l,u={type:"stylesheet",instance:null,count:0,state:{loading:0,preload:null}},i.set(e,u),(i=l.querySelector(mc(e)))?i._p||(u.instance=i,u.state.loading=5):(i=dl.get(e),i||(i={rel:"preload",as:"style",href:n.href,crossOrigin:n.crossOrigin,integrity:n.integrity,media:n.media,hrefLang:n.hrefLang,referrerPolicy:n.referrerPolicy},dl.set(e,i)),iT(l,e,i,u.state))),t&&a===null)throw Error(N(528,""));return u}if(t&&a!==null)throw Error(N(529,""));return null;case"script":return t=n.async,n=n.src,typeof n=="string"&&t&&typeof t!="function"&&typeof t!="symbol"?(n=Gr(n),t=rr(l).hoistableScripts,a=t.get(n),a||(a={type:"script",instance:null,count:0,state:null},t.set(n,a)),a):{type:"void",instance:null,count:0,state:null};default:throw Error(N(444,e))}}function Ar(e){return'href="'+rl(e)+'"'}function mc(e){return'link[rel="stylesheet"]['+e+"]"}function Wy(e){return mt({},e,{"data-precedence":e.precedence,precedence:null})}function iT(e,t,n,a){if(t=e.querySelector('link[rel="preload"][as="style"]['+t+"]")){if(t[_f]!==!0){a.loading=1;return}}else t=e.createElement("link"),t[_f]=!0,t.onload=t.onerror=Tb.bind(null,t),kn(t,"link",n),Mn(t),e.head.appendChild(t);a.preload=t,t.addEventListener("load",function(){return a.loading|=1}),t.addEventListener("error",function(){return a.loading|=2})}function Gr(e){return'[src="'+rl(e)+'"]'}function gc(e){return"script[async]"+e}function W1(e,t,n){if(t.count++,t.instance===null)switch(t.type){case"style":var a=e.querySelector('style[data-href~="'+rl(n.href)+'"]');if(a)return t.instance=a,Mn(a),a;var l=mt({},n,{"data-href":n.href,"data-precedence":n.precedence,href:null,precedence:null});return a=(e.ownerDocument||e).createElement("style"),Mn(a),kn(a,"style",l),Sf(a,n.precedence,e),t.instance=a;case"stylesheet":l=Ar(n.href);var i=e.querySelector(mc(l));if(i)return t.state.loading|=4,t.instance=i,Mn(i),i;a=Wy(n),(l=dl.get(l))&&Zm(a,l),i=(e.ownerDocument||e).createElement("link"),Mn(i);var u=i;return u._p=new Promise(function(s,r){u.onload=s,u.onerror=r}),kn(i,"link",a),t.state.loading|=4,Sf(i,n.precedence,e),t.instance=i;case"script":return i=Gr(n.src),(l=e.querySelector(gc(i)))?(t.instance=l,Mn(l),l):(a=n,(l=dl.get(i))&&(a=mt({},n),Km(a,l)),e=e.ownerDocument||e,l=e.createElement("script"),Mn(l),kn(l,"link",a),e.head.appendChild(l),t.instance=l);case"void":return null;default:throw Error(N(443,t.type))}else t.type==="stylesheet"&&(t.state.loading&4)===0&&(a=t.instance,t.state.loading|=4,Sf(a,n.precedence,e));return t.instance}function Sf(e,t,n){for(var a=n.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),l=a.length?a[a.length-1]:null,i=l,u=0;u<a.length;u++){var s=a[u];if(s.dataset.precedence===t)i=s;else if(i!==l)break}i?i.parentNode.insertBefore(e,i.nextSibling):(t=n.nodeType===9?n.head:n,t.insertBefore(e,t.firstChild))}function Zm(e,t){e.crossOrigin==null&&(e.crossOrigin=t.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=t.referrerPolicy),e.title==null&&(e.title=t.title)}function Km(e,t){e.crossOrigin==null&&(e.crossOrigin=t.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=t.referrerPolicy),e.integrity==null&&(e.integrity=t.integrity)}var Ef=null;function J1(e,t,n){if(Ef===null){var a=new Map,l=Ef=new Map;l.set(n,a)}else l=Ef,a=l.get(n),a||(a=new Map,l.set(n,a));if(a.has(e))return a;for(a.set(e,null),n=n.getElementsByTagName(e),l=0;l<n.length;l++){var i=n[l];if(!(i[rc]||i[Un]||e==="link"&&i.getAttribute("rel")==="stylesheet")&&i.namespaceURI!=="http://www.w3.org/2000/svg"){var u=i.getAttribute(t)||"";u=e+u;var s=a.get(u);s?s.push(i):a.set(u,[i])}}return a}function Wh(e,t,n){e=e.ownerDocument||e,e.head.insertBefore(n,t==="title"?e.querySelector("head > title"):null)}function uT(e,t,n){if(n===1||t.itemProp!=null)return!1;switch(e){case"meta":case"title":return!0;case"style":if(typeof t.precedence!="string"||typeof t.href!="string"||t.href==="")break;return!0;case"link":if(typeof t.rel!="string"||typeof t.href!="string"||t.href===""||t.onLoad||t.onError)break;return t.rel==="stylesheet"?(e=t.disabled,typeof t.precedence=="string"&&e==null):!0;case"script":if(t.async&&typeof t.async!="function"&&typeof t.async!="symbol"&&!t.onLoad&&!t.onError&&t.src&&typeof t.src=="string")return!0}return!1}function I1(e,t){return e==="img"&&t.src!=null&&t.src!==""&&t.onLoad==null&&t.loading!=="lazy"}function Jy(e){return!(e.type==="stylesheet"&&(e.state.loading&3)===0)}function Iy(e){return(e.width||100)*(e.height||100)*(typeof devicePixelRatio=="number"?devicePixelRatio:1)*.25}function $1(e,t){typeof t.decode=="function"&&(e.imgCount++,t.complete||(e.imgBytes+=Iy(t),e.suspenseyImages.push(t)),e=sT.bind(e),t.decode().then(e,e))}function oT(e,t,n,a){if(n.type==="stylesheet"&&(typeof a.media!="string"||matchMedia(a.media).matches!==!1)&&(n.state.loading&4)===0){if(n.instance===null){var l=Ar(a.href),i=t.querySelector(mc(l));if(i){t=i._p,t!==null&&typeof t=="object"&&typeof t.then=="function"&&(e.count++,e=tc.bind(e),t.then(e,e)),n.state.loading|=4,n.instance=i,Mn(i);return}i=t.ownerDocument||t,a=Wy(a),(l=dl.get(l))&&Zm(a,l),i=i.createElement("link"),Mn(i);var u=i;u._p=new Promise(function(s,r){u.onload=s,u.onerror=r}),kn(i,"link",a),n.instance=i}e.stylesheets===null&&(e.stylesheets=new Map),e.stylesheets.set(n,t),(t=n.state.preload)&&(n.state.loading&3)===0&&(e.count++,n=tc.bind(e),t.addEventListener("load",n),t.addEventListener("error",n))}}var Tf=0;function rT(e,t){return e.stylesheets&&e.count===0&&Mf(e,e.stylesheets),0<e.count||0<e.imgCount?function(n){var a=setTimeout(function(){if(e.stylesheets&&Mf(e,e.stylesheets),e.unsuspend){var i=e.unsuspend;e.unsuspend=null,i()}},6e4+t);0<e.imgBytes&&Tf===0&&(Tf=62500*RE());var l=setTimeout(function(){if(e.waitingForImages=!1,e.count===0&&(e.stylesheets&&Mf(e,e.stylesheets),e.unsuspend)){var i=e.unsuspend;e.unsuspend=null,i()}},(e.imgBytes>Tf?50:800)+t);return e.unsuspend=n,function(){e.unsuspend=null,clearTimeout(a),clearTimeout(l)}}:null}function $y(e){if(e.count===0&&(e.imgCount===0||!e.waitingForImages)){if(e.stylesheets)Mf(e,e.stylesheets);else if(e.unsuspend){var t=e.unsuspend;e.unsuspend=null,t()}}}function tc(){this.count--,$y(this)}function sT(){this.imgCount--,$y(this)}var e0=null;function Mf(e,t){e.stylesheets=null,e.unsuspend!==null&&(e.count++,e0=new Map,t.forEach(cT,e),e0=null,tc.call(e))}function cT(e,t){if(!(t.state.loading&4)){var n=e0.get(e);if(n)var a=n.get(null);else{n=new Map,e0.set(e,n);for(var l=e.querySelectorAll("link[data-precedence],style[data-precedence]"),i=0;i<l.length;i++){var u=l[i];(u.nodeName==="LINK"||u.getAttribute("media")!=="not all")&&(n.set(u.dataset.precedence,u),a=u)}a&&n.set(null,a)}l=t.instance,u=l.getAttribute("data-precedence"),i=n.get(u)||a,i===a&&n.set(null,l),n.set(u,l),this.count++,a=tc.bind(this),l.addEventListener("load",a),l.addEventListener("error",a),i?i.parentNode.insertBefore(l,i.nextSibling):(e=e.nodeType===9?e.head:e,e.insertBefore(l,e.firstChild)),t.state.loading|=4}}var Cr={$$typeof:Zl,Provider:null,Consumer:null,_currentValue:$u,_currentValue2:$u,_threadCount:0};function fT(e,t,n,a,l,i,u,s,r){this.tag=1,this.containerInfo=e,this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.next=this.pendingContext=this.context=this.cancelPendingCommit=null,this.callbackPriority=0,this.expirationTimes=gd(-1),this.entangledLanes=this.shellSuspendCounter=this.errorRecoveryDisabledLanes=this.expiredLanes=this.warmLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=gd(0),this.hiddenUpdates=gd(null),this.identifierPrefix=a,this.onUncaughtError=l,this.onCaughtError=i,this.onRecoverableError=u,this.pooledCache=null,this.pooledCacheLanes=0,this.formState=r,this.transitionTypes=null,this.incompleteTransitions=new Map}function e2(e,t,n,a,l,i,u,s,r,c,d,h){return e=new fT(e,t,n,u,r,c,d,h,s),t=1,i===!0&&(t|=24),i=Ta(3,null,null,t),e.current=i,i.stateNode=e,t=mm(),t.refCount++,e.pooledCache=t,t.refCount++,i.memoizedState={element:a,isDehydrated:n,cache:t},bm(i),e}function t2(e){return e?(e=lr,e):lr}function n2(e,t,n,a,l,i){l=t2(l),a.context===null?a.context=l:a.pendingContext=l,a=fu(t),a.payload={element:n},i=i===void 0?null:i,i!==null&&(a.callback=i),n=du(e,a,t),n!==null&&(Ma(n,e,t),Ls(n,e,t))}function eb(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var n=e.retryLane;e.retryLane=n!==0&&n<t?n:t}}function Pm(e,t){eb(e,t),(e=e.alternate)&&eb(e,t)}function a2(e){if(e.tag===13||e.tag===31){var t=po(e,67108864);t!==null&&Ma(t,e,67108864),Pm(e,67108864)}}function tb(e){if(e.tag===13||e.tag===31){var t=Za();t=nm(t);var n=po(e,t);n!==null&&Ma(n,e,t),Pm(e,t)}}var zr=!0;function dT(e,t,n,a){var l=ge.T;ge.T=null;var i=Je.p;try{Je.p=2,Wm(e,t,n,a)}finally{Je.p=i,ge.T=l}}function hT(e,t,n,a){var l=ge.T;ge.T=null;var i=Je.p;try{Je.p=8,Wm(e,t,n,a)}finally{Je.p=i,ge.T=l}}function Wm(e,t,n,a){if(zr){var l=Jh(a);if(l===null)Hd(e,t,a,t0,n),nb(e,a);else if(gT(l,e,t,n,a))a.stopPropagation();else if(nb(e,a),t&4&&-1<mT.indexOf(e)){for(;l!==null;){var i=Dr(l);if(i!==null)switch(i.tag){case 3:if(i=i.stateNode,i.current.memoizedState.isDehydrated){var u=Ku(i.pendingLanes);if(u!==0){var s=i;for(s.pendingLanes|=2,s.entangledLanes|=2;u;){var r=1<<31-Qa(u);s.entanglements[1]|=r,u&=~r}ti(i),(We&6)===0&&(Pf=Va()+500,hc(0,!1))}}break;case 31:case 13:s=po(i,2),s!==null&&Ma(s,i,2),b0(),Pm(i,2)}if(i=Jh(a),i===null&&Hd(e,t,a,t0,n),i===l)break;l=i}l!==null&&a.stopPropagation()}else Hd(e,t,a,null,n)}}function Jh(e){return e=im(e),Jm(e)}var t0=null;function Jm(e){if(t0=null,e=Ju(e),e!==null){var t=lc(e);if(t===null)e=null;else{var n=t.tag;if(n===13){if(e=rb(t),e!==null)return e;e=null}else if(n===31){if(e=sb(t),e!==null)return e;e=null}else if(n===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null)}}return t0=e,null}function l2(e){switch(e){case"beforetoggle":case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"seeked":case"submit":case"toggle":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"fullscreenerror":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 2;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"resize":case"scroll":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 8;case"message":switch(Cw()){case gb:return 2;case pb:return 8;case Of:case zw:return 32;case bb:return 268435456;default:return 32}default:return 32}}var Ih=!1,pu=null,bu=null,vu=null,nc=new Map,ac=new Map,nu=[],mT="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");function nb(e,t){switch(e){case"focusin":case"focusout":pu=null;break;case"dragenter":case"dragleave":bu=null;break;case"mouseover":case"mouseout":vu=null;break;case"pointerover":case"pointerout":nc.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":ac.delete(t.pointerId)}}function Ss(e,t,n,a,l,i){return e===null||e.nativeEvent!==i?(e={blockedOn:t,domEventName:n,eventSystemFlags:a,nativeEvent:i,targetContainers:[l]},t!==null&&(t=Dr(t),t!==null&&a2(t)),e):(e.eventSystemFlags|=a,t=e.targetContainers,l!==null&&t.indexOf(l)===-1&&t.push(l),e)}function gT(e,t,n,a,l){switch(t){case"focusin":return pu=Ss(pu,e,t,n,a,l),!0;case"dragenter":return bu=Ss(bu,e,t,n,a,l),!0;case"mouseover":return vu=Ss(vu,e,t,n,a,l),!0;case"pointerover":var i=l.pointerId;return nc.set(i,Ss(nc.get(i)||null,e,t,n,a,l)),!0;case"gotpointercapture":return i=l.pointerId,ac.set(i,Ss(ac.get(i)||null,e,t,n,a,l)),!0}return!1}function i2(e){var t=Ju(e.target);if(t!==null){var n=lc(t);if(n!==null){if(t=n.tag,t===13){if(t=rb(n),t!==null){e.blockedOn=t,Cp(e.priority,function(){tb(n)});return}}else if(t===31){if(t=sb(n),t!==null){e.blockedOn=t,Cp(e.priority,function(){tb(n)});return}}else if(t===3&&n.stateNode.current.memoizedState.isDehydrated){e.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Rf(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var n=Jh(e.nativeEvent);if(n===null){n=e.nativeEvent;var a=new n.constructor(n.type,n);th=a,n.target.dispatchEvent(a),th=null}else return t=Dr(n),t!==null&&a2(t),e.blockedOn=n,!1;t.shift()}return!0}function ab(e,t,n){Rf(e)&&n.delete(t)}function pT(){Ih=!1,pu!==null&&Rf(pu)&&(pu=null),bu!==null&&Rf(bu)&&(bu=null),vu!==null&&Rf(vu)&&(vu=null),nc.forEach(ab),ac.forEach(ab)}function uf(e,t){e.blockedOn===t&&(e.blockedOn=null,Ih||(Ih=!0,dn.unstable_scheduleCallback(dn.unstable_NormalPriority,pT)))}var of=null;function lb(e){of!==e&&(of=e,dn.unstable_scheduleCallback(dn.unstable_NormalPriority,function(){of===e&&(of=null);for(var t=0;t<e.length;t+=3){var n=e[t],a=e[t+1],l=e[t+2];if(typeof a!="function"){if(Jm(a||n)===null)continue;break}var i=Dr(n);i!==null&&(e.splice(t,3),t-=3,bh(i,{pending:!0,data:l,method:n.method,action:a},a,l))}}))}function Or(e){function t(r){return uf(r,e)}pu!==null&&uf(pu,e),bu!==null&&uf(bu,e),vu!==null&&uf(vu,e),nc.forEach(t),ac.forEach(t);for(var n=0;n<nu.length;n++){var a=nu[n];a.blockedOn===e&&(a.blockedOn=null)}for(;0<nu.length&&(n=nu[0],n.blockedOn===null);)i2(n),n.blockedOn===null&&nu.shift();if(n=(e.ownerDocument||e).$$reactFormReplay,n!=null)for(a=0;a<n.length;a+=3){var l=n[a],i=n[a+1],u=l[Aa]||null;if(typeof i=="function")u||lb(n);else if(u){var s=null;if(i&&i.hasAttribute("formAction")){if(l=i,u=i[Aa]||null)s=u.formAction;else if(Jm(l)!==null)continue}else s=u.action;typeof s=="function"?n[a+1]=s:(n.splice(a,3),a-=3),lb(n)}}}function u2(){function e(i){i.canIntercept&&i.info==="react-transition"&&i.intercept({handler:function(){return new Promise(function(u){return l=u})},focusReset:"manual",scroll:"manual"})}function t(){l!==null&&(l(),l=null),a||setTimeout(n,20)}function n(){if(!a&&!navigation.transition){var i=navigation.currentEntry;i&&i.url!=null&&navigation.navigate(i.url,{state:i.getState(),info:"react-transition",history:"replace"})}}if(typeof navigation=="object"){var a=!1,l=null;return navigation.addEventListener("navigate",e),navigation.addEventListener("navigatesuccess",t),navigation.addEventListener("navigateerror",t),setTimeout(n,100),function(){a=!0,navigation.removeEventListener("navigate",e),navigation.removeEventListener("navigatesuccess",t),navigation.removeEventListener("navigateerror",t),l!==null&&(l(),l=null)}}}function Im(e){this._internalRoot=e}x0.prototype.render=Im.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(N(409));var n=t.current,a=Za();n2(n,a,e,t,null,null)};x0.prototype.unmount=Im.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;n2(e.current,2,null,e,null,null),b0(),t[_r]=null}};function x0(e){this._internalRoot=e}x0.prototype.unstable_scheduleHydration=function(e){if(e){var t=Eb();e={blockedOn:null,target:e,priority:t};for(var n=0;n<nu.length&&t!==0&&t<nu[n].priority;n++);nu.splice(n,0,e),n===0&&i2(e)}};var ib=ub.version;if(ib!=="19.3.0")throw Error(N(527,ib,"19.3.0"));Je.findDOMNode=function(e){var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(N(188)):(e=Object.keys(e).join(","),Error(N(268,e)));return e=bw(t),e=e!==null?cb(e):null,e=e===null?null:e.stateNode,e};var bT={bundleType:0,version:"19.3.0",rendererPackageName:"react-dom",currentDispatcherRef:ge,reconcilerVersion:"19.3.0"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"&&(Es=__REACT_DEVTOOLS_GLOBAL_HOOK__,!Es.isDisabled&&Es.supportsFiber))try{ic=Es.inject(bT),ja=Es}catch{}var Es;w0.createRoot=function(e,t){if(!ob(e))throw Error(N(299));var n=!1,a="",l=kv,i=Xv,u=qv;return t!=null&&(t.unstable_strictMode===!0&&(n=!0),t.identifierPrefix!==void 0&&(a=t.identifierPrefix),t.onUncaughtError!==void 0&&(l=t.onUncaughtError),t.onCaughtError!==void 0&&(i=t.onCaughtError),t.onRecoverableError!==void 0&&(u=t.onRecoverableError)),t=e2(e,1,!1,null,null,n,a,null,l,i,u,u2),e[_r]=t.current,Ym(e),new Im(t)};w0.hydrateRoot=function(e,t,n){if(!ob(e))throw Error(N(299));var a=!1,l="",i=kv,u=Xv,s=qv,r=null;return n!=null&&(n.unstable_strictMode===!0&&(a=!0),n.identifierPrefix!==void 0&&(l=n.identifierPrefix),n.onUncaughtError!==void 0&&(i=n.onUncaughtError),n.onCaughtError!==void 0&&(u=n.onCaughtError),n.onRecoverableError!==void 0&&(s=n.onRecoverableError),n.formState!==void 0&&(r=n.formState)),t=e2(e,1,!0,t,n??null,a,l,r,i,u,s,u2),t.context=t2(null),n=t.current,a=Za(),a=nm(a),l=fu(a),l.callback=null,du(n,l,a),n=a,t.current.lanes=n,oc(t,n),ti(t),e[_r]=t.current,Ym(e),new x0(t)};w0.version="19.3.0"});var c2=Fl((fM,s2)=>{"use strict";function r2(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(r2)}catch(e){console.error(e)}}r2(),s2.exports=o2()});var Y2=Fl(R0=>{"use strict";/**
 * @license React
 * react-jsx-runtime.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var VT=Symbol.for("react.transitional.element"),jT=Symbol.for("react.fragment");function q2(e,t,n){var a=null;if(n!==void 0&&(a=""+n),t.key!==void 0&&(a=""+t.key),"key"in t){n={};for(var l in t)l!=="key"&&(n[l]=t[l])}else n=t;return t=n.ref,{$$typeof:VT,type:e,key:a,ref:t!==void 0?t:null,props:n}}R0.Fragment=jT;R0.jsx=q2;R0.jsxs=q2});var wo=Fl((bM,V2)=>{"use strict";V2.exports=Y2()});var Ux=kl(c2(),1),Gx=kl(cd(),1);var hn=kl(ps(),1);var vT=["TopLeft","TopRight","BottomRight","BottomLeft"];function f2(e,t,n){let a=e.borderRadius;if(a&&!a.includes("%")&&!a.includes(" ")&&!a.includes("/"))return Math.min(parseFloat(a)||0,t/2,n/2);let l=e.borderTopLeftRadius;return!l.includes("%")&&!l.includes(" ")&&l===e.borderTopRightRadius&&l===e.borderBottomRightRadius&&l===e.borderBottomLeftRadius?Math.min(parseFloat(l)||0,t/2,n/2):vT.map(i=>{let[u="0",s=u]=e[`border${i}Radius`].split(" ");return{x:Math.max(0,vo(u,t)),y:Math.max(0,vo(s,n))}})}var E2=e=>typeof e=="number"?e>0:e.some(t=>t.x>0&&t.y>0),yT=(e,t)=>typeof e=="number"?Math.max(0,e-t):e.map(n=>({x:Math.max(0,n.x-t),y:Math.max(0,n.y-t)})),qr=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function Di(e,t){let n=[],a=0,l=0;for(let i=0;i<e.length;i++){let u=e[i];u==="("?a++:u===")"?a--:u===t&&a===0&&(n.push(e.slice(l,i)),l=i+1)}return n.push(e.slice(l)),n.map(i=>i.trim()).filter(Boolean)}var vo=(e,t)=>e.endsWith("%")?t*parseFloat(e)/100:parseFloat(e)||0;function Hr(e,t){if(!e)return t/2;let n=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(e);return n?t*Number(n[1])/100+(n[2]==="-"?-1:1)*Number(n[3]):/^-?[\d.]/.test(e)?vo(e,t):e==="left"||e==="top"?0:e==="right"||e==="bottom"?t:t/2}function ag(e,t,n){let[a,l,i,u]=Di(e," ");return u?[a==="right"?t-Hr(l,t):Hr(l,t),i==="bottom"?n-Hr(u,n):Hr(u,n)]:((a==="top"||a==="bottom"||l==="left"||l==="right")&&([a,l]=[l,a]),[Hr(a,t),Hr(l,n)])}var d2=new WeakMap;function kr(e,t=""){let n=d2.get(e);if(n&&n.key===t)return n.ok;let a=!1;try{let l=document.createElement("canvas");l.width=l.height=1;let i=l.getContext("2d",{willReadFrequently:!0});i&&(i.drawImage(e,0,0,1,1),i.getImageData(0,0,1,1),a=!0)}catch{}return d2.set(e,{key:t,ok:a}),a}var $m=new WeakMap;function lg(e,t){if(e.complete)return e.naturalWidth>0;if(!t)return!1;let n=$m.get(e);if(!n){let a=n=new Set;$m.set(e,a),e.addEventListener("load",()=>{$m.delete(e),a.forEach(l=>l())},{once:!0})}return n.add(t),!1}var xT=e=>{try{let t=new URL(e,location.href);return t.protocol==="data:"||t.protocol==="blob:"||t.origin===location.origin}catch{return!1}},S0=new Map;function T2(e){let t=S0.get(e);return t||(S0.size>200&&S0.clear(),t=new Image,xT(e)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=e,S0.set(e,t)),t}function h2(e,t,n,a,l,i,u){let s=u.objectFit,r=l.w,c=l.h;if(s!=="fill"){let g=Math.min(l.w/n,l.h/a),M=s==="cover"?Math.max(l.w/n,l.h/a):s==="none"?1:s==="scale-down"?Math.min(1,g):g;r=n*M,c=a*M}let[d,h]=ag(u.objectPosition,l.w-r,l.h-c),m=E2(i)||r>l.w+.5||c>l.h+.5;m&&(e.save(),e.beginPath(),e.roundRect(l.x,l.y,l.w,l.h,i),e.clip()),e.drawImage(t,l.x+d,l.y+h,r,c),m&&e.restore()}var m2=new WeakMap,g2=!1;function wT(e,t,n,a,l,i){if(g2)return;let u=`${n}|${i}|${Math.round(a.w)}x${Math.round(a.h)}`,s=m2.get(t);if(!s||s.key!==u){let r=t.cloneNode(!0),c=[t,...t.querySelectorAll("*")],d=[r,...r.querySelectorAll("*")];c.forEach((m,g)=>{let M=getComputedStyle(m),A=d[g];A.removeAttribute("class"),A.style.fill=M.fill,A.style.stroke=M.stroke,A.style.animation="none"}),r.setAttribute("xmlns","http://www.w3.org/2000/svg"),r.setAttribute("width",String(a.w)),r.setAttribute("height",String(a.h)),r.style.color=n;let h=new Image;h.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(r))}`,s={key:u,image:h},m2.set(t,s),t.querySelector(":not(g, path, circle, ellipse, rect, line, polyline, polygon, title)")||A2.add(h)}lg(s.image,l)&&(kr(s.image)?e.drawImage(s.image,a.x,a.y,a.w,a.h):g2=!0)}function p2(e,t){let n=[];for(let a of e){let l=Di(a," "),i=[];for(;l.length&&/^-?[\d.]+(%|px)$/.test(l[l.length-1]);)i.unshift(l.pop());if(!l.length)continue;let u=l.join(" ").replace(/currentcolor/gi,t);i.length||n.push({color:u,at:null,px:!1});for(let s of i)n.push({color:u,at:parseFloat(s),px:s.endsWith("px")})}return n.length>1?n:null}function M2(e,t){let n=/^url\((['"]?)(.*)\1\)$/.exec(e);if(n)return{kind:"url",src:n[2]};let a=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(e);if(!a)return null;let l=!!a[1],i=Di(a[3],","),u=i[0]??"",s=u.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),r=s===""&&u!=="";if(a[2]==="linear"){let M=Math.PI,A="",B=r;if(/^to\s/.test(s)){let b=/top/.test(s)?"t":/bottom/.test(s)?"b":"",y=/left/.test(s)?"l":/right/.test(s)?"r":"";b&&y?A=b+y:M={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[b||y]??Math.PI,B=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(s)){let b=parseFloat(s);M=s.endsWith("turn")?b*Math.PI*2:s.endsWith("grad")?b*Math.PI/200:s.endsWith("rad")?b:b*Math.PI/180,B=!0}let v=p2(B?i.slice(1):i,t);return v&&{kind:"linear",repeating:l,stops:v,angle:M,corner:A}}let c=r||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(s),[d="",h="center"]=c?s.split(/\s*\bat\s+/):[],m=d.match(/-?[\d.]+(px|%)/g)??[],g=p2(c?i.slice(1):i,t);return g&&{kind:"radial",repeating:l,stops:g,circle:/circle/.test(d)||m.length===1,extent:/(closest|farthest)-(side|corner)/.exec(d)?.[0]??"farthest-corner",size:m,at:h}}var E0=new Map;function ST(e){let t=e.backgroundImage,n=/currentcolor/i.test(t)?`${t}|${e.color}`:t,a=E0.get(n);return a||(E0.size>300&&E0.clear(),a=Di(t,",").map(l=>M2(l,e.color)),E0.set(n,a)),a}function b2(e){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(e);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let n=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(e);return n?`${n[1]} / 0)`:e}function v2(e,t,n,a=1){let l=e.map(d=>d.at===null?null:d.px?d.at/Math.max(t,1e-6):d.at/100);l[0]===null&&(l[0]=0),l[l.length-1]===null&&(l[l.length-1]=1);for(let d=1;d<l.length;d++){if(l[d]===null){let h=d;for(;l[h]===null;)h++;let m=l[d-1],g=Math.max(l[h],m);for(let M=d;M<h;M++)l[M]=m+(g-m)*(M-d+1)/(h-d+1)}l[d]=Math.max(l[d],l[d-1])}let i=[];e.forEach((d,h)=>{let m=l[h],g=e[h-1],M=e[h+1],A=!qr(d.color),B=A&&!!g&&qr(g.color),v=A&&!!M&&qr(M.color);B&&i.push([m,b2(g.color)]),v&&i.push([m,b2(M.color)]),!B&&!v&&i.push([m,d.color])});let u=i[0][0],s=i[i.length-1][0],r=s-u;if(n&&r>1e-4){let d=Math.floor(-u/r),h=Math.ceil((a-u)/r)-d;if(h>200)return null;let m=i;i=[];for(let g=d;g<d+h;g++)for(let[M,A]of m)i.push([M+g*r,A]);u+=d*r,s=u+h*r}let c=Math.max(s-u,.02/Math.max(t,1e-6));return{from:u,to:u+c,stops:i.map(([d,h])=>[Math.min(1,Math.max(0,(d-u)/c)),h])}}var y2=(e,t)=>{for(let[n,a]of t)Li(n),Li(a),e.addColorStop(n,a)};function R2(e,t,n,a){if(t.kind==="linear"){let M=t.angle;if(t.corner){let R=Math.atan2(a,n);M={tr:R,br:Math.PI-R,bl:Math.PI+R,tl:-R}[t.corner]??R}let A=Math.sin(M),B=Math.cos(M),v=Math.abs(n*A)+Math.abs(a*B),b=v2(t.stops,v,t.repeating);if(!b)return;let y=R=>n/2+A*v*(R-.5),w=R=>a/2-B*v*(R-.5),z=e.createLinearGradient(y(b.from),w(b.from),y(b.to),w(b.to));y2(z,b.stops),e.fillStyle=z,e.fillRect(0,0,n,a);return}let[l,i]=ag(t.at,n,a),u=[Math.abs(l),Math.abs(n-l)],s=[Math.abs(i),Math.abs(a-i)],r=t.extent.startsWith("closest")?Math.min:Math.max,c=r(...u),d=r(...s);if(t.size.length?(c=vo(t.size[0],n),d=t.size[1]?vo(t.size[1],a):c):t.circle?c=d=t.extent.endsWith("corner")?Math.hypot(c,d):r(c,d):t.extent.endsWith("corner")&&(c*=Math.SQRT2,d*=Math.SQRT2),c<.01||d<.01)return;let h=v2(t.stops,c,t.repeating,Math.hypot(Math.max(...u)/c,Math.max(...s)/d));if(!h)return;let m=Math.max(0,c*h.from),g=e.createRadialGradient(0,0,m,0,0,Math.max(c*h.to,m+.001));y2(g,h.stops),e.save(),e.translate(l,i),e.scale(1,d/c),e.fillStyle=g,e.fillRect(-l,-i*c/d,n,a*c/d),e.restore()}function ET(e,t,n,a,l){let i=ST(t),u=Di(t.backgroundSize,","),s=Di(t.backgroundPosition,","),r=Di(t.backgroundRepeat,",");for(let c=i.length-1;c>=0;c--){let d=i[c];if(!d)continue;let h=null,m=n.w,g=n.h;if(d.kind==="url"){if(h=T2(d.src),!lg(h,l)||!kr(h))continue;m=h.naturalWidth,g=h.naturalHeight}let M=u[c%u.length]??"auto";if(M==="cover"||M==="contain"){let pe=(M==="cover"?Math.max:Math.min)(n.w/m,n.h/g);m*=pe,g*=pe}else{let[pe="auto",Se="auto"]=Di(M," "),fe=m/g;pe!=="auto"&&(m=vo(pe,n.w)),Se!=="auto"&&(g=vo(Se,n.h)),h&&pe!=="auto"&&Se==="auto"&&(g=m/fe),h&&pe==="auto"&&Se!=="auto"&&(m=g*fe)}if(!(m>=.5&&g>=.5))continue;let[A,B]=ag(s[c%s.length]??"0% 0%",n.w-m,n.h-g),v=r[c%r.length]??"repeat",[b,y=b]=v.split(" "),w=v!=="repeat-y"&&b!=="no-repeat",z=v!=="repeat-x"&&y!=="no-repeat",R=n.x+A,O=n.y+B,C=w?Math.floor((a.x-R)/m):0,F=w?Math.floor((a.x+a.w-R-.01)/m):0,H=z?Math.floor((a.y-O)/g):0,ve=z?Math.floor((a.y+a.h-O-.01)/g):0;if(!((F-C+1)*(ve-H+1)>400))try{for(let pe=H;pe<=ve;pe++)for(let Se=C;Se<=F;Se++)e.save(),e.translate(R+Se*m,O+pe*g),h?e.drawImage(h,0,0,m,g):R2(e,d,m,g),e.restore()}catch{e.restore()}}}var Xr,ng=e=>{e.restore(),Xr=void 0};function TT(e,t,n,a,l,i,u,s){let r=t.textContent??"",c=r.replace(/\s+/g," ").trim();if(!c)return;s.selectNodeContents(t);let d=[...s.getClientRects()].filter(w=>w.width>.5);if(!d.some(u))return;let h=n.textTransform;h==="uppercase"?c=c.toLocaleUpperCase(i):h==="lowercase"?c=c.toLocaleLowerCase(i):h==="capitalize"&&(c=c.replace(/(^|\s)(\S)/g,(w,z,R)=>z+R.toUpperCase()));let m=n.direction==="rtl";e.direction=m?"rtl":"ltr",e.textAlign="left",e.fillStyle=n.color,e.textBaseline="alphabetic";let g=`${n.fontStyle} ${n.fontWeight} ${n.fontSize} ${n.fontFamily}`,M=n.letterSpacing;if(Xr?.font!==g||Xr.spacing!==M){e.font=g,"letterSpacing"in e&&(e.letterSpacing=M==="normal"?"0px":M);let w=e.measureText("Hgİş");Xr={font:g,spacing:M,ascent:w.fontBoundingBoxAscent,descent:w.fontBoundingBoxDescent,space:e.measureText(" ").width}}let{ascent:A,descent:B,space:v}=Xr,b=c.split(" "),y=0;return d.forEach((w,z)=>{let R="";if(z===d.length-1)R=b.slice(y).join(" ");else for(;y<b.length;){let F=R?`${R} ${b[y]}`:b[y];if(R&&e.measureText(F).width>w.width+1)break;R=F,y++}if(!R||!u(w))return;let O=z===0&&!m&&/^\s/.test(r)&&w.width-e.measureText(R).width>v*.5?v:0,C=w.top-l+(w.height-(A+B))/2+A;e.fillText(R,w.left-a+O,C)}),d}var _i;function MT(e,t,n,a){let l=e.getTransform(),i=l.a,u=l.d,s=Math.max(0,Math.floor(t.x*i+l.e)),r=Math.max(0,Math.floor(t.y*u+l.f)),c=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*i+l.e))-s,d=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*u+l.f))-r;if(c<1||d<1)return;let h=Math.ceil(a*i*3);_i??=document.createElement("canvas"),_i.width=c+2*h,_i.height=d+2*h;let m=_i.getContext("2d");m&&(m.imageSmoothingEnabled=!1,m.drawImage(e.canvas,s,r,c,d,h,h,c,d),m.drawImage(_i,h,h,1,d,0,h,h,d),m.drawImage(_i,h+c-1,h,1,d,h+c,h,h,d),m.drawImage(_i,0,h,c+2*h,1,0,0,c+2*h,h),m.drawImage(_i,0,h+d-1,c+2*h,1,0,h+d,c+2*h,h),e.save(),e.beginPath(),e.roundRect(t.x,t.y,t.w,t.h,n),e.clip(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.clearRect(s,r,c,d),e.filter=`blur(${a*i}px)`,e.drawImage(_i,s-h,r-h),e.restore())}function RT(e,t){let n=e.maskImage||e.webkitMaskImage;if(!n||n==="none"||!n.includes("gradient(")||Di(n,",").length!==1)return null;let a=e.maskSize||"auto",l=e.maskPosition||"0% 0%";if(a!=="auto"&&a!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(l))return null;let u=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(n)?t.w:t.h,s=n.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(c,d,h,m)=>`${u*Number(d)/100+(h==="-"?-1:1)*Number(m)}px`);if(s.includes("calc("))return null;let r=M2(s,e.color);return r&&r.kind!=="url"?r:null}var AT=[],eg=0;function CT(e,t,n,a){let l=e.getTransform(),i=Math.max(0,Math.floor(t.x*l.a+l.e)),u=Math.max(0,Math.floor(t.y*l.d+l.f)),s=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*l.a+l.e))-i,r=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*l.d+l.f))-u;if(s<1||r<1)return;let c=AT[eg]??=[document.createElement("canvas"),document.createElement("canvas")],d=c.map(g=>(g.width=s,g.height=r,g.getContext("2d"))),[h,m]=d;if(!h||!m)return void a();h.drawImage(e.canvas,i,u,s,r,0,0,s,r),e.save(),e.beginPath(),e.rect(t.x,t.y,t.w,t.h),e.clip(),eg++;try{a()}finally{eg--,ng(e)}m.drawImage(e.canvas,i,u,s,r,0,0,s,r);try{for(let[g,M]of[[h,"destination-out"],[m,"destination-in"]])g.globalCompositeOperation=M,g.setTransform(l.a,0,0,l.d,l.e-i+t.x*l.a,l.f-u+t.y*l.d),R2(g,n,t.w,t.h),g.setTransform(1,0,0,1,0,0),g.globalCompositeOperation="source-over"}catch{return}e.save(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.filter="none",e.clearRect(i,u,s,r),e.drawImage(c[0],i,u),e.globalCompositeOperation="lighter",e.drawImage(c[1],i,u),e.restore()}var ni,Yr=0,ig=!1,Li=e=>{ni&&(ni[Yr]!==e&&(ni[Yr]=e,ig=!1),Yr++)},A2=new WeakSet,x2=e=>typeof e!="object"||e===null||A2.has(e)?e:Array.isArray(e)?JSON.stringify(e):e instanceof CanvasGradient?"gradient":e.shows??NaN,T0,zT;function OT(){let e={};for(let[t,{value:n,get:a,set:l}]of Object.entries(Object.getOwnPropertyDescriptors(CanvasRenderingContext2D.prototype)))typeof n=="function"?e[t]=(...i)=>{Li(t);for(let u of i)Li(x2(u));return n.apply(T0,i)}:a&&Object.defineProperty(e,t,{get:()=>a.call(T0),set:i=>{Li(t),Li(x2(i)),l?.call(T0,i)}});return e}function C2(e,t){return ni&&(ni.length=0),T0=e,ni=t,Yr=0,ig=!0,Li(document.documentElement.lang),document.fonts?.forEach(n=>{Li(n),Li(n.status)}),zT??=OT()}function z2(){let e=ig&&ni?.length===Yr;return ni&&(ni.length=Yr),ni=void 0,e}function _T(e,t,n){let a=t!=="static",l=(a||n)&&e.zIndex!=="auto"&&parseInt(e.zIndex,10)||0;return l?[l<0?0:3,l]:[a||e.opacity!=="1"||e.transform!=="none"||e.filter!=="none"||e.isolation==="isolate"||(e.backdropFilter||"none")!=="none"?2:1,0]}function DT(e,t){if(!e||e==="none")return null;let n=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(e);if(n){let A=new Path2D;return A.addPath(new Path2D(n[1]),new DOMMatrix().translate(t.x,t.y)),A}let a=/^inset\((.*)\)$/s.exec(e);if(!a)return null;let[l,i=""]=a[1].split(/\s+round\s+/),u=(A,B)=>A.endsWith("%")?parseFloat(A)/100*B:parseFloat(A)||0,s=l.trim().split(/\s+/),r=u(s[0],t.h),c=u(s[1]??s[0],t.w),d=u(s[2]??s[0],t.h),h=u(s[3]??s[1]??s[0],t.w),m=Math.max(0,t.w-h-c),g=Math.max(0,t.h-r-d),M=new Path2D;return M.roundRect(t.x+h,t.y+r,m,g,Math.min(i?u(i.trim().split(/\s+/)[0],Math.min(m,g)):0,m/2,g/2)),M}var LT=["Top","Right","Bottom","Left"],Fr=(e,t)=>[2*e[0]-t[0],2*e[1]-t[1]],w2=e=>e.width<=0||e.height<=0||e.width<=1&&e.height<=1,tg;function NT(e){if(tg?.of===e)return tg.is;let t;try{t=Intl.getCanonicalLocales(e)[0]}catch{}return tg={of:e,is:t},t}var S2=4;function yo(e,t,n){let{origin:a,region:l,pinnedIn:i,skip:u,onStale:s,cacheKey:r=document.documentElement.className,found:c,seen:d}=n,h=a.left,m=a.top,g=[],M=R=>!l||R.right>l.left&&R.left<l.right&&R.bottom>l.top&&R.top<l.bottom,A=NT(document.documentElement.lang),B=document.createRange();Xr=void 0;let v=R=>{let O=d?.get(R);if(O)return O.rect;let C=R.getBoundingClientRect();return d?.set(R,{rect:C}),C},b=R=>{let O=d?.get(R);return O?O.style??=getComputedStyle(R):getComputedStyle(R)},y=(R,O,C=!1,F=b(R),H="",ve)=>{if(u?.(R)||R.matches("svg,dialog,form,input,textarea,video,audio,iframe,#rows,#events,#verses,#qrFrame,.profile,[data-glass-skip]"))return;let pe=F.display;if(pe==="none"||F.visibility==="hidden")return;let Se=O*Number(F.opacity);if(Se<.01)return;if(H==="fixed"||H==="sticky"){g.push({element:R,opacity:O}),c?.pinned.push(R);return}let fe=()=>{let oe=[];if(F.contentVisibility==="hidden")return;let Te=R instanceof HTMLDetailsElement&&!R.open?R.querySelector(":scope > summary"):void 0;for(let xe of R.childNodes){if(Te!==void 0&&xe!==Te)continue;if(!(xe instanceof Element)){xe.nodeType===Node.TEXT_NODE&&/\S/.test(xe.nodeValue??"")&&oe.push({node:xe,childStyle:null,position:"",layer:1,z:0});continue}let Z=v(xe),Y=w2(Z)||!M(Z),Me=Z.width>0||Z.height>0;if(Y&&Me&&!c)continue;let Re=b(xe),Ae=Re.position;Y&&Ae!=="fixed"&&Ae!=="sticky"&&(Me||Re.display!=="contents")||oe.push({node:xe,childStyle:Re,position:Ae,rect:Z,layer:1,z:0})}if(oe.length>1){let xe=/flex|grid/.test(pe);for(let Z of oe)Z.childStyle&&([Z.layer,Z.z]=_T(Z.childStyle,Z.position,xe));oe.sort((Z,Y)=>Z.layer-Y.layer||Z.z-Y.z)}for(let{node:xe,childStyle:Z,position:Y,rect:Me}of oe)if(Z)y(xe,Se,!1,Z,Y,Me);else{e.globalAlpha=Se;let Re=TT(e,xe,F,h,m,A,M,B),Ae=c?.within;Ae&&!c.text&&Re&&qr(F.color)&&(c.text=Re.some(se=>Math.min(se.right,Ae.right)-Math.max(se.left,Ae.left)>S2&&Math.min(se.bottom,Ae.bottom)-Math.max(se.top,Ae.top)>S2))}};if(pe==="contents"){fe();return}let le=ve??v(R);if(w2(le)||!M(le))return;let Be=F.backgroundImage;if(c){if(C)c.touched=!0;else if(!c.loose){let oe=R.style;c.loose=F.animationName!=="none"||Be!=="none"&&F.backgroundAttachment.includes("fixed")||!!oe&&!!(oe.transform||oe.translate||oe.rotate||oe.scale)}}let ae={x:le.left-h,y:le.top-m,w:le.width,h:le.height},de=DT(F.clipPath,ae);de&&(e.save(),e.clip(de));try{let oe=RT(F,ae);oe?CT(e,ae,oe,()=>z(R,F,Be,le,ae,Se,fe,pe==="inline")):z(R,F,Be,le,ae,Se,fe,pe==="inline")}finally{de&&ng(e)}},w=(R,O,C,F)=>{let H=R.backgroundColor,ve=qr(H),pe=O!=="none",Se=(ve||pe)&&R.backgroundClip!=="text";if(Se&&ve&&(e.beginPath(),e.roundRect(C.x,C.y,C.w,C.h,F()),e.fillStyle=H,e.fill()),Se&&pe){let fe={...C};l&&(fe.x=Math.max(C.x,l.left-h),fe.y=Math.max(C.y,l.top-m),fe.w=Math.min(C.x+C.w,l.right-h)-fe.x,fe.h=Math.min(C.y+C.h,l.bottom-m)-fe.y);let le=R.backgroundAttachment.includes("fixed")?{x:-h,y:-m,w:innerWidth,h:innerHeight}:C;e.save(),e.beginPath(),e.roundRect(C.x,C.y,C.w,C.h,F()),e.clip(),ET(e,R,le,fe,s),e.restore()}if(R.borderWidth!=="0px"){let fe=LT.map(Z=>({width:parseFloat(R[`border${Z}Width`])||0,line:R[`border${Z}Style`],color:R[`border${Z}Color`]})),[le,Be,ae,de]=fe.map(Z=>Z.width),oe=fe.every(Z=>Z.width===le&&Z.line===fe[0].line&&Z.color===fe[0].color),Te=[[C.x,C.y],[C.x+C.w,C.y],[C.x+C.w,C.y+C.h],[C.x,C.y+C.h]],xe=[[C.x+de,C.y+le],[C.x+C.w-Be,C.y+le],[C.x+C.w-Be,C.y+C.h-ae],[C.x+de,C.y+C.h-ae]];fe.forEach(({width:Z,line:Y,color:Me},Re)=>{if(!(!(Z>0)||Y==="none"||!qr(Me)||oe&&Re>0)){if(e.save(),e.beginPath(),oe)e.roundRect(C.x+Z/2,C.y+Z/2,C.w-Z,C.h-Z,yT(F(),Z/2));else{let[Ae,se,rt,he]=[Te[Re],Te[(Re+1)%4],xe[(Re+1)%4],xe[Re]];E2(F())&&(e.roundRect(C.x,C.y,C.w,C.h,F()),e.clip(),e.beginPath());for(let[W,I]of[Fr(Ae,he),Fr(se,rt),Fr(rt,se),Fr(he,Ae)])e.lineTo(W,I);e.clip(),e.beginPath();let P=[(Ae[0]+he[0])/2,(Ae[1]+he[1])/2],Kt=[(se[0]+rt[0])/2,(se[1]+rt[1])/2];e.moveTo(...Fr(P,Kt)),e.lineTo(...Fr(Kt,P))}e.lineWidth=Z,e.strokeStyle=Me,e.setLineDash(Y==="dashed"?[4,3]:[]),e.stroke(),e.restore()}})}},z=(R,O,C,F,H,ve,pe,Se)=>{let fe,le=()=>fe??=f2(O,F.width,F.height),Be=/blur\(([\d.]+)px\)/.exec(O.backdropFilter);Be&&MT(e,H,le(),Number(Be[1])),e.globalAlpha=ve;let ae=Se?R.getClientRects():void 0;if(ae&&ae.length>1){let oe=(O.boxDecorationBreak||O.getPropertyValue("-webkit-box-decoration-break"))==="clone",Te=O.direction==="rtl",xe=0;for(let Y of ae)xe+=Y.width;let Z=0;for(let Y of ae){let Me={x:Y.left-h,y:Y.top-m,w:Y.width,h:Y.height};e.save(),e.beginPath(),e.rect(Me.x,Me.y,Me.w,Me.h),e.clip(),oe||(Me.x-=Te?xe-Z-Y.width:Z,Me.w=xe),Z+=Y.width;let Re;w(O,C,Me,()=>Re??=f2(O,Me.w,Me.h)),e.restore()}}else w(O,C,H,le);if(R instanceof SVGSVGElement){wT(e,R,O.color,H,s,r);return}if(R instanceof HTMLCanvasElement){R.settle?.(),R.width&&R.height&&kr(R)&&e.drawImage(R,H.x,H.y,H.w,H.h);return}if(R instanceof HTMLImageElement){let oe=R.currentSrc||R.src;if(!oe)return;let Te=R.complete&&R.naturalWidth&&kr(R,oe)?R:T2(oe);lg(Te,s)&&kr(Te,oe)&&h2(e,Te,Te.naturalWidth,Te.naturalHeight,H,le(),O);return}if(R instanceof HTMLVideoElement){R.readyState>=2&&R.videoWidth&&kr(R,R.currentSrc)&&h2(e,R,R.videoWidth,R.videoHeight,H,le(),O);return}if(!R.firstChild)return;let de=R!==t&&O.overflow!=="visible"&&R!==document.body&&R!==document.documentElement;de&&(e.save(),e.beginPath(),e.roundRect(H.x,H.y,H.w,H.h,le()),e.clip()),pe(),de&&ng(e)};y(t,1);for(let R=0;R<g.length;R++){if(i){let O=v(g[R].element);if(!(O.right>i.left&&O.left<i.right&&O.bottom>i.top&&O.top<i.bottom))continue}y(g[R].element,g[R].opacity,!0)}e.globalAlpha=1}function O2(e,t,n,a,l){yo(e,t,{...l,origin:n,region:{left:n.left-a,top:n.top-a,right:n.left+n.width+a,bottom:n.top+n.height+a}})}function hl(e,t,{omega:n,zeta:a},l){let i=e.x-t;if(a>.9995){let r=e.v+n*i,c=Math.exp(-n*l);e.x=t+(i+r*l)*c,e.v=(e.v-n*r*l)*c}else{let r=n*Math.sqrt(1-a*a),c=(e.v+a*n*i)/r,d=Math.exp(-a*n*l),h=Math.cos(r*l),m=Math.sin(r*l),g=(i*h+c*m)*d;e.x=t+g,e.v=d*r*(c*h-i*m)-a*n*g}let u=Math.max(1,Math.abs(t)),s=Math.abs(e.x-t)<5e-4*u&&Math.abs(e.v)<.005*u;return s&&(e.x=t,e.v=0),!s}var pc={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},ke={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},og={...pc,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},BT={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},_2={...pc,stack:3.5,hold:.5},hM={...og,stack:_2.stack,hold:_2.hold},Pn={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},_l={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},gt={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},ai={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function rg(e){return ai.on?Math.min(Math.max(ai.reach*e,ai.reachMin),Math.max(ai.reachMin,ai.reachMax)):0}var Dl={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},ug=new WeakSet;var UT="default",GT=new Set;function N2(e){UT=e,typeof document<"u"&&(e==="quick"?document.documentElement.dataset.glassTempo="quick":delete document.documentElement.dataset.glassTempo),GT.forEach(t=>t())}var B2=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function D2(e,t,n=.55){return t>0?Math.sign(e)*t*(1-1/(Math.abs(e)*n/t+1)):0}var Dt=(e,t,n)=>e+(t-e)*n,k=(e,t=0,n=1)=>Math.max(t,Math.min(n,e)),Ol=(e,t,n)=>{let a=k((n-e)/(t-e));return a*a*(3-2*a)},xo=(e,t,n)=>[Dt(e[0],t[0],n),Dt(e[1],t[1],n),Dt(e[2],t[2],n)],U2=e=>`rgb(${Math.round(e[0]*255)} ${Math.round(e[1]*255)} ${Math.round(e[2]*255)})`,HT=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function Ni(e){for(let t=e;t;t=t.parentElement){let n=getComputedStyle(t).backgroundColor;if(HT(n))return n}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var Vr=120,L2=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],FT=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,kT=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,XT=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform vec2 uAt;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
uniform vec4 uCorners, uFieldCorners;
#ifdef DROPS
uniform vec3 uDrop;
uniform vec4 uDrops[4];
uniform float uDropCount;
#endif
uniform float uNever;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform vec4 uBlobLine;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
#ifdef BEND
uniform vec2 uRadial;
uniform vec4 uBezel;
#else
const vec2 uRadial = vec2(0.0);
const vec4 uBezel = vec4(0.0);
#endif
uniform float uBezelShine;
#ifdef FACE
#ifdef TAB
uniform vec4 uTab;
#else
const vec4 uTab = vec4(0.0, 0.0, 1.0, 0.0);
#endif
uniform vec4 uFace, uFaceBend, uFaceLight, uFaceCast;
uniform float uFaceAim;
uniform vec3 uFaceMore;
uniform vec4 uFaceTint;
uniform vec2 uFaceMade;
uniform vec4 uFrame;
uniform vec2 uFrameOn;
uniform vec3 uKept;
uniform highp sampler2DArray uKeptPic;
#endif
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLook;
uniform sampler2D uFrostPic;
#ifdef PASS
uniform vec4 uFrostPass;
#else
const vec4 uFrostPass = vec4(0.0);
#endif
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
uniform float uNearFade;
out vec4 outColor;

vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
#ifdef FACE
float tabProfile(float within, float band) {
  float t = clamp(within / max(band, 1e-4), 0.0, 1.0);
  return 1.0 - sqrt(t * (2.0 - t));
}
float faceCover(float d, float px) {
  return 1.0 - smoothstep(-0.8 * px, 0.8 * px, d);
}
float faceLine(float d, float width, float px) {
  float line = 7.0 * (faceCover(d - width * 0.173, px) + faceCover(d - width * 0.827, px)) + 16.0 * faceCover(d - width * 0.5, px);
  return max(line / 30.0 - faceCover(d, px), 0.0);
}
float faceEdge(float x) {
  float a = abs(x) * 0.70710678;
  float t = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
  float t2 = t * t;
  return 0.5 * (1.0 + sign(x) * (1.0 - 1.0 / (t2 * t2)));
}
float faceLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 faceFinish(vec3 seen, vec2 n, float d, float px, vec2 light, float follow) {
  if (d <= -18.0 || follow < 0.0) return seen;
  float depth = max(-d, 0.0);
  vec2 from = normalize(mix(vec2(0.0, -1.0), uLightDir, follow) + vec2(1e-4, 0.0));
  float facing = follow > 0.0 ? dot(n, from) : -n.y;
  float flank = 1.0 - abs(facing);
  float bump = depth < 7.0 ? smoothstep(0.0, 7.0, depth) : 1.0 - smoothstep(7.0, 18.0, depth);
  seen *= 1.0 - 0.019 * (max(facing, 0.0) * bump + flank * (1.0 - smoothstep(5.0, 17.0, depth)));
  float shine = abs(facing * facing * facing);
  shine *= mix(1.0, facing > 0.0 ? 2.8 : 0.6, follow);
  seen += (1.0 - seen) * light.y * shine * max(1.0 - depth / 6.0, 0.0);
  return min(seen + light.x * shine * faceLine(-d, 1.02, px) / max(faceCover(d, px), 1e-4), vec3(1.0));
}
float faceHairline(vec3 page, vec2 n, float d, float px, vec2 dark) {
  return faceLine(d, 0.85, px) * min(dark.x * mix(dark.y, 1.0, 1.0 - abs(n.y)) / max(faceLuma(page), 0.35), 0.9);
}
vec3 tabField(vec2 p, vec2 h) {
  float r = min(h.x, h.y);
  vec2 v = p - clamp(p, r - h, h - r);
  float l = length(v);
  return vec3(l > 1e-4 ? v / l : vec2(0.0, -1.0), l - r);
}
vec2 tabUv(vec2 p) {
  return toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx * uFaceCast.w);
}
vec3 tabSeen(vec2 p, vec2 h) {
  vec3 f = tabField(p, h);
  if (f.z >= 0.0) return backdrop(tabUv(p), 0.0);
  float within = -f.z;
  float size = 2.0 * min(h.x, h.y);
  float inner = min(60.0, 0.15 * size) * uTab.x * tabProfile(within, min(0.1 * size, 20.0) * uTab.x);
  float below = 9.0 * uTab.y * tabProfile(within + inner, 36.0);
  vec3 ground = backdrop(tabUv(p + f.xy * (below * uTab.x - inner)), 0.0);
  float material = 0.2 * size * uTab.x * tabProfile(within, 0.16 * size);
  float content = 17.5 * uTab.x * tabProfile(within + material, 11.2);
  vec4 label = textureLod(uFront, tabUv((p - f.xy * (material + content)) / max(uTab.z, 1e-3)), 0.0);
  label.rgb = min(label.rgb + label.a * uTab.w * 0.62 * max(ground - 0.06, 0.0), vec3(label.a));
  return label.rgb + ground * (1.0 - label.a);
}
vec3 tabLens(vec2 p) {
  vec2 h = uHalf / (uCssPx * uFaceCast.w);
  float px = uDevicePx / (uCssPx * uFaceCast.w);
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float depth = max(-f.z, 0.0);
  vec3 seen = tabSeen(p, h);
  if (depth < 14.0) {
    vec2 way = mat2(-0.258819, 0.965926, 0.965926, 0.258819) * n * (2.0 * min(h.x, h.y) * uTab.x / 57.0);
    vec3 w1 = tabSeen(p + way, h);
    vec3 c1 = tabSeen(p - way, h);
    vec3 w2 = tabSeen(p + 2.0 * way, h);
    vec3 c2 = tabSeen(p - 2.0 * way, h);
    vec3 w3 = tabSeen(p + 3.0 * way, h);
    vec3 c3 = tabSeen(p - 3.0 * way, h);
    vec3 parted = vec3(
      (w1.r + 2.0 * w2.r + 3.0 * w3.r) / 6.0,
      (3.0 * seen.g + 2.0 * (w1.g + c1.g) + w2.g + c2.g) / 9.0,
      (c1.b + 2.0 * c2.b + 3.0 * c3.b) / 6.0);
    seen = mix(seen, parted, (1.0 - depth / 14.0) * smoothstep(0.0, px, depth) * uTab.x);
  }
  return seen;
}
vec4 tabFace(vec2 p) {
  vec2 h = uHalf / uCssPx;
  float px = uDevicePx / uCssPx;
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float d = f.z;
  float cover = faceCover(d, px);
  float dark = 0.0;
  if (cover < 1.0) {
    float sigma = mix(1.0, 3.0, uTab.x);
    float drop = tabField(p - vec2(0.0, 8.0), h).z;
    dark = 0.1 * uTab.x * (faceEdge((drop + 4.0) / sigma) - faceEdge(drop / sigma));
    dark += min((1.45 + 0.6 * abs(n.y)) * faceHairline(backdrop(toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx), 0.0), n, d, px, uFaceLight.zw), 0.95) * uTab.x * (1.0 - dark);
  }
  if (cover <= 0.0) return vec4(0.0, 0.0, 0.0, dark);
  vec3 seen = tabLens(p / uFaceCast.w);
  float depth = max(-d, 0.0);
  float weight = uTab.x * (1.0 - smoothstep(0.16, 0.4, depth / min(h.x, h.y)));
  if (weight > 0.0) {
    vec3 lit = faceFinish(seen, n, d, px, uFaceLight.xy, uFaceAim);
    lit *= 1.0 - min(faceLine(-d, px * 0.9, px) / max(cover, 1e-4), 1.0) * mix(0.16, 0.07 * (1.0 - abs(n.y)), uTab.w);
    seen = mix(seen, lit, weight);
  }
  return vec4(seen * cover, cover + dark * (1.0 - cover));
}
#endif
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
#ifdef FACE
vec2 squircleTurn(float s, float psi) {
  float from = 1.5707963 - 0.7853982 * s;
  if (s < 1e-3 || psi <= from) return vec2(1.0, 0.0);
  float span = 1.5707963 + atan(s) - from;
  float root = sqrt(1.0 + s * s);
  float m1 = s * root * span;
  float k1 = s * s * (-0.76417 + s * (0.00658 + s * (1.63745 - 0.77474 * s)));
  float k2 = s * s * (0.29963 + s * (-0.15395 + s * (0.60184 + 0.57503 * s)));
  float u = clamp((psi - from) / span, 0.0, 1.0);
  float v = 1.0 - u;
  float bump = u * u * v * v;
  float bumps = 2.0 * u * v * v - 2.0 * u * u * v;
  float at = 1.0 + u * u * ((3.0 - 2.0 * u) * (root - 1.0) + (u - 1.0) * m1) + k1 * bump + k2 * bump * u;
  float slope = u * (6.0 * v * (root - 1.0) + (3.0 * u - 2.0) * m1) + k1 * bumps + k2 * (bumps * u + bump);
  return vec2(at, slope / span);
}
float squircle(vec2 p, vec2 b, float r, float much) {
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  float edge = max(q.x, q.y) - r;
  if (r < 1e-3) return edge;
  vec2 s = clamp(b / r - 1.0, 0.0, 0.8125 * much);
  float span = length(q);
  if (span < 1e-4 || q.y < -s.y * q.x || q.x < -s.x * q.y) return edge;
  float phi = atan(q.y, q.x);
  bool top = phi > 0.7853982;
  vec2 turn = squircleTurn(top ? s.x : s.y, top ? phi : 1.5707963 - phi);
  float slope = turn.y / turn.x;
  return max((span - r * turn.x) * inversesqrt(1.0 + slope * slope), edge);
}
#endif
float bodyRect(vec2 p, vec4 r) {
#ifdef FACE
  if (uFaceMade.y > 0.0) return squircle(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z), uFaceMade.y);
#endif
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
#ifdef DROPS
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
#endif
  return body;
}
float blobRect(vec2 p) {
#ifdef FACE
  if (uFrameOn.y > 0.0) return squircle(p - uBlob.xy, uBlob.zw, uBlobShape.x, 1.0);
#endif
  return roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x);
}
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
float selfShape(vec2 p) {
  float s = bodyShape(p);
#ifdef BLOB
  if (uBlobShape.y <= 0.0) return s;
  return melt(blobRect(p), s, blobSoft(p));
#else
  return s;
#endif
}
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
float shape(vec2 p) {
  float s = selfShape(p);
#if defined(NEAR) || defined(BLOB)
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
#else
  if (uNever > 0.0) s = min(s, length(p) - uNever);
#endif
  return s;
}
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
#ifdef BLOB
  if (uBlobShape.y > 0.0) f = melt(blobRect(p), f, blobSoft(p));
#endif
#ifdef NEAR
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
#endif
  return f;
}
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, (gl_FragCoord.xy - uAt) * uFrostPass.zw).rgb;
}

#ifdef FACE
vec4 spelled(float x) {
  highp uint bits = floatBitsToUint(x);
  return vec4(uvec4(bits, bits >> 8, bits >> 16, bits >> 24) & 255u) / 255.0;
}
float kept(int colour) {
  highp uvec4 b = uvec4(texelFetch(uKeptPic, ivec3(ivec2(gl_FragCoord.xy - uAt - uKept.yz), colour), 0) * 255.0 + 0.5);
  return uintBitsToFloat(b.x | b.y << 8 | b.z << 16 | b.w << 24);
}
vec3 faceFrost(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += pow(max(backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod), vec3(0.0)), vec3(uFaceBend.w)) * w;
    total += w;
  }
  return pow(sum / total, vec3(1.0 / uFaceBend.w));
}
vec3 faceGlass(vec3 frost, vec2 local, vec2 n, float d) {
  float px = uDevicePx / uCssPx;
  float dist = d / uCssPx;
  float within = max(-dist, 0.0);
  float halfMin = min(uHalf.x, uHalf.y) / uCssPx;
  float luma = faceLuma(frost);
  float most = max(max(frost.r, frost.g), frost.b);
  float chroma = most - min(min(frost.r, frost.g), frost.b);
  float saturation = uFace.w * (1.0 - 0.38 * smoothstep(0.12, 0.72, chroma));
  vec3 seen = uFace.x > 0.0 ? clamp(vec3(uFace.x + luma * (uFace.y - uFace.z * luma)) + (frost - luma) * saturation, 0.0, 1.0) : frost;
  if (within < 1.0 && uFace.x > 0.0) {
    float outer = max(16.0, halfMin * 0.5) * tabProfile(within, max(16.0, halfMin * 0.4));
    seen = mix(seen, faceFrost(uCenter + local + n * outer * uCssPx, uFaceMore.y), 0.6 * (1.0 - within));
  }
  if (uFaceTint.a > 0.0) seen = mix(seen, clamp(uFaceTint.rgb * (0.75 + 0.5 * faceLuma(seen)), 0.0, 1.0), uFaceTint.a);
  vec3 lit = faceFinish(seen, n, dist, px, uFaceLight.xy, uFaceAim);
  bool crisp = uFaceMore.y <= 0.0;
  float reach = min(crisp ? 5.0 : 12.0, 0.6 * halfMin);
  if (within < reach && uFaceAim >= 0.0) {
    float wash = 1.0 - within / reach;
    vec2 edge = uCenter + local - n * d;
    vec2 ray = n * 60.0 * uCssPx;
    float soft = uFaceMore.y * 1.6;
    vec3 nearby;
    if (crisp) {
      vec2 side = vec2(-ray.y, ray.x) * 0.1;
      nearby = 0.24 * around(edge + ray * 0.24 - side, 0.0) + 0.22 * around(edge + ray * 0.4 + side, 0.0) + 0.2 * around(edge + ray * 0.57, 0.0) + 0.18 * around(edge + ray * 0.76 - side, 0.0) + 0.16 * around(edge + ray * 0.98 + side, 0.0);
    } else {
      vec3 far = around(edge + ray, soft);
      nearby = max(0.42 * around(edge + ray * 0.33, soft) + 0.34 * around(edge + ray * 0.66, soft) + 0.24 * far, 0.62 * far);
    }
    float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
    if (hue > 0.008) {
      vec3 delta = max(nearby - around(edge, soft), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      if (peak > 0.0) {
        float bevel = faceLine(-dist, 1.2, px) / max(faceCover(dist, px), 1e-4);
        vec2 off = (local - n * d - vec2(uBodyX, 0.0)) / uHalf;
        float glint = 1.0 - smoothstep(0.0, 0.75, abs(dot(off, vec2(-n.y, n.x))));
        lit += (1.0 - lit) * delta * (crisp ? 0.55 : inversesqrt(0.05 + peak)) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + (0.66 + 0.2 * glint) * bevel);
      }
    }
  }
  return lit;
}
#endif
void main() {
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = gl_FragCoord.xy - uAt;
  if (pre) fc *= uFrostPass.y;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);
#ifdef FACE
  bool faced = uFaceBend.x > 0.0;
  bool blends = faced && uFaceMore.x < 1.0;
  if (faced && uTab.x > 0.0) {
    outColor = pre ? vec4(0.0) : tabFace((local - vec2(uBodyX, 0.0)) / uCssPx);
    return;
  }
#endif

  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  float aa = max(fwidth(dist), 1e-4);
#ifdef FACE
  if (faced && !blends) aa = 0.8 * uDevicePx;
#endif
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  float cover = 1.0;
#ifdef NEAR
  if (uNearCount > 0.0) {
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
  }
#else
  if (uNever > 0.0) cover *= uNever;
#endif
  bool bare = !pre && mask * cover < 1.0;

  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float stacked = 0.0;
#ifdef NEAR
  if (bare && uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
  }
#endif
  float sh = 0.0;
  bool shaded = bare && (uShadow > 0.0 || uNearCount > 0.0);
#ifdef FACE
  if (faced && !blends) shaded = false;
#endif
  if (shaded) {
    float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
    float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
    float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
    float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
    sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));
#ifdef FACE
  if (faced && bare) {
    float shade = uFaceCast.z * (1.0 - faceEdge(caster(local - vec2(0.0, uFaceCast.x * uCssPx)) / (uFaceCast.y * uCssPx)));
    float d = dist / uCssPx;
    if (d < 2.5 && uFaceLight.z > 0.0) {
      float e = 0.5 * uCssPx;
      vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);
      shade += (1.0 - shade) * faceHairline(backdrop(toUv(uCenter + local), 0.0), n, d, uDevicePx / uCssPx, uFaceLight.zw);
    }
    outsideCol = mix(outsideCol, vec4(0.0, 0.0, 0.0, shade), uFaceMore.x);
  }
  float frameHere = uFrameOn.y > 0.0 ? max(uFrameOn.x, uBlobShape.y > 0.0 ? smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 0.0) : 0.0;
  vec2 frameOut = vec2(0.0, -1.0);
#ifdef FRAME
  if (frameHere > 0.0 && dist > -18.0 * uCssPx && dist < 2.5 * uCssPx) {
    float e = 0.5 * uCssPx;
    frameOut = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float line = frameHere * faceHairline(backdrop(toUv(uCenter + local), 0.0), frameOut, dist / uCssPx, uDevicePx / uCssPx, uFrame.zw);
    outsideCol = vec4(0.0, 0.0, 0.0, line) + outsideCol * (1.0 - line);
  }
#endif
#endif

  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  if (uNearCount > 0.0) {
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

#ifdef FACE
  vec3 faceBody = vec3(0.0);
  float faceShare = blends ? uFaceMore.x * (uBlobShape.y > 0.0 ? 1.0 - smoothstep(-2.0, uFaceMore.z, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 1.0) : 1.0;
  if (faced && faceShare > 0.0 && !(pre && blends)) {
    float e = 0.5 * uCssPx;
    vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float halfMin = min(uHalf.x, uHalf.y);
    float pull = halfMin * uFaceBend.y * tabProfile(max(-dist, 0.0), clamp(uFaceBend.x * uCssPx, uCssPx, halfMin));
    float deep = pre || blends ? 0.0 : frostDeep(dist);
    vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
    if (uKept.x > 3.5) frost = vec3(kept(0), kept(1), kept(2));
    else if (deep < 1.0) {
      vec2 at = uCenter + local;
      vec3 here = uFaceMore.y > 0.0 ? faceFrost(at - n * pull, uFaceMore.y) : backdrop(toUv(at - n * pull), 0.0);
      float parted = uFaceMade.x * pull / max(halfMin * uFaceBend.y, 1e-3);
      if (parted > 0.001) {
        vec2 red = at - n * pull * (1.0 - parted);
        vec2 blue = at - n * pull * (1.0 + parted);
        here.r = uFaceMore.y > 0.0 ? faceFrost(red, uFaceMore.y).r : backdrop(toUv(red), 0.0).r;
        here.b = uFaceMore.y > 0.0 ? faceFrost(blue, uFaceMore.y).b : backdrop(toUv(blue), 0.0).b;
      }
      frost = mix(here, frost, deep);
    }
    if (pre) {
      outColor = vec4(frost, 1.0);
      return;
    }
    if (uKept.x > 0.5 && uKept.x < 3.5) {
      outColor = spelled(uKept.x < 1.5 ? frost.r : uKept.x < 2.5 ? frost.g : frost.b);
      return;
    }
    vec3 face = faceGlass(frost * (1.0 - uFaceBend.z), local, n, dist);
    faceBody = face;
    if (uFaceAim >= 0.0) {
      float glow = glowAt;
      if (uNearCount > 0.0) glow = glow * ownLight + glowNear;
      float faceL = max(faceLuma(face), 1e-4);
      face *= pow(faceL, 1.0 / (1.0 + glow)) / faceL;
      float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
      if (uNearCount > 0.0) white = white * ownLight + lightNear;
      face = mix(face, vec3(1.0), min(white, 1.0));
#ifdef LIT
      if (!blends) {
        outColor = mix(outsideCol, vec4(clamp(face, 0.0, 1.0), 1.0), mask * cover);
        return;
      }
      faceBody = face;
#else
      outColor = mix(outsideCol, vec4(clamp(face, 0.0, 1.0), 1.0), mask * cover);
      return;
#endif
    }
  }
#endif

#ifdef LIT
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
#ifdef FACE
  if (faced && !blends) {
    glass = faceBody;
  } else if (uTab.x > 0.0) {
    glass = tabLens((local - vec2(uBodyX, 0.0)) / (uCssPx * uFaceCast.w));
  } else
#endif
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
#ifdef FACE
  if (blends && uFaceAim < 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  float mirrorShare = 1.0;
#ifdef NEAR
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }
#endif

  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
#ifdef FACE
  if (frameHere > 0.0 && dist > -18.0 * uCssPx) {
    float px = uDevicePx / uCssPx;
    float d = dist / uCssPx;
    vec3 framed = faceFinish(clamp(glass, 0.0, 1.0), frameOut, d, px, uFrame.xy, 0.0);
    if (d > -12.0) {
      float wash = 1.0 + min(d, 0.0) / 12.0;
      vec2 edge = uCenter + local - frameOut * dist;
      vec2 ray = frameOut * 24.0 * uCssPx;
      float lod = log2(max(12.0 * uCssPx * uUnit, 1.0));
      vec3 nearby = 0.4 * backdrop(toUv(edge + ray * 0.33), lod) + 0.35 * backdrop(toUv(edge + ray * 0.66), lod) + 0.25 * backdrop(toUv(edge + ray), lod);
      vec3 delta = max(nearby - backdrop(toUv(edge), lod), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
      if (peak > 0.0 && hue > 0.008) {
        float bevel = faceLine(-d, 1.2, px) / max(faceCover(d, px), 1e-4);
        framed += (1.0 - framed) * delta * inversesqrt(0.05 + peak) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + 0.76 * bevel);
      }
    }
    glass = mix(glass, framed, frameHere);
  }
  if (blends && uFaceAim >= 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  vec4 fg = texture(uFront, (gl_FragCoord.xy - uAt) / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
#endif
}
`;function qT(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!t)return null;let n=(o,f)=>{let x=t.createShader(o);return x?(t.shaderSource(x,f),t.compileShader(x),x):null},a=t.getExtension("KHR_parallel_shader_compile"),l=n(t.VERTEX_SHADER,FT);if(!l)return null;let i=0;t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(i),t.vertexAttribPointer(i,2,t.FLOAT,!1,0,0);let u=()=>{let o=document.createElement("canvas");return{canvas:o,ctx:o.getContext("2d")}},s=o=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,o?t.LINEAR_MIPMAP_LINEAR:t.LINEAR)},r=o=>{let f=t.createTexture();return t.bindTexture(t.TEXTURE_2D,f),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),s(o),o&&t.generateMipmap(t.TEXTURE_2D),f},c={clear:u(),face:u()},d=(o,f,x,S)=>o.tex&&o.w===f&&o.h===x?(t.bindTexture(t.TEXTURE_2D,o.tex),!1):(o.tex&&t.deleteTexture(o.tex),o.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,o.tex),s(S),t.texStorage2D(t.TEXTURE_2D,S?Math.floor(Math.log2(Math.max(f,x)))+1:1,t.RGBA8,f,x),o.w=f,o.h=x,!0),h=(o,f,x,S,E=x,T=c.clear)=>{let p=f.width,L=f.height;if(d(o,p,L,x)&&(S=null),S&&T.ctx){let D=Math.min(p,Math.max(T.canvas.width,S.w)),Q=Math.min(L,Math.max(T.canvas.height,S.h));(T.canvas.width!==D||T.canvas.height!==Q)&&(T.canvas.width=D,T.canvas.height=Q),S={x:Math.min(S.x,p-D),y:Math.min(S.y,L-Q),w:D,h:Q};let J=T.ctx;J.globalCompositeOperation="copy",J.imageSmoothingEnabled=!1,J.drawImage(f,S.x,S.y,S.w,S.h,0,0,S.w,S.h),t.texSubImage2D(t.TEXTURE_2D,0,S.x,L-S.y-S.h,t.RGBA,t.UNSIGNED_BYTE,T.canvas)}else S=null,t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,f);return E&&t.generateMipmap(t.TEXTURE_2D),S??null},m=u(),g=u();if(!m.ctx||!g.ctx)return null;let M=12,A=new Map,B=0,v=(o,f)=>{let x=u();return x.canvas.width=o,x.canvas.height=f,x},b=(o,f,x,S,E)=>{let T=`${o}x${f}|${x}x${S}`,p=A.get(T);if(!p){if(A.size>=M){let L="",D=1/0;for(let[J,ne]of A)ne.used<D&&([L,D]=[J,ne.used]);let Q=A.get(L);for(let J of Q?[Q.back,Q.front]:[])J&&(J.canvas.width=J.canvas.height=0);A.delete(L)}A.set(T,p={back:v(o,f),front:null,used:0,of:E})}return x&&!p.front&&(p.front=v(x,S)),p.used=++B,p},y={most:2},w=(o,f)=>{let x=o.refraction;if(!x||o.blob?.material||k(x.blurMix??1)<1)return 0;let S=Math.max(0,x.blur??0)*Math.min(1,Math.max(.05,o.tune?.frostEdge??1))*f;return S>0?k(Math.floor(Math.log2(S*.8)-.5),0,y.most):0},z=(o,f,x)=>{let S=o.refraction;return S.tab?!0:x||o.face||o.frame||(S.blur??0)>0||o.blob||(o.droplet?.r??0)>0||o.droplets?.length||(S.radial??0)>0||(S.bezel?.depth??0)>0?!1:Math.max(S.blurCenter,S.blurEdge)+Math.log2(Math.max(o.unit*f/2.27,.001))<-.01},R=new Map,O=u();if(!O.ctx)return null;let C=[],F=new Map,H=.5,ve=new Set,pe=.25,Se=2,fe=document.createElement("canvas"),le=fe.getContext("2d",{willReadFrequently:!0}),Be=o=>{if(!le)return null;let f=Math.max(1,Math.round(o.width*pe)),x=Math.max(1,Math.round(o.height*pe));return(fe.width<f||fe.height<x)&&(fe.width=Math.max(fe.width,f),fe.height=Math.max(fe.height,x)),le.globalCompositeOperation="copy",le.imageSmoothingQuality="high",le.drawImage(o,0,0,o.width,o.height,0,0,f,x),le.getImageData(0,0,f,x).data},ae=(o,f)=>{if(o.length!==f.length)return!0;for(let x=0;x<o.length;x++)if(Math.abs(o[x]-f[x])>Se)return!0;return!1},de,oe=()=>{if(de!==void 0)return de;de=null;let o=n(t.FRAGMENT_SHADER,kT),f=t.createProgram(),x=t.createFramebuffer();return!o||!f||!x?null:(t.attachShader(f,l),t.attachShader(f,o),t.bindAttribLocation(f,i,"a"),t.linkProgram(f),de={program:f,at:null,fbo:x,sure:!1})},Te=()=>{let o=oe();if(!o||o.sure)return!!o;if(t.getProgramParameter(o.program,t.LINK_STATUS)){t.useProgram(o.program),t.uniform1i(t.getUniformLocation(o.program,"uWas"),4),t.uniform1i(t.getUniformLocation(o.program,"uNext"),5),o.at=t.getUniformLocation(o.program,"uMix");let f={tex:null,w:0,h:0};t.activeTexture(t.TEXTURE5),d(f,1,1,!1),t.bindFramebuffer(t.FRAMEBUFFER,o.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,f.tex,0),o.sure=t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE;for(let x of[t.TEXTURE4,t.TEXTURE5])t.activeTexture(x),t.bindTexture(t.TEXTURE_2D,se.front);o.sure&&(t.viewport(0,0,1,1),t.drawArrays(t.TRIANGLES,0,3)),t.deleteTexture(f.tex),t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(za?.program??null)}return o.sure||(de=null),o.sure},xe=o=>{[o.pic,o.next]=[o.next,o.pic],o.since=0},Z=(o,f)=>{if(!Te())return xe(o);let x=de;t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,o.was.tex),t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,o.next.tex),t.activeTexture(t.TEXTURE2),d(o.pic,o.w,o.h,!0),t.bindFramebuffer(t.FRAMEBUFFER,x.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,o.pic.tex,0),t.viewport(0,0,o.w,o.h),t.useProgram(x.program),t.uniform4f(x.at,o.dx,o.dy,f,0),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(za?.program??null),t.generateMipmap(t.TEXTURE_2D)},Y=400,Me=2e3,Re=!1,Ae=!1,se={back:r(!0),front:r(!1)};for(let o of[t.TEXTURE1,t.TEXTURE2,t.TEXTURE3])t.activeTexture(o),t.bindTexture(t.TEXTURE_2D,se.front);let rt=t.createTexture();t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D_ARRAY,rt),t.texStorage3D(t.TEXTURE_2D_ARRAY,1,t.RGBA8,1,1,3),t.activeTexture(t.TEXTURE0);let he=120,P={reach:48,after:600};t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0);let Kt={area:15e4,sigma:5,texel:2.5,most:3},W={tex:null,fbo:null,w:0,h:0,broken:!1},I=(o,f)=>{if(W.broken)return!1;if(W.tex&&W.w>=o&&W.h>=f)return!0;let x=Math.max(W.w,o),S=Math.max(W.h,f);W.tex&&t.deleteTexture(W.tex),W.tex=t.createTexture(),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,W.tex),s(!1),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,x,S);let E=!W.fbo;return W.fbo??=t.createFramebuffer(),t.bindFramebuffer(t.FRAMEBUFFER,W.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,W.tex,0),E&&(W.broken=t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE),t.bindFramebuffer(t.FRAMEBUFFER,null),W.w=x,W.h=S,!W.broken},X={face:1,tab:2,frame:4,bend:8,pass:16,drops:32,blob:64,near:128,lit:256},te=["FACE","TAB","FRAME","BEND","PASS","DROPS","BLOB","NEAR","LIT"],Ye=511,tn=X.face|X.tab|X.frame,nn=o=>a?o|(o&tn?X.face:X.lit)|(o&X.frame?X.lit:0)|(o&X.bend?X.pass:0):o&tn?Ye:Ye&~tn,Ft=X.drops|X.blob|X.near,At=new Map,Ie=new Map,za=null,an=o=>{let f=0;for(;o;o&=o-1)f++;return f},Tt=o=>{let f=At.get(o);if(f)return f;let x=n(t.FRAGMENT_SHADER,XT.replace(`
`,`
${te.map((T,p)=>o&1<<p?`#define ${T}
`:"").join("")}`)),S=t.createProgram();if(!x||!S)return;t.attachShader(S,l),t.attachShader(S,x),t.bindAttribLocation(S,i,"a"),t.linkProgram(S);let E={parts:o,started:S,shader:x};return At.set(o,E),E},mn=o=>!a||!!t.getProgramParameter(o,a.COMPLETION_STATUS_KHR),st=o=>o.ready!==void 0||mn(o.started),ca=o=>{if(o.ready!==void 0)return o.ready;if(!t.getProgramParameter(o.started,t.LINK_STATUS))return t.isContextLost()||console.warn("[liquid-glass] shader failed to compile",[l,o.shader].map(x=>t.getShaderInfoLog(x)).join(" ")),o.ready=null;Ie.clear();let f=o.started;return t.useProgram(f),t.uniform1i(t.getUniformLocation(f,"uBack"),0),t.uniform1i(t.getUniformLocation(f,"uFront"),1),t.uniform1i(t.getUniformLocation(f,"uAround"),2),t.uniform1i(t.getUniformLocation(f,"uFrostPic"),3),t.uniform1i(t.getUniformLocation(f,"uKeptPic"),6),za=o.ready={program:f,at:new Map,held:new Map,frostPassAt:t.getUniformLocation(f,"uFrostPass"),frostPassHeld:0,keptAt:t.getUniformLocation(f,"uKept"),reads:!1,origin:t.getUniformLocation(f,"uAt"),warm:!1}},Et=(o,f)=>{let x,S=1/0;for(let E of At.values()){if((E.parts&o)!==o||(E.parts^o)&X.face||!f(E))continue;let T=16*an(E.parts&~o&Ft)+an(E.parts&~o);T<S&&([x,S]=[E,T])}return x},kt=o=>(o.sync&&t.getSyncParameter(o.sync,t.SYNC_STATUS)===t.SIGNALED&&(t.deleteSync(o.sync),o.sync=null,Ie.clear()),o.ready===null||!!o.ready?.warm&&!o.sync),Lt=o=>{let f=Ie.get(o);if(f)return f;let x=Et(o,E=>!!E.ready&&kt(E))??Et(o,E=>!!E.ready);for(;!x?.ready&&(x=Et(o,E=>E.ready===void 0&&mn(E.started))??Et(o,E=>E.ready===void 0)??(At.has(o)?void 0:Tt(o)),!!x);)ca(x);let S=x?.ready??(o&tn?Lt(nn(o&~tn)):null);return S&&(Ie.set(o,S),a&&_a(o)),S},gn=o=>{za!==o&&(za=o,t.useProgram(o.program))},U=(o,f)=>{let x=o.refraction,S=x&&!o.blob?.material?Math.max(0,x.blur??0)*Math.min(1,Math.max(.05,o.tune?.frostEdge??1))*f:0,E=S>=Kt.sigma&&4*o.hx*o.hy*f*f>=Kt.area?Math.min(Kt.most,Math.floor(S/Kt.texel)):0;return E>=2?E:0},ln=(o,f,x)=>{let S=o.refraction,E=0;o.face&&(E|=X.face),S?.tab&&(E|=X.tab),o.frame&&(E|=X.frame);let T=o.face?.bezel??0,p=T>0&&(o.face?.share??1)>=1;return!(p&&o.face?.kitLight===void 0)&&!(T>0&&(S?.tab?.lift??0)>0)&&(E|=X.lit),!p&&((S?.radial??0)>0||(S?.bezel?.depth??0)>0)&&(E|=X.bend),x&&(E|=X.pass),((o.droplet?.r??0)>0||o.droplets?.length)&&(E|=X.drops),o.blob&&(E|=X.blob),f&&(E|=X.near),nn(E)},Nt=[],An=new Set,Oa=!1,Ct=[],Ce={wait:100,calm:1e3,most:4e3,last:2e3,tries:30,load:3e3},Cn=0,re=!1,ee=o=>!!Et(o,f=>f.ready!==null&&!(f.parts&~o&Ft)),me=o=>{let f=ca(o);if(f){gn(f);for(let x of[t.TEXTURE2,t.TEXTURE1,t.TEXTURE0])t.activeTexture(x),t.bindTexture(t.TEXTURE_2D,se.front);t.viewport(0,0,1,1),t.drawArrays(t.TRIANGLES,0,3),o.sync=t.fenceSync(t.SYNC_GPU_COMMANDS_COMPLETE,0),t.flush(),f.warm=!0,Ie.clear()}},ie=0,De=0,$e=o=>{let{pointerType:f,buttons:x}=o;o.type==="pointermove"&&f==="mouse"&&!x?De=performance.now():ie=performance.now()},Oe=["pointermove","pointerdown","touchmove","wheel","scroll","keydown"],ue=o=>{for(let f of Oe)o?window.addEventListener(f,$e,{passive:!0,capture:!0}):window.removeEventListener(f,$e,{capture:!0})},ce=o=>Nt.includes(o.parts),qe=0,Yn=()=>{let o=[...At.values()].filter(f=>f.sync||f.ready!==null&&!f.ready?.warm&&(qe<Ce.tries||!ce(f)));return o.find(f=>f.sync)??o.find(f=>!ce(f)&&st(f))??o.find(f=>!ce(f))??o[0]},pn=()=>a?Nt.filter(o=>!At.has(o)):[],un=()=>[...on.keys()].some(o=>o.visible),pl=!1,Ro=()=>!!document.getAnimations?.().some(o=>o.playState==="running"&&o.playbackRate!==0),Hi,Ja=0,Jr=0,Ao=!1,Jn=()=>{if(ct||un())return;if(Cn){if(!re||!Ct.length)return;clearTimeout(Cn)}Cn=0;let o=Yn();if(o!==Hi&&([Hi,Ja]=[o,performance.now()]),Ao!==!!o&&ue(Ao=!!o),!o&&!Ct.length&&!pn().length)return;let f=()=>{if(Cn=0,ct)return ue(!1);if(un())return;if(document.hidden)return document.addEventListener("visibilitychange",Jn,{once:!0});de&&!de.sure&&mn(de.program)&&Te();let S=pn();if(Ct.length){for(let E of Ct.splice(0))ee(E)||Tt(E);t.flush()}else if(S.length&&[...At.values()].every(st))S.forEach(Tt),t.flush();else{let E=performance.now(),T=Yn();if(T?.sync)kt(T);else if(T&&st(T)){Jr||=E;let p=E-(ce(T)?Math.max(ie,De):ie)>Ce.calm;p&&E-Ja>Ce.calm&&!Ga&&!Ro()?me(T):ce(T)?qe+=p?1:0:(p&&E-Ja>Ce.most||!zo()&&E-Jr<Ce.load&&!Ga&&E-ie>Ce.wait)&&me(T)}}Jn()};re=!Ct.length&&!!o&&ce(o)&&!o.sync&&st(o);let x=Ce.calm+Math.max(ie,De,Ja)-performance.now();Cn=window.setTimeout(()=>{re=!1,typeof requestIdleCallback=="function"?requestIdleCallback(f,{timeout:1e3}):f()},re?x>0?x+Ce.wait:Ce.last:Ce.wait)},_a=o=>{!Ct.includes(o)&&!ee(o)&&Ct.push(o),Jn()},ii=o=>nn(o.reduce((f,x)=>f|X[x],0)),Co=(o=["face","tab","lit"],f=!1)=>{let x=ii(o);if(f)return _a(x);An.add(x),!Oa&&(Oa=!0,queueMicrotask(()=>{Oa=!1;let S=[...An];if(An.clear(),!ct){for(let E of[X.face,0]){let T=S.filter(L=>(L&X.face)===E),p=T.reduce((L,D)=>L|D,0);T.length&&!Et(p,L=>L.ready!==null)&&Tt(p)}ke.fade>0&&oe(),t.flush(),a&&S.forEach(_a),Jn()}}))},Ia={most:2e4,after:5e3},on=new Map,ui=new Map,zu=!1,oi=!1,Ir=o=>{o.type==="pointerdown"&&(zu=!0);let f=o.target;if(f instanceof Node&&[...on.keys()].some(x=>Pt(x)?.contains(f))&&(oi=!0,tt()),zu&&!on.size)for(let x of["pointerdown","keydown"])window.removeEventListener(x,Ir,{capture:!0})};for(let o of["pointerdown","keydown"])window.addEventListener(o,Ir,{passive:!0,capture:!0});let zo=()=>zu||navigator.userActivation?.hasBeenActive!==!1,Mc=o=>{if(!a||zo()||o.parts?.includes("frame"))return!1;let f=performance.getEntriesByType("navigation")[0];return!f?.loadEventEnd||performance.now()-f.loadEventEnd<Ia.after},Ou=o=>Et(o,f=>!!f.ready&&kt(f))??Et(o,f=>f.ready!==null),Le=o=>on.get(o)?.need??ii(o.parts),Oo=o=>{let f=Ou(o);return!!f&&!kt(f)},In=()=>[...on.keys()].some(o=>o.visible&&Oo(Le(o))),Y0=(o,f)=>{let x=on.get(o);return!x||!o.visible?!1:(x.since||=f||1,!oi&&(Oo(Le(o))||In())&&f-x.since<Ia.most?!0:(on.delete(o),ui.set(o,x),un()||Jn(),!1))},Rc=(o,f)=>{let x=ui.get(o);return!x||(ui.delete(o),oi||performance.now()-x.since>=Ia.most)||(!Ou(f)&&Tt(f)&&t.flush(),!Oo(f)&&!In())?!1:(x.need=f,on.set(o,x),o.dirty=!0,tt(),!0)},_o=({at:o,program:f},x)=>(o.has(x)||o.set(x,t.getUniformLocation(f,x)),o.get(x)??null),zn=[],$a=[],bn=[],G=(o,f,x,S,E)=>{$a.push(o),bn.push(x===void 0?1:S===void 0?2:E===void 0?3:4),zn.push(f,x??0,S??0,E??0)},Ac=o=>{let{held:f}=o;for(let x=0;x<$a.length;x++){let S=x*4,E=zn[S],T=zn[S+1],p=zn[S+2],L=zn[S+3],D=f.get($a[x]);if(D&&D[0]===E&&D[1]===T&&D[2]===p&&D[3]===L)continue;D?[D[0],D[1],D[2],D[3]]=[E,T,p,L]:f.set($a[x],D=[E,T,p,L]);let Q=_o(o,$a[x]);Q&&(bn[x]===1?t.uniform1f(Q,E):bn[x]===2?t.uniform2f(Q,E,T):bn[x]===3?t.uniform3f(Q,E,T,p):t.uniform4f(Q,E,T,p,L))}},_u=new WeakMap,vn=new Set,Xt={step:256,most:2e6,side:2048,patience:12,rest:1e3,fit:64,spare:1/3},Nl=[],j={x:0,y:0,row:0},Ze=[],Xe=0,pt=0,zt=null,bt=!1,rn=!1,On=o=>{o.canvas.shows={}},fa=()=>{for(let{v:o,x:f,y:x,w:S,h:E,only:T}of Nl){delete o.canvas.settle,On(o),o.ctx.clearRect(0,0,S,E);for(let p of T)o.ctx.drawImage(e,f+p.x,e.height-x-E+p.y,p.w,p.h,p.x,p.y,p.w,p.h)}Nl.length=0,j.x=j.y=j.row=0},Bl=(o,f)=>{bt||=o>e.width||f>e.height,e.width!==o&&(e.width=o),e.height!==f&&(e.height=f)},da=(o,f=Xt.step)=>Math.ceil(o/f)*f,Da=(o,f)=>Bl(Math.max(e.width,da(o)),Math.max(e.height,da(f))),ha=(o,f=1,x=e.width,S=Xt.step)=>{let E=0,T=x;for(let Q=0;Q<o.length;Q+=2)E+=o[Q]*o[Q+1]*f,T=Math.max(T,o[Q]);T=da(Math.max(T,Math.min(Xt.side,Math.sqrt(E))),S);let p=0,L=0,D=0;for(let Q=0;Q<o.length*f;Q+=2){let J=Q%o.length;p+o[J]>T&&(L+=D,p=D=0),p+=o[J],D=Math.max(D,o[J+1])}return{w:T,h:Math.min(L+D,Xt.side,Math.floor(Xt.most/T/S)*S)}},Do=()=>{let o=[...vn].filter(S=>S.visible&&_u.get(S)?.clear===!1).map(({canvas:S})=>({w:S.width,h:S.height,b:S.getBoundingClientRect()})),f=[],x=0;for(;o.length;){let S=o.splice(-1),E=0;for(let{w:T,h:p,b:L}of S){E+=T*p;for(let D=o.length;D--;){let Q=o[D].b;Q.left<L.right&&Q.right>L.left&&Q.top<L.bottom&&Q.bottom>L.top&&S.push(...o.splice(D,1))}}E<=x||(x=E,f=S.flatMap(({w:T,h:p})=>[T+T%2,p+p%2]))}return f},el=(o,f)=>{let x=o+o%2,S=f+f%2;if(Ze.push(x,S),j.x+x>e.width&&(j.y+=j.row,j.x=j.row=0),x>e.width||j.y+S>e.height){if(Nl.length&&(fa(),++Xe>1&&!Re)){let{w:T,h:p}=ha(Ze,2);Da(T,p)}j.x=j.y=j.row=0,Da(x,S)}Nl.length||t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR]);let E={x:j.x,y:j.y};return j.x+=x,j.row=Math.max(j.row,S),E},Lo=o=>{fa(),Xe&&o&&(zt=ha(Ze)),bt&&!o&&(rn=!0),bt=!1,pt=Xe?pt+1:0,zt&&pt>=Xt.patience&&(Da(zt.w,zt.h),zt=null),Xe=Ze.length=0},$n=0,La=()=>{if($n=0,ct||Ga)return;let o=2,f=2,x=new Set;for(let{canvas:S}of vn)o=Math.max(o,S.width),f=Math.max(f,S.height),x.add(`${S.width}x${S.height}`);if(rn&&vn.size){let S=ha(Do(),1,o,Xt.fit),E=da(Math.max(f,S.h),Xt.fit);(!(S.w<=e.width&&E<=e.height)||S.w*E<e.width*e.height*(1-Xt.spare))&&Bl(S.w,E)}else zt&&Da(zt.w,zt.h);zt=null,rn=bt=!1,(!vn.size||e.width*e.height>Xt.most&&da(o)*da(f)<=Xt.most)&&Bl(da(o),da(f));for(let[S,E]of A)if(!x.has(E.of)){for(let T of[E.back,E.front])T&&(T.canvas.width=T.canvas.height=0);A.delete(S)}for(let[S,E]of R)_u.get(S)?.clear&&(t.deleteTexture(E.back.tex),t.deleteTexture(E.front.tex),R.delete(S));for(let S of je.keys())jn(S);for(let S of F.values())if(!S.since)for(let E of[S.was,S.next])t.deleteTexture(E.tex),E.tex=null,E.w=E.h=0;if(!vn.size){for(let S of[c.clear,c.face,O])S.canvas.width=S.canvas.height=1;fe.width=fe.height=1,W.tex&&t.deleteTexture(W.tex),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,se.front),W.tex=null,W.w=W.h=0}},ri=()=>{$n||($n=window.setTimeout(La,Xt.rest))},ma=window.matchMedia("(prefers-reduced-motion: reduce)"),ct=!1,No=document.createElement("canvas");No.width=No.height=1;let Fi=No.getContext("2d",{willReadFrequently:!0}),V0=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,ki=new Map,$r=o=>{if(!Fi)return[1,1,1,1];let f=V0.test(o)&&!/currentcolor/i.test(o),x=f?ki.get(o):void 0;if(x)return[x[0],x[1],x[2],x[3]];let S=document.createElement("span");S.style.color=o,document.body.appendChild(S);let E=getComputedStyle(S).color;S.remove(),Fi.clearRect(0,0,1,1),Fi.fillStyle=E,Fi.fillRect(0,0,1,1);let[T,p,L,D]=Fi.getImageData(0,0,1,1).data;return f&&(ki.size>400&&ki.clear(),ki.set(o,[T/255,p/255,L/255,D/255])),[T/255,p/255,L/255,D/255]},Ve={x:0,y:0,active:!1,moved:!1,slid:!1,mix:0},ft={x:0,y:0,over:null,id:-1},Vn=new Map,qt=!1,Pt=o=>o.canvas.parentElement,es=o=>!!o.blob&&Math.abs(ft.x-(o.sx-o.bodyX+o.blob.x))<=o.blob.hx&&Math.abs(ft.y-(o.sy+o.blob.y))<=o.blob.hy,ts=(o,f)=>{if((Math.abs(ft.x-f.sx)>f.hx||Math.abs(ft.y-f.sy)>f.hy)&&!es(f))return!1;if(f.free)return!0;let x=Pt(o);return!!x&&ft.over instanceof Node&&x.contains(ft.over)&&!x.matches(':disabled, [data-disabled], [aria-disabled="true"]')},Cc=o=>{let f=Pt(o);for(let[x,S]of Vn){let E=Pt(x);if(x!==o&&!S.free&&x.visible&&f&&E&&E!==f&&f.contains(E)&&ts(x,S))return!1}return!0},zc=o=>{let f=Vn.get(o);return!f||o.follows||f.free||f.lent||f.press||f.key||Ve.mix>0||F.get(o)?.due?!1:!(ft.over instanceof Node&&Pt(o)?.contains(ft.over))},Yt=(o,f,x)=>{let S=Vn.get(o);if(!S)return!1;let E=S.press||S.key,T=Pn.on&&E?Pn.press:0;if(x){let p=S.glow.x!==T;return S.glow.x=T,S.glow.v=0,p}return hl(S.glow,T,E?{omega:2*Math.PI/Math.max(Pn.rise,.01),zeta:k(1-Pn.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Pn.fade,.01),zeta:1},f)},Du=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",yn=new Map,xn=(o,f=!1)=>{if(f)return{...xn(o),...BT};if(o<=0)return pc;if(o>=1)return og;let x={...pc};for(let S of Object.keys(x))x[S]=Dt(pc[S],og[S],o);return x},Lu=(o,f,x,S,E,T=!1,p=!1)=>{let L=Pt(o);if(!L)return null;let D=yn.get(o);D||yn.set(o,D={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let Q=L.getBoundingClientRect();D.glow.x<.08&&(D.spread.x=D.spread.v=0),D.x=f===void 0?0:k(f-(Q.left+Q.width/2),-Q.width/2,Q.width/2),D.y=x===void 0?0:k(x-(Q.top+Q.height/2),-Q.height/2,Q.height/2),D.choice=!!S,D.halo=T,D.brief=p,D.height=(S??E??L).offsetHeight,D.small=S?0:1-Ol(2,2.4,(E??L).offsetWidth/Math.max(D.height,1));let J=xn(D.small,D.brief),ne=o.button===!0?1:o.flash??1;return D.level=Math.min(Math.max(D.glow.x,0)+(S?J.select:ne),J.stack*ne),D.hold=J.hold,tt(),D},ns=(o,f,x)=>{let S=yn.get(o);if(!S)return!1;if(x){let Q=S.glow.x!==0;return S.glow.x=S.glow.v=S.spread.x=S.spread.v=S.hold=0,Q}let E=S.by!==-1||S.key||S.hold>0,T=S.hold>0;S.hold=Math.max(0,S.hold-f);let p=xn(S.small,S.brief),L=hl(S.glow,E?S.level:0,{omega:E?p.riseSpeed:p.fadeSpeed,zeta:1},f),D=hl(S.spread,E||S.glow.x>.004?1:0,{omega:p.spreadSpeed,zeta:1},f);return T||L||D&&S.glow.x>.004},as=o=>{let f=yn.get(o);if(!f||f.glow.x<=.004)return;let x=xn(f.small,f.brief),S=Math.max(.5,o.grow??1),E=k(f.spread.x),T=f.choice?x.selectReach+x.selectSpread*E:x.reach+x.spread*E;return{x:f.x/S,y:f.y/S,r:f.height*T,amount:Math.max(0,f.glow.x)*x.amount,blob:1,halo:f.halo?{around:"body",amount:x.halo}:void 0}},ga=new Map,Xi=o=>{let f=ga.get(o);return f||ga.set(o,f={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),f},qi=(o,f)=>{let x=o.getBoundingClientRect();return{x:x.left+x.width/2-f.x.x,y:x.top+x.height/2-f.y.x}},ls=(o,f)=>{f.by=null,o.held=!1},is=(o,f,x)=>{let S=ga.get(o);if(!S&&o.grow===void 0)return!1;let E=Pt(o);if(!E)return!1;let T=S??Xi(o);T.by&&(o.pull!==!0||!gt.on)&&ls(o,T);let p=1,L=1,D=!1;if(x)T.x.x=T.x.v=T.y.x=T.y.v=T.driftX=T.driftY=0;else if(T.by||T.x.x!==0||T.y.x!==0||T.x.v!==0||T.y.v!==0||T.driftX!==0||T.driftY!==0){let be=Math.max(E.offsetWidth,1),jt=Math.max(E.offsetHeight,1),lt=Math.max(be,jt),Ot=lt<=gt.smallUntil,yl=0,aa=0,Pe=T.by;if(Pe){let Ne=qi(E,T),Gl=Ot?Pe.nowX-Pe.x-(Ne.x-Pe.cx):Pe.nowX-k(Pe.nowX,Ne.x-be/2,Ne.x+be/2),Ho=Ot?Pe.nowY-Pe.y-(Ne.y-Pe.cy):Pe.nowY-k(Pe.nowY,Ne.y-jt/2,Ne.y+jt/2),Qi=Ot?gt.smallReach+gt.smallReachPerPx*lt:Math.min(gt.reachMax,gt.reach+gt.reachPerPx*lt);yl=D2(Gl,Qi,gt.resistance),aa=D2(Ho,Qi,gt.resistance),f>0&&(T.driftX+=((Ne.x-Pe.lastX)/f-T.driftX)*Math.min(1,f*gt.driftIn),T.driftY+=((Ne.y-Pe.lastY)/f-T.driftY)*Math.min(1,f*gt.driftIn)),Pe.lastX=Ne.x,Pe.lastY=Ne.y}else T.driftX=Math.abs(T.driftX)<1?0:T.driftX*Math.exp(-f*gt.driftOut),T.driftY=Math.abs(T.driftY)<1?0:T.driftY*Math.exp(-f*gt.driftOut);let Ln=Pe?{omega:2*Math.PI/(gt.follow+gt.followPerPx*Pe.size),zeta:1}:{omega:2*Math.PI/gt.release,zeta:1-gt.releaseBounce},Jt=hl(T.x,yl,Ln,f),xl=hl(T.y,aa,Ln,f),Ha=Ot?gt.smallStretchMax:gt.stretchMax,di=(Ne,Gl,Ho)=>Math.min(Ha,gt.stretch*Math.abs(Ne.x)/Gl+gt.stretchPerSpeed*Math.abs(Ne.v)+gt.stretchPerDrift*Math.abs(Ho)),Xu=di(T.x,be,T.driftX),la=di(T.y,jt,T.driftY);p=(1+Xu)/Math.sqrt(1+la),L=(1+la)/Math.sqrt(1+Xu),D=!!Pe||Jt||xl||T.driftX!==0||T.driftY!==0}let Q=Math.abs(T.x.x)>.01||Math.abs(T.y.x)>.01,J=`${T.x.x.toFixed(3)}px`,ne=`${T.y.x.toFixed(3)}px`,V=Q?T.own?`calc(${T.own[0]} + ${J}) calc(${T.own[1]??"0px"} + ${ne})`:`${J} ${ne}`:"",K=o.grow??1,q=Math.abs(p-1)<1e-4&&Math.abs(L-1)<1e-4,$=q?K===1?"":K.toFixed(4):`${(K*p).toFixed(5)} ${(K*L).toFixed(5)}`;(V!==T.moved||$!==T.scaled)&&(D=!0),V!==T.moved&&(E.style.translate=T.moved=V),$!==T.scaled&&(E.style.scale=T.scaled=$);let Ee=o.pulled??(o.pulled={x:0,y:0,sx:1,sy:1});return Ee.x=Q?T.x.x:0,Ee.y=Q?T.y.x:0,Ee.sx=q?1:p,Ee.sy=q?1:L,D},Bo=o=>{let f=Ve.x-o.screenX,x=Ve.y-o.screenY,S=Math.hypot(f,x),E=o.cursorLight||o.face?.follow?Ve.mix:0;return{aim:E>0&&S>.5?Math.round(Math.atan2(x,f)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:E}},Oc=(o,f)=>{let x=Pn.on&&f.pointerLight!==!1?k(o.glow.x):0;if(x<=0)return null;let S=.2126*f.surface[0]+.7152*f.surface[1]+.0722*f.surface[2],E=o.onBlob&&o.blob?Math.max(o.blob.hx,o.blob.hy):Math.max(f.hx,f.hy),T=k(Pn.size*2*E,Pn.sizeMin,Math.max(Pn.sizeMin,Pn.sizeMax));return[o.x,o.y,T,x*k(Dt(Pn.strengthDark,Pn.strength,Ol(.25,.6,S)))]},Ue=4,Uo=Array.from({length:Ue},(o,f)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(x=>`${x}[${f}]`)),Go=Array.from({length:Ue},(o,f)=>`uNearPair[${f}]`),si=Uo[0].length*4+2,us=o=>o.refraction?o.strength*Math.max(0,o.tune?.mirror??1)*k((1-(o.face?.kitLight??o.refraction.frost))/.4):0,_c=o=>{let f=o.reflection?k(o.reflection.height*ke.reach,ke.reachMin,Math.max(ke.reachMin,ke.reachMax)):0;return{deep:Math.max(.01,ke.depth)*Math.max(1,Math.min(o.hx,o.hy,f||1/0)),reach:us(o)>0&&o.reflection?f:0,soft:Math.max(0,ke.soft)*f}},os=28,rs=new Set,pa=new Map,ss=new Set,Nu=!1,et=(o,f)=>{let x=Pt(o);if(!x||!f||f.width<2||f.height<2)return null;let S=f.scale&&f.scale>0?f.scale:1,E=Math.max(0,Math.min(f.radius,f.hx-.5,f.hy-.5)),T=f.refraction?(f.band??0)*f.unit:0;return{v:o,m:f,host:x,g:S,sx:f.screenX,sy:f.screenY,x:f.screenX+f.bodyX*S,y:f.screenY,hx:Math.max(f.hx,.5*f.unit)*S,hy:Math.max(f.hy,.5*f.unit)*S,r:E*S,fr:Math.min(Math.max(E,T),Math.max(0,Math.min(f.hx,f.hy)-.5))*S,rest:Vr*f.unit*S,du:f.unit*S}},ba=o=>o.dialog===void 0?o.dialog=o.host.closest('dialog, [role="dialog"], [role="alertdialog"]'):o.dialog,Vt=o=>Number.parseInt(getComputedStyle(o).zIndex)||0,Na=(o,f,x,S,E)=>{let T=1/o.du,p=f.m,L=p.refraction,D=p.border?Math.max(0,p.borderWidth??1):0,Q=p.border??p.color;E.push((f.x-o.sx)*T,(f.y-o.sy)*T,f.hx*T,f.hy*T),E.push(f.r*T,f.fr*T,Math.max(x*T,.001),Math.max(p.bevel,2)*f.du*T),E.push(p.color[0],p.color[1],p.color[2],L?k(L.frost):0),E.push(Q[0],Q[1],Q[2],D>0?k(p.borderAlpha??1):0),E.push((L?.refract??0)*f.du*T,L?1:0,D*f.g*T,Bo(p).aim),E.push(p.shadow*p.strength,p.shadowSoftness*f.du*T,p.shadowOffset*f.du*T,f.du*T);let J=_c(p),ne=us(o.m);E.push(J.deep*f.g*T,J.reach*f.g*T,J.soft*f.g*T,ne>0?us(p)/ne:0);let V=p.glow??as(f.v);V?E.push((f.sx+V.x*f.g-o.sx)*T,(f.sy+V.y*f.g-o.sy)*T,V.r*f.g*T,Math.max(0,V.amount)):E.push(0,0,1,0);let K=Vn.get(f.v),q=K?Oc(K,p):null;q?E.push((f.sx+q[0]*f.g-o.sx)*T,(f.sy+q[1]*f.g-o.sy)*T,q[2]*f.g*T,q[3]):E.push(0,0,1,0);let[$,Ee]=[Vt(o.host),Vt(f.host)];E.push(($!==Ee?Ee>$:o.host.compareDocumentPosition(f.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,S)},Ba=o=>{let f=[],x=new Set;for(let p of vn){if(p.button!==!0||!p.visible)continue;x.add(p);let L=o.get(p);L===void 0&&o.set(p,L=p.lens(!1));let D=et(p,L);D&&f.push(D)}ss=x;let S=new Set,E=new Set,T=new Set;for(let p of f){let L=[];for(let K of f){if(K===p)continue;let q=rg(Math.min(p.rest,K.rest));if(q<=0)continue;let $=Math.max(Math.abs(K.x-p.x)-p.hx-K.hx,Math.abs(K.y-p.y)-p.hy-K.hy);if($>=Math.max(q,os)||ba(p)!==ba(K)||p.host.contains(K.host)||K.host.contains(p.host))continue;if($<os){let be=ln(p.m,!0,!1);rs.has(be)||(rs.add(be),_a(be))}let Ee=q*(1-Ol(.5,1,$/q));Ee>.05&&L.push({b:K,gap:$,k:Ee,join:(1-Ol(q/4,q/2,$))*k(ai.light)})}L.sort((K,q)=>K.gap-q.gap);let D=L.length?on.get(p.v):void 0;D&&(D.need=ln(p.m,!0,U(p.m,Math.min(window.devicePixelRatio||1,2))>0),!Ou(D.need)&&Tt(D.need)&&t.flush());let Q=[],J=[];for(let{b:K,k:q,join:$}of L.slice(0,Ue))Na(p,K,q,$,Q),J.push(K.host);let ne=pa.get(p.v);((ne?.length??0)!==Q.length||Q.some((K,q)=>K!==ne[q]))&&S.add(p.v),Q.length?(pa.set(p.v,Q),T.add(p.v)):pa.delete(p.v);let V=p.v.near??[];(V.length!==J.length||J.some(K=>!V.includes(K)))&&(p.v.near=J.length?J:void 0,E.add(p.v))}for(let p of[...pa.keys()])T.has(p)||(pa.delete(p),S.add(p));return{changed:S,regrouped:E}},Ua={grain:32,most:.85},bl=(o,f,x,S,E,T)=>{let p=f.refraction;if(!p?.part||T||p.tab||(p.blur??0)>0||(p.radial??0)>0||p.bezel&&p.bezel.depth>0||p.magnify<=-1||f.blob||f.droplet&&f.droplet.r>0||f.droplets?.length||o.button===!0&&ai.on&&pa.get(o)?.length)return null;let L=f.unit,D=p.magnify>=0?1:1/(1+p.magnify),Q=Math.max(f.hx,L/2)+2,J=Math.max(f.hy,L/2)+2,ne=Math.abs(p.refract)*(1+.35*Math.abs(p.dispersion))*L,V=Math.log2(Math.max(L*x/2.27,.001)),K=Math.max(p.blurCenter,p.blurEdge)+V;if(f.face){let Ot=Math.max(0,f.face.frost??0);ne=Math.max(ne,Math.max(16,Math.min(Q,J)/2)+2.5*Ot),K=Math.max(K,Math.log2(Math.max(Ot*.8*x,1))-.5,Math.max(V,0)+1.4)}let q=2**(Math.ceil(Math.max(K,0))+2)+4,$=(Ot,yl,aa)=>{let Pe=Math.max(0,Math.floor(k(Ot*x,0,aa)-q)),Ln=Math.min(aa,Math.ceil(k(yl*x,0,aa)+q)),Jt=Math.min(aa,Math.ceil((Ln-Pe)/Ua.grain)*Ua.grain);return[Math.max(0,Math.min(Pe,aa-Jt)),Jt]},[Ee,be]=$(f.cx+Math.min(0,D*(f.bodyX-Q))-ne,f.cx+Math.max(0,D*(f.bodyX+Q))+ne,S),[jt,lt]=$(f.cy-D*J-ne,f.cy+D*J+ne,E);return be*lt<Ua.most*S*E?{x:Ee,y:jt,w:be,h:lt}:null},va=(o,f)=>!o||!!f&&o.x<=f.x&&o.y<=f.y&&o.x+o.w>=f.x+f.w&&o.y+o.h>=f.y+f.h,Wt={pad:3,most:.85},ze=(o,f,x,S,E,T)=>{if(E||T||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length)return null;let p=o.unit,L=Math.max(o.hx/p,.5),D=Math.max(o.hy/p,.5),Q=L,J=D,ne=D;if(o.face){let lt=(2.6*o.face.shadow.sigma+o.face.shadow.y+3)/p;Q=L+lt,J=D+lt,ne=D+lt}if((!o.face||(o.face.share??1)<1)&&o.shadow*o.strength>0){let lt=o.shadowSoftness,Ot=o.shadowOffset;if(!(lt>0)||!Number.isFinite(Ot))return null;Q=Math.max(Q,L+1.5*lt),J=Math.max(J,D+Math.max(0,lt-Ot,1.5*lt-1.6*Ot)),ne=Math.max(ne,D+Math.max(0,lt+Ot,1.5*lt+1.6*Ot))}let V=p*f,K=(o.cx+o.bodyX)/p,q=o.cy/p,$=Math.max(0,Math.floor((K-Q)*V)-Wt.pad),Ee=Math.min(x,Math.ceil((K+Q)*V)+Wt.pad),be=Math.max(0,Math.floor((q-J)*V)-Wt.pad),jt=Math.min(S,Math.ceil((q+ne)*V)+Wt.pad);return Ee>$&&jt>be&&(Ee-$)*(jt-be)<Wt.most*x*S?{x:$,y:be,w:Ee-$,h:jt-be}:null},vl=(o,f,x)=>{let S=(E,T,p)=>k(Math.round(E*x),T,T+p);return o.map(E=>{let T=S(E.x,f.x,f.w),p=S(E.y,f.y,f.h);return{x:T,y:p,w:S(E.x+E.w,f.x,f.w)-T,h:S(E.y+E.h,f.y,f.h)-p}}).filter(E=>E.w>0&&E.h>0)},wn={after:3,most:25e5},je=new Map,_n=t.createFramebuffer(),ea=new Set(["uFaceAim","uLightDir","uLightMix","uGlow","uGlowHalo","uGlowBlob","uLight","uAroundBox","uAroundScale","uReach",...Uo.flatMap(o=>o.filter(f=>/Glow|Light/.test(f)))]),ci=new Set([...Uo.flatMap(o=>o.filter(f=>/Look/.test(f)))]),tl=o=>{if(o.length!==zn.length)return!1;for(let f=0;f<$a.length;f++){let x=f*4;if(!(o[x]===zn[x]&&o[x+1]===zn[x+1]&&o[x+2]===zn[x+2]&&(o[x+3]===zn[x+3]||ci.has($a[f])))&&!ea.has($a[f]))return!1}return!0},jn=o=>{let f=je.get(o);f&&(t.bindFramebuffer(t.FRAMEBUFFER,_n),t.framebufferTextureLayer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,null,0,0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D_ARRAY,rt),t.deleteTexture(f.tex),je.delete(o))},Ke=(o,f,x,S,E,T)=>{let p=T>0||!!f.blob||(f.droplet?.r??0)>0||!!f.droplets?.length,L=Math.max(f.hx,f.unit/2),D=Math.max(f.hy,f.unit/2),Q=Ee=>Math.max(0,2*Math.floor(Ee/2)-2),J=p?0:Q((f.cx+f.bodyX-L)*x),ne=p?0:Q(E-(f.cy+D)*x),V=(p?S:Math.min(S,Math.ceil((f.cx+f.bodyX+L)*x)+2))-J,K=(p?E:Math.min(E,Math.ceil(E-(f.cy-D)*x)+2))-ne;if(!(V>0&&K>0))return;let q=je.get(o);if(q&&(q.w!==V||q.h!==K))jn(o);else if(q)return q.x=J,q.y=ne,q;let $=V*K;for(let Ee of je.values())$+=Ee.w*Ee.h;if(!($>wn.most))return q={tex:t.createTexture(),x:J,y:ne,w:V,h:K,colours:0},t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D_ARRAY,q.tex),t.texParameteri(t.TEXTURE_2D_ARRAY,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D_ARRAY,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texStorage3D(t.TEXTURE_2D_ARRAY,1,t.RGBA8,V,K,3),je.set(o,q),q},nl=(o,f,x,S,E=!1,T=!1)=>{if(ct)return;o.canvas.settle&&fa();let p=S!==void 0?S:o.lens(f),L=_u.get(o);if(L||_u.set(o,L={sent:[],box:"",still:0}),!p||p.width<2||p.height<2){L.clear||(On(o),o.ctx.clearRect(0,0,o.canvas.width,o.canvas.height)),L.clear=!0,L.sent.length=0;return}if(!o.parts&&!oi&&un())return oi=o.dirty=!0,tt();let D=Math.min(window.devicePixelRatio||1,2);if(ui.has(o)&&Rc(o,ln(p,o.button===!0&&!!pa.get(o)?.length,U(p,D)>0)))return;let Q=`${p.left}|${p.top}|${p.width}|${p.height}`;if(Q!==L.box){L.box=Q;let _=o.canvas.style;_.left=`${p.left}px`,_.top=`${p.top}px`,_.width=`${p.width}px`,_.height=`${p.height}px`}let J=Math.max(2,Math.round(p.width*D)),ne=Math.max(2,Math.round(p.height*D));(o.canvas.width!==J||o.canvas.height!==ne)&&(On(o),o.canvas.width=J,o.canvas.height=ne,L.sent.length=0);let V=p.unit,K=p.refraction,q=!0,$,Ee,be=!1,jt=!!K&&K.front!==!1&&K.paint.length>1,lt=w(p,D),Ot=K?.part?bl(o,p,D,J,ne,lt):null;if(K){$=R.get(o),$||R.set(o,$={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,levels:!1,near:-1/0});let _=performance.now(),Ut=$.w===J&&$.h===ne&&$.skip===lt,Sn=va($.held,Ot);Ve.active&&Math.abs(Ve.x-p.screenX)<=p.width/2+P.reach&&Math.abs(Ve.y-p.screenY)<=p.height/2+P.reach&&($.near=_);let xa=T&&_-$.near>P.after;if(q=!x&&Ut&&Sn&&(E||xa||_-$.at<he),!q){let Sl=lt?Math.max(2,Math.ceil(J/2**lt)):J,El=lt?Math.max(2,Math.ceil(ne/2**lt)):ne,Qt=b(Sl,El,jt?J:0,jt?ne:0,`${J}x${ne}`);Qt.back.ctx.setTransform(1,0,0,1,0,0),Qt.back.ctx.clearRect(0,0,Sl,El),lt?Qt.back.ctx.setTransform(Sl/p.width,0,0,El/p.height,0,0):Qt.back.ctx.setTransform(D,0,0,D,0,0),jt&&Qt.front&&(Qt.front.ctx.setTransform(1,0,0,1,0,0),Qt.front.ctx.clearRect(0,0,J,ne),Qt.front.ctx.setTransform(D,0,0,D,0,0));let ds=Ut&&Sn&&(!jt||!!$.front.tex&&$.front.w===J&&$.front.h===ne),ju=K.paint(Qt.back.ctx,(Qt.front??g).ctx,ds);q=(ju===!1||ju==="same")&&Ut&&Sn,ju==="same"&&($.at=_),q||(Ee=Qt,be=jt&&!(ds&&ju==="back"),$.w=J,$.h=ne,$.skip=lt,$.at=_)}}zn.length=$a.length=bn.length=0;let yl=K?k((1-(p.face?.kitLight??K.frost))/.4):0,aa=p.strength*Math.max(0,p.tune?.mirror??1)*yl,Pe=!!p.face&&p.face.kitLight===void 0,Ln=Pe||aa>.001?p.reflection:void 0;if(f&&p.reflection&&!Ln){let _=F.get(o);_&&(_.due=!0)}let Jt,xl=!1,Ha,di=-1;if(Ln){let _=F.get(o);_||(ke.fade>0&&oe(),F.set(o,_={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),Ha=_;let Ut=_,Sn=k(Ln.height*ke.reach,Pe?84:ke.reachMin,Math.max(ke.reachMin,ke.reachMax,Pe?84:0)),xa=Math.max(2,Math.ceil((p.width+2*Sn)*H)),Sl=Math.max(2,Math.ceil((p.height+2*Sn)*H)),El=performance.now();if((f||Ln.live&&x||_.w!==xa||_.h!==Sl||_.reach!==Sn)&&(_.due=!0),!(_.due&&_.w&&o.around==="moving"&&!Ln.live)){if(_.due&&_.w&&Re&&!Ln.live&&El-_.at<Me)_.busy=!0;else if(_.due&&_.w&&El-_.at<Y)_.timer||(_.timer=window.setTimeout(()=>{Ut.timer=0,F.get(o)===Ut&&(o.repaint=!0,tt())},Y-(El-_.at)));else if(_.due){_.due=!1,(O.canvas.width!==xa||O.canvas.height!==Sl)&&(O.canvas.width=xa,O.canvas.height=Sl);let Qt=O.ctx;Qt.setTransform(1,0,0,1,0,0),Qt.clearRect(0,0,xa,Sl),Qt.setTransform(H,0,0,H,Sn*H,Sn*H),Ln.paint(Qt,Sn),Jt=_,_.since&&El-_.since>=_.over&&xe(_);let ds=Math.max(0,Ln.live?Math.min(ke.fade,Y):ke.fade),ju=_.pic.tex!==null&&_.w===xa&&_.h===Sl&&_.reach===Sn,K0=ds>0?Be(O.canvas):null;ju&&K0&&_.glance&&ae(K0,_.glance)&&oe()?(xl=!0,_.since=El,_.over=ds,_.even=!!Ln.live,_.dx=(p.left-_.left)*H/xa,_.dy=-(p.top-_.top)*H/Sl):ju||(_.since=0),_.glance=K0,_.w=xa,_.h=Sl,_.at=El,_.left=p.left,_.top=p.top,_.reach=Sn,C.push(_),q=!1}}if(_.since){q=!1;let Qt=(El-_.since)/_.over;di=Qt>=1?1:_.even?Qt:.5-.5*Math.cos(Math.PI*Qt),Qt<1&&ve.add(o)}G("uAroundBox",(_.left-p.left-_.reach)/V,(_.top-p.top-_.reach)/V,_.w/H/V,_.h/H/V),G("uAroundScale",H*V),G("uReach",Sn/V)}else G("uAroundBox",0,0,1,1),G("uAroundScale",1),G("uReach",0);G("uTextured",K?1:0),G("uRefract",K?.refract??0),G("uMag",K?.magnify??0),G("uDisp",K?.dispersion??0),G("uBlurCenter",K?.blurCenter??0),G("uBlurEdge",K?.blurEdge??0),G("uBlurShift",Math.log2(Math.max(V*D/2.27,.001))),G("uFrost",K?.frost??0),G("uBackSkip",lt),G("uFrostBlur",Math.max(0,K?.blur??0)/V),G("uFrostMix",k(K?.blurMix??1));let Xu=Math.max(0,K?.radial??0);G("uRadial",Xu&&Xu*window.innerWidth/V,Xu&&Xu*window.innerHeight/V);let la=K?.bezel&&K.bezel.depth>0?K.bezel:void 0;G("uBezel",la?la.depth/V:0,la?la.bend/V:0,la?k(la.zoom??1,.25,8):1,la?Math.max(0,la.split??0):0),G("uBezelShine",la?k(la.shine??0):0);let Ne=p.face;if(Ne||K?.tab||p.frame){let _=p.frame;G("uFrame",_?.shine??0,_?.sheen??0,_?.hairline??0,_?.hairlineCap??0),G("uFrameOn",k(_?.body??0),_?1:0),G("uTab",K?.tab?.lift??0,K?.tab?.size??0,K?.tab?.zoom??1,K?.tab?.dark?1:0),G("uFace",Ne?.lift??0,Ne?.gain??0,Ne?.curve??0,Ne?.saturation??0),G("uFaceBend",Ne?.bezel??0,Ne?.pull??0,k(Ne?.dim??0),Ne?.gamma??1),G("uFaceLight",Ne?.shine??0,Ne?.sheen??0,Ne?.hairline??0,Ne?.hairlineCap??0),G("uFaceMore",k(Ne?.share??1),Math.max(0,Ne?.frost??K?.blur??0)/V,Math.max(1,Ne?.spread??3)/V);let Ut=Ne?.tint;G("uFaceTint",Ut?.color[0]??0,Ut?.color[1]??0,Ut?.color[2]??0,k(Ut?.alpha??0)),G("uFaceMade",Ne?.split??0,Ne?.squircle?1:k(_?.body??0)),G("uFaceAim",Ne?.kitLight!==void 0?-1:(Ne?.follow??0)*Bo(p).mix),G("uFaceCast",Ne?.shadow.y??0,Ne?.shadow.sigma??1,Ne?.shadow.alpha??0,K?.tab?.px??1)}G("uCssPx",1/V),G("uSize",J,ne),G("uRoom",Math.max(0,p.room?.x??0)*D,Math.max(0,p.room?.top??0)*D),G("uUnit",V*D),G("uDevicePx",1/(V*D)),G("uCenter",p.cx/V,p.cy/V),G("uHalf",Math.max(p.hx/V,.5),Math.max(p.hy/V,.5));let Gl=Math.max(0,Math.min(p.radius,p.hx-.5,p.hy-.5)/V);G("uRadius",Gl);let Ho=K?la?la.depth/V:p.band??0:0;G("uBand",Ho);let Qi=_=>Math.min(Math.max(_,Ho),Math.max(0,(Math.min(p.hx,p.hy)-.5)/V));G("uFieldRadius",Qi(Gl));let[_g,Dg,Lg,Ng]=p.corners?p.corners.map(_=>Math.max(0,Math.min(_,p.hx-.5,p.hy-.5)/V)):[Gl,Gl,Gl,Gl];G("uCorners",_g,Dg,Lg,Ng),G("uFieldCorners",Qi(_g),Qi(Dg),Qi(Lg),Qi(Ng)),G("uBodyX",p.bodyX/V),G("uDrop",(p.droplet?.x??0)/V,(p.droplet?.r??0)/V,(p.droplet?.k??0)/V);let Fo=p.droplets,Bg=Fo?Math.min(L2.length,Fo.length):0;G("uDropCount",Bg);for(let _=0;_<Bg;_++)G(L2[_],Fo[_].x/V,Fo[_].y/V,Fo[_].r/V,Fo[_].k/V);let Nn=p.blob;G("uBlob",(Nn?.x??0)/V,(Nn?.y??0)/V,(Nn?.hx??0)/V,(Nn?.hy??0)/V),G("uBlobShape",(Nn?.r??0)/V,(Nn?.k??0)/V),G("uBlobNeck",(Nn?.neck?.x??0)/V,(Nn?.neck?.w??0)/V),G("uBlobFade",Nn?.fade?.amount??0,Nn?.fade?.reach??.5);let Hl=Nn?.material;G("uBlobMat",k(Hl?.frost??0),Math.max(0,Hl?.blur??0)/V,Math.max(.05,Hl?.bendCurve??1.6),.35*Math.max(.05,Hl?.bendDepth??1)),G("uBlobLine",Math.max(0,Hl?.borderWidth??0)/V,k(Hl?.borderAlpha??0),Hl?1:0,k(Hl?.borderShade??1));let j0=Hl?.color??p.color;G("uBlobLook",j0[0],j0[1],j0[2],Math.max(0,Hl?.saturation??p.tune?.saturation??1)),G("uBevel",Math.max(p.bevel,2));let wl=p.tune??{};G("uRim",.55*p.strength*(wl.rim??1)),G("uCaustic",.08*p.strength*(wl.caustic??1)),G("uInner",.1*p.strength*(wl.inner??1)),G("uTopRefl",.3*p.strength*(wl.reflection??1)),G("uTopBase",.02*p.strength*(wl.reflection??1)),G("uRimWidth",Math.max(.05,wl.rimWidth??1)),G("uFresnel",.02*(wl.fresnel??1));let Ug=p.reflection?k(p.reflection.height*ke.reach,ke.reachMin,Math.max(ke.reachMin,ke.reachMax)):0,kx=Math.max(.01,ke.depth)*Math.max(1,Math.min(p.hx,p.hy,Ug||1/0))/V;G("uMirror",k(ke.line)*aa,ke.band*aa,kx,k(ke.dim)),G("uSoft",Math.max(0,ke.soft)*Ug/V);let Q0=Math.max(ke.near+ke.mid+ke.far,.001);G("uSeen",ke.near/Q0,ke.mid/Q0,ke.far/Q0,Math.max(0,ke.gain)),G("uBounce",Math.max(0,ke.bounce),k(ke.tint)*yl),G("uFall",Math.max(.05,ke.fall)),G("uUnder",Math.max(0,ke.under),Math.max(ke.under+.001,ke.underFull)),G("uBendCurve",Math.max(.05,wl.bendCurve??1.6)),G("uEdgeBand",.35*Math.max(.05,wl.bendDepth??1)),G("uSaturation",Math.max(0,wl.saturation??1)),G("uFrostEdge",Math.max(.05,wl.frostEdge??1)),G("uShadow",p.shadow*p.strength),G("uShadowSoft",p.shadowSoftness),G("uShadowOffset",p.shadowOffset),G("uShadowFlush",p.shadowFlush?1:0),G("uSurface",...p.surface),G("uColor",...p.color),G("uEdgeClear",p.edgeClear),G("uBorder",...p.border??p.color);let Z0=p.outline&&p.outline.alpha>0?Math.max(0,p.outline.width):0;G("uBorderWidth",p.border?(Math.max(0,p.borderWidth??1)+Z0)/V:0),G("uOutline",...p.outline?.color??p.color,Z0?k(p.outline.alpha):0),G("uOutlineWidth",Z0/V),G("uBorderAlpha",k(p.borderAlpha??1));let{aim:Gg,mix:Xx}=Bo(p);G("uLightDir",Math.cos(Gg),Math.sin(Gg)),G("uLightMix",Xx);let hi=p.glow??as(o);G("uGlow",(hi?.x??0)/V,(hi?.y??0)/V,(hi?.r??0)/V,Math.max(0,hi?.amount??0)),G("uGlowHalo",hi?.halo?hi.halo.around==="blob"&&Nn?2:1:0,k(hi?.halo?.amount??0)),G("uGlowBlob",k(hi?.blob??1));let vt=Vn.get(o),Zi=p.lightOf&&p.lightOf!==o?Vn.get(p.lightOf):void 0;if(vt&&(vt.lent=!!Zi),Zi)vt={...Zi,x:Zi.x+Zi.sx-Zi.bodyX-p.screenX,y:Zi.y+Zi.sy-p.screenY};else if(Pn.on&&p.pointerLight!==!1){if(!vt){let Ut=Pt(o);vt={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Ut&&getComputedStyle(Ut).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1,lent:!1},Vn.set(o,vt)}vt.sx=p.screenX+p.bodyX,vt.sy=p.screenY,vt.hx=p.hx,vt.hy=p.hy,vt.bodyX=p.bodyX,vt.blob=Nn?{x:Nn.x,y:Nn.y,hx:Nn.hx,hy:Nn.hy}:null;let _=vt.press||ft.id!==-1&&ts(o,vt)&&Cc(o);_!==vt.press&&(qt=!0,_&&(vt.x=ft.x-p.screenX,vt.y=ft.y-p.screenY,vt.onBlob=es(vt)&&(Math.abs(ft.x-vt.sx)>vt.hx||Math.abs(ft.y-vt.sy)>vt.hy))),vt.press=_}let fs=vt?Oc(vt,p):null;fs?G("uLight",fs[0]/V,fs[1]/V,fs[2]/V,fs[3]):G("uLight",0,0,1,0);let Ki=o.button===!0&&ai.on?pa.get(o):void 0,qu=Ki?Math.min(Ue,Ki.length/si):0;G("uNearCount",qu),qu&&G("uNearFade",Math.max(.01,ai.lightFade));for(let _=0;_<qu;_++){let Ut=Uo[_];for(let Sn=0;Sn<Ut.length;Sn++){let xa=_*si+Sn*4;G(Ut[Sn],Ki[xa],Ki[xa+1],Ki[xa+2],Ki[xa+3])}G(Go[_],Ki[_*si+si-2],Ki[_*si+si-1])}for(let _ of p.shows??[])G("uShows",_.x,_.y,_.w,_.h);if(q&&L.sent.length===zn.length&&zn.every((_,Ut)=>_===L.sent[Ut]))return;L.still=!Ee&&p.face&&p.face.bezel>0&&(p.face.share??1)>=1&&!((K?.tab?.lift??0)>0)&&tl(L.sent)?L.still+1:0,L.sent=zn.slice(),L.clear=!1;let Yu=el(J,ne);t.activeTexture(t.TEXTURE0);let Nc=!!K&&!z(p,D,qu);$&&Ee?$.held=h($.back,Ee.back.canvas,!0,Ot,Nc,p.face?c.face:c.clear):t.bindTexture(t.TEXTURE_2D,$?.back.tex??se.back),$?.back.tex&&(Nc&&!Ee&&!$.levels&&(t.generateMipmap(t.TEXTURE_2D),L.still=0),(Nc||Ee)&&($.levels=Nc)),t.activeTexture(t.TEXTURE1),$&&Ee?.front&&be?h($.front,Ee.front.canvas,!1):t.bindTexture(t.TEXTURE_2D,jt&&$?.front.tex||se.front),Jt&&xl?([Jt.pic,Jt.was]=[Jt.was,Jt.pic],t.activeTexture(t.TEXTURE5),h(Jt.next,O.canvas,!0)):Jt&&(t.activeTexture(Jt.since?t.TEXTURE5:t.TEXTURE2),h(Jt.since?Jt.next:Jt.pic,O.canvas,!0)),Ha?.since&&(di>=1?xe(Ha):Z(Ha,di)),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,Ha?.pic.tex||se.back);let mi=U(p,D),Hg=mi?Math.ceil(J/mi)+1:0,Fg=mi?Math.ceil(ne/mi)+1:0,kg=mi>0&&I(Hg,Fg),Bt=Lt(ln(p,qu>0,kg));if(!Bt)return Ul(t.isContextLost()?void 0:null);gn(Bt),Ac(Bt);let Xg=je.get(o);Xg&&!L.still&&(Xg.colours=0);let ya=L.still>=wn.after&&Bt.keptAt?Ke(o,p,D,J,ne,qu):void 0,Vu=ya?.colours===3;if(Bt.reads&&!Vu&&(t.uniform3f(Bt.keptAt,0,0,0),Bt.reads=!1),kg&&!Vu){let _=1/(mi*W.w),Ut=1/(mi*W.h);t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,se.front),t.bindFramebuffer(t.FRAMEBUFFER,W.fbo),t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR_ATTACHMENT0]),t.viewport(0,0,Hg,Fg),t.uniform4f(Bt.frostPassAt,1,mi,_,Ut),t.uniform2f(Bt.origin,0,0),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindTexture(t.TEXTURE_2D,W.tex),t.uniform4f(Bt.frostPassAt,2,mi,_,Ut),Bt.frostPassHeld=2}else Bt.frostPassHeld&&(t.uniform4f(Bt.frostPassAt,0,1,0,0),Bt.frostPassHeld=0);ya&&!Vu&&(t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D_ARRAY,rt),t.bindFramebuffer(t.FRAMEBUFFER,_n),t.framebufferTextureLayer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,ya.tex,0,ya.colours++),t.viewport(-ya.x,-ya.y,J,ne),t.uniform3f(Bt.keptAt,ya.colours,ya.x,ya.y),t.uniform2f(Bt.origin,-ya.x,-ya.y),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),Bt.reads=!0),(Vu||Bt.reads)&&(Vu&&(t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D_ARRAY,ya.tex)),t.uniform3f(Bt.keptAt,Vu?4:0,ya?.x??0,ya?.y??0),Bt.reads=Vu);let qg=ze(p,D,J,ne,qu,!!hi?.halo)??{x:0,y:0,w:J,h:ne},Yg=p.shows?vl(p.shows,qg,D):[qg];t.uniform2f(Bt.origin,Yu.x,Yu.y),t.viewport(Yu.x,Yu.y,J,ne),t.enable(t.SCISSOR_TEST);for(let _ of Yg)t.scissor(Yu.x+_.x,Yu.y+ne-_.y-_.h,_.w,_.h),t.drawArrays(t.TRIANGLES,0,3);t.disable(t.SCISSOR_TEST),Bt.warm=!0,Nl.push({v:o,...Yu,w:J,h:ne,only:Yg}),o.canvas.settle=fa,o.drawn?.()},sn=new Set,Dn=o=>{let f=!1;for(let x of[...sn])x(o)?f=!0:sn.delete(x);return f},ta=!1,Bu=0,Yi=o=>{let f=Bu?Math.min((o-Bu)/1e3,.03333333333333333):.016666666666666666;Bu=o,ta=Dn(f),ta?requestAnimationFrame(Yi):Bu=0},Uu=()=>{ta||!sn.size||(ta=!0,requestAnimationFrame(Yi))},Ga=0,Gu=0,Dc=o=>{if(Ga=0,ct)return;for(let q of on.keys()){let $=q.visible?Ou(Le(q)):void 0;$?.ready===void 0&&$&&st($)&&me($)}ui.clear();let f=Gu?Math.min((o-Gu)/1e3,1/30):1/60;Gu=o;let x=ma.matches,S=Ve.active&&!x?1:0,E=Ve.mix;Ve.mix+=(S-Ve.mix)*Math.min(1,f*6),Math.abs(Ve.mix-S)<.002&&(Ve.mix=S);let T=Ve.moved||Ve.mix!==E,p=Ve.slid;Ve.moved=Ve.slid=!1;let L=Ve.mix!==S;Re=Ae||L,Dn(f)&&(L=Re=!0);let D=ai.on;if(!D&&pa.size){for(let q of pa.keys())q.near=void 0,q.dirty=!0;pa.clear()}let Q=[],J=!1,ne=!1,V=Nu;Nu=!1;for(let q of vn){if(on.size&&Y0(q,o)){q.visible&&(ne=!0);continue}let $=q.step(f,x),Ee=is(q,f,x),be=$||Ee,jt=Yt(q,f,x),lt=ns(q,f,x),Ot=jt||lt;(be||Ot)&&(L=Re=!0);let yl=D&&q.button===!0;yl&&q.visible!==ss.has(q)&&(V=!0);let aa=ve.delete(q);if(!q.visible)continue;let Pe=q.repaint===!0;if(q.around==="changed"){let xl=F.get(q);xl&&J?ne=!0:(q.around=void 0,xl&&(J=aa=xl.due=!0))}let Ln=p&&!T&&zc(q),Jt=T||p&&!Ln;if(Ln&&yl&&(V=!0),be||Ot||q.dirty||Pe||Jt||aa){let xl=!(be||Ot||q.dirty||Pe||Jt),Ha=q.dirty;q.dirty=!1,q.repaint=!1;let di=!(be||Ot||Ha||Pe);if(yl?Q.push({v:q,refresh:Ha,repaint:be||Ha||Pe,kept:xl,lightOnly:di}):nl(q,Ha,be||Ha||Pe,void 0,xl,di),ct)return}}if(D&&(Q.length||V)){let q=new Map;for(let be of Q)q.set(be.v,be.v.lens(be.refresh));let{changed:$,regrouped:Ee}=Ba(q);for(let be of Q)nl(be.v,be.refresh,be.repaint||Ee.has(be.v),q.get(be.v),be.kept,be.lightOnly&&!$.has(be.v)&&!Ee.has(be.v));for(let be of $)be.visible&&!on.has(be)&&!Q.some(jt=>jt.v===be)&&nl(be,!1,Ee.has(be),q.get(be))}if(Lo(L),qt&&(L=!0),qt=!1,L)for(let q of C)q.busy=!0;if(C.length=0,Ae=L,L)tt();else{Ga||(Gu=0);let q=!1;for(let[$,Ee]of F)Ee.busy&&(Ee.busy=!1,Ee.due=!0,Ee.at=0,$.repaint=!0,q=!0);q&&tt()}(ve.size||ne)&&tt(),Ga||ri();let K=on.size>0&&un();pl&&!K&&Jn(),pl=K},tt=()=>{!Ga&&!ct&&(Ga=requestAnimationFrame(Dc))},Hu=()=>{for(let o of vn)o.dirty=!0;tt()},cs=120,nt={at:0,timer:0,boxes:new Set,beside:new Set},na=()=>{let o=cs-(performance.now()-nt.at);if(o>1){nt.timer=window.setTimeout(na,o);return}nt.timer=0,nt.boxes.clear();let f=!1;for(let x of nt.beside)vn.has(x)&&(x.around="changed",f=!0);nt.beside.clear(),f&&tt()};window.addEventListener("scroll",o=>{let f=o.target instanceof Element?o.target:null;if(!(!f||!F.size)){if(!nt.boxes.has(f)){nt.boxes.add(f);let x;for(let[S,E]of F){if(!S.visible||!E.w||nt.beside.has(S)||f.contains(S.canvas))continue;x??=f.getBoundingClientRect();let T=S.canvas.getBoundingClientRect();x.right>T.left-E.reach&&x.left<T.right+E.reach&&x.bottom>T.top-E.reach&&x.top<T.bottom+E.reach&&(nt.beside.add(S),S.around="moving")}}nt.at=o.timeStamp,nt.timer||(nt.timer=window.setTimeout(na,cs))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",o=>{o.pointerType==="mouse"&&(Ve.x=o.clientX,Ve.y=o.clientY,Ve.active=!0,Ve.moved=!0,tt())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{Ve.active=!1,Ve.moved=!0,tt()}),window.addEventListener("pointerdown",o=>{if(!gt.on||o.button!==0||ma.matches||!(o.target instanceof Node)||ug.has(o))return;let f=null,x=null;for(let T of vn){let p=Pt(T);if(!(T.pull!==!0||!p||!p.contains(o.target)||p.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(ga.get(T)?.by)return;(!x||x.contains(p))&&(f=T,x=p)}}if(!f||!x)return;let S=Xi(f);if(!S.moved){let T=getComputedStyle(x).translate;S.own=!T||T==="none"?null:T.split(" ")}let E=qi(x,S);S.by={id:o.pointerId,x:o.clientX,y:o.clientY,nowX:o.clientX,nowY:o.clientY,cx:E.x,cy:E.y,lastX:E.x,lastY:E.y,size:Math.max(x.offsetWidth,x.offsetHeight)},S.driftX=S.driftY=0,f.held=!0,tt()},{passive:!0,capture:!0}),window.addEventListener("pointermove",o=>{for(let f of ga.values())f.by?.id===o.pointerId&&(f.by.nowX=o.clientX,f.by.nowY=o.clientY,tt())},{passive:!0,capture:!0});let Vi=o=>{for(let[f,x]of ga)x.by?.id===o.pointerId&&(ls(f,x),tt())};window.addEventListener("pointerup",Vi,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Vi,{passive:!0,capture:!0});let ji=()=>{Ve.moved=!0,tt()};window.addEventListener("pointermove",o=>{!Pn.on||o.pointerId!==ft.id||(ft.x=o.clientX,ft.y=o.clientY,ft.over=o.target,Ve.slid=!0,tt())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",o=>{!Pn.on||o.button!==0||ug.has(o)||(ft.x=o.clientX,ft.y=o.clientY,ft.over=o.target,ft.id=o.pointerId,ji())},{passive:!0,capture:!0});let Lc=o=>{if(o.pointerId===ft.id){ft.id=-1,ft.over=null;for(let f of Vn.values())f.press=!1;ji()}};window.addEventListener("pointerup",Lc,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Lc,{passive:!0,capture:!0}),window.addEventListener("pointerdown",o=>{if(o.button!==0||ug.has(o)||!(o.target instanceof Node))return;let f=o.target instanceof Element?o.target.closest(Du):null,x=f&&!f.matches('[data-disabled], [aria-disabled="true"]')?f:null,S=null,E=null;for(let p of vn){let L=Pt(p);!L||L.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(p.button===!0||!!p.flash?!(p.pressArea??L).contains(o.target):!x||p.choices===!1||!p.visible||!L.contains(x))||(!E||E.contains(L))&&(S=p,E=L)}let T=S&&Lu(S,o.clientX,o.clientY,S.button===!0||S.flash?void 0:x??void 0);T&&(T.by=o.pointerId)},{passive:!0,capture:!0});let Fu=o=>{for(let f of yn.values())f.by===o.pointerId&&(f.by=-1,tt())};window.addEventListener("pointerup",Fu,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Fu,{passive:!0,capture:!0});let ku=o=>{if(o.key!==" "&&o.key!=="Enter")return;let f=o.type==="keydown";if(f&&o.repeat)return;if(!f){for(let L of yn.values())L.key=!1;return tt()}let x=document.activeElement;if(!x)return;let S=x.closest(Du),E=S&&!S.matches('[data-disabled], [aria-disabled="true"]')?S:null,T=null,p=null;for(let L of vn){let D=Pt(L);if(!(!D||D.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(L.button===!0){if(!x.contains(L.canvas))continue;let Q=Lu(L);Q&&(Q.key=!0)}else E&&L.choices!==!1&&L.visible&&D.contains(E)&&(!p||p.contains(D))&&(T=L,p=D)}if(T&&E){let L=E.getBoundingClientRect(),D=Lu(T,L.left+L.width/2,L.top+L.height/2,E);D&&(D.key=!0)}tt()};window.addEventListener("keydown",ku,!0),window.addEventListener("keyup",ku,!0),window.addEventListener("focusout",()=>{for(let o of yn.values())o.key=!1;tt()},!0);let fi=o=>{if(o.key!==" "&&o.key!=="Enter")return;let f=o.type==="keydown";if(f&&(!Pn.on||o.repeat))return;let x=document.activeElement;for(let[S,E]of Vn){let T=f&&!E.free&&!!x&&x.contains(S.canvas);T&&!E.key&&!E.press&&(E.x=E.bodyX,E.y=0),E.key=T}tt()};window.addEventListener("keydown",fi,!0),window.addEventListener("keyup",fi,!0),window.addEventListener("focusout",()=>{for(let o of Vn.values())o.key=!1;tt()},!0),new MutationObserver(Hu).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Hu).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Hu),window.addEventListener("resize",Hu,{passive:!0});let Ul=o=>{if(!ct){ct=!0;for(let{v:f}of Nl)delete f.canvas.settle;Nl.length=0;for(let f of vn)f.lost(),f.ctx.clearRect(0,0,f.canvas.width,f.canvas.height);for(let[f,x]of ga){let S=Pt(f);f.held=!1,S&&x.moved&&(S.style.translate=""),S&&x.scaled&&(S.style.scale="")}ga.clear(),Uu(),M0=o}};e.addEventListener("webglcontextlost",()=>Ul(void 0));for(let o of YT.splice(0))Co(o,!0);return a||Co([]),{prepare:Co,add:o=>{vn.add(o),Nu=!0,o.parts&&(Co(o.parts),Mc(o)&&on.set(o,{since:0})),tt()},remove:o=>{o.canvas.settle&&fa(),delete o.canvas.shows,vn.delete(o),ri(),on.delete(o)&&Jn(),Vn.delete(o),yn.delete(o),o.button===!0&&(Nu=!0,tt()),pa.delete(o),ss.delete(o),o.near=void 0;let f=ga.get(o);if(f){ga.delete(o),o.held=!1;let E=Pt(o);E&&f.moved&&(E.style.translate=""),E&&f.scaled&&(E.style.scale="")}let x=F.get(o);x&&(F.delete(o),ve.delete(o),clearTimeout(x.timer),t.deleteTexture(x.pic.tex),t.deleteTexture(x.was.tex),t.deleteTexture(x.next.tex)),jn(o);let S=R.get(o);S&&(R.delete(o),t.deleteTexture(S.back.tex),t.deleteTexture(S.front.tex))},wake:tt,light:(o,f)=>{o.button===!0||f?.press?Lu(o,void 0,void 0,void 0,f?.on,f?.press===!0&&o.button!==!0,f?.brief):Lu(o,void 0,void 0,f?.on??Pt(o)??void 0,void 0,!1,f?.brief)},lit:o=>(yn.get(o)?.glow.x??0)>.004||(Vn.get(o)?.glow.x??0)>.004,drive:o=>(sn.add(o),ct?Uu():tt(),()=>{sn.delete(o)}),awaits:o=>[...on.keys()].some(f=>f.visible&&Pt(f)===o),resolveColor:$r}}var M0,YT=[];function Bi(){return typeof window>"u"?null:(M0===void 0&&(M0=qT()),M0)}var bc={frosted:.29,clear:.55,hold:.35,fade:.5},sg={dim:.35,busy:.25,frost:3},G2={text:1.5,light:.5},cg={reading:.03,dim:.06,frost:1},jr=16,H2=384,vc=(e,t,n)=>{let a=Math.min(1,Math.max(0,(n-e)/(t-e)));return a*a*(3-2*a)},F2=e=>vc(.1,.4,e.detail),Wa;function k2(e,t,n,a){Wa===void 0&&(Wa=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}));let l=Math.max(2,Math.min(H2,Math.round(t.w/n))),i=Math.max(2,Math.min(H2,Math.round(t.h/n)));if(!Wa)return null;(Wa.canvas.width<l||Wa.canvas.height<i)&&(Wa.canvas.width=Math.max(Wa.canvas.width,l),Wa.canvas.height=Math.max(Wa.canvas.height,i)),Wa.fillStyle=a,Wa.fillRect(0,0,l,i),Wa.drawImage(e,t.x,t.y,t.w,t.h,0,0,l,i);let u;try{u=Wa.getImageData(0,0,l,i).data}catch{return null}let s=(A,B)=>{let v=(Math.min(i-1,B)*l+Math.min(l-1,A))*4;return(.2126*u[v]+.7152*u[v+1]+.0722*u[v+2])/255},r=0,c=0,d=0,h=0;for(let A=0;A<jr;A++)for(let B=0;B<jr;B++){let v=Math.abs(Math.sin(B*12.9898+A*78.233)*43758.5453)%1,b=Math.abs(Math.sin(B*39.3468+A*11.135)*43758.5453)%1,y=Math.floor((B+v)/jr*l),w=Math.floor((A+b)/jr*i),z=s(y,w);h+=Math.abs((s(y+1,w)+s(y+2,w))/2-z)+Math.abs((s(y,w+1)+s(y,w+2))/2-z),r+=z,c+=z*z,d+=z>=.6?1:0}let m=jr*jr,g=Math.min(2,Math.max(1,1/n)),M=r/m;return{luma:M,contrast:Math.min(1,2*Math.sqrt(Math.max(0,c/m-M*M))),bright:d/m,detail:Math.min(1,2*h*g/m)}}var fg=e=>{let t=F2(e);return{dim:sg.dim*vc(.3,.75,Math.max(e.luma,2*e.bright))+sg.busy*t*vc(.03,.2,e.bright),frost:sg.frost*t}},dg=(e,t)=>t==="light"?e.luma<.6||e.contrast>.32?"dark":"light":e.luma>.7&&e.contrast<.22?"light":"dark";function X2(e,t){let n=null,a=null,l=t?"dark":"light",i=t?1:0,u=0,s=r=>{if(!n)return!0;if(!e)return Object.keys(r).some(h=>Math.abs(r[h]-n[h])>cg.reading);let[c,d]=[fg(n),fg(r)];return dg(r,l)!==dg(n,l)||Math.abs(d.dim-c.dim)>=cg.dim||Math.abs(d.frost-c.frost)>=cg.frost};return{read:r=>s(r)?(n=r,!0):!1,step:(r,c)=>{if(!n)return!1;let d=!a,h=!1;if(!a||c)a=n;else if(a!==n){let m=1-Math.exp(-Math.min(r,.1)/(e?bc.clear:bc.frosted)),g={...a};for(let M of Object.keys(g))g[M]+=(n[M]-g[M])*m;h=Object.keys(g).some(M=>Math.abs(g[M]-n[M])>.004),a=h?g:n}if(e){let m=dg(n,l);u=m===l?0:u+r,m!==l&&(d||c||u>=bc.hold)&&(l=m,u=0);let g=l==="dark"?1:0;i=d||c?g:i<g?Math.min(g,i+r/bc.fade):Math.max(g,i-r/bc.fade),h||=i!==g||u>0}return h},tone:()=>e&&n?l:null,apply:(r,c=null)=>{if(!a)return;let d=F2(a);if(e){let g=fg(a);r.frost=Math.max(r.frost??0,Math.round(g.frost/1.5)*1.5);let M=c?c==="light"?1:0:i;r.dim=g.dim*M*M*(3-2*M);return}let h=Math.round(d*12)/64;r.lift=r.lift*(1-h)+((c?c==="light":t)?0:h),r.gain*=1-h,r.curve*=1-h,r.saturation*=1-h;let m=a.luma*(1-d)*(1-vc(.1,.4,a.contrast));r.shadow={...r.shadow,alpha:Math.min(1,r.shadow.alpha*(1+G2.text*d)*(1-G2.light*vc(.6,.95,m)))}}}}var A0=kl(ps(),1);var ZT=kl(wo(),1);var QT=(0,A0.createContext)(null);function j2(e,t="liquid"){let n=(0,A0.useContext)(QT);return e??n??t}var Ui={frost:10,light:{gamma:1.4,lift:128/255,gain:.55,curve:.06,saturation:1.2,shine:.198,sheen:.099,hairline:.38,hairlineCap:.3},dark:{gamma:.8,lift:30/255,gain:.83,curve:.405,saturation:1.3,shine:.275,sheen:.0825,hairline:.46,hairlineCap:0},shadow:{control:{y:7,sigma:2.2,alpha:.012},panel:{y:8,sigma:12,alpha:.06},floating:{y:8,sigma:24,alpha:.12},floatingDark:{y:8,sigma:24,alpha:.18}}},yc={bezel:.36,pull:1.3,split:.22,light:{shine:.165,sheen:.099,hairline:.34,hairlineCap:.3},dark:{shine:.22,sheen:.0825,hairline:.34,hairlineCap:0}};function mg(e,t){if(t<.45)return null;let n=.2126*e[0]+.7152*e[1]+.0722*e[2];return n<.52?"light":n>.78?"dark":null}function Q2(e,t=1){let{shine:n,sheen:a,hairline:l,hairlineCap:i}=e?Ui.dark:Ui.light;return{shine:n,sheen:a,hairline:l,hairlineCap:i,body:t}}var hg={follow:1,shine:1.5,dark:{gain:.62,curve:.34}};function Z2(e,t,n,a,l=!1,i=.5){let u=a?Ui.dark:Ui.light,s=Math.max(1,Math.min(t,n)),r=k((s-64)/96),{control:c,panel:d,floating:h,floatingDark:m}=Ui.shadow,g=e==="hybrid",M=e==="clear",A=e==="frosted"?k(i)-.5:0,B=1-(a?.3:.5)*A;return{...A?{...u,lift:a?u.lift:k(u.lift*(1+.5*A)),gain:u.gain*B,curve:u.curve*B,saturation:u.saturation*(1-.4*A)}:u,...A?{frost:Ui.frost*(1+.8*A)}:void 0,...M?{frost:0,lift:0,gain:1,curve:0,saturation:1,split:yc.split}:void 0,...g&&a?hg.dark:void 0,shine:u.shine*(g?hg.shine:1),...M?a?yc.dark:yc.light:void 0,dark:a,follow:g&&!a?hg.follow:void 0,...g&&a?{kitLight:.6,hairline:0}:void 0,bezel:Math.min(20,s*(M?yc.bezel:.25)),pull:Math.min(M?yc.pull:1,120/s),shadow:l?a?m:h:{y:Dt(c.y,d.y,r),sigma:Dt(c.sigma,d.sigma,r),alpha:Dt(c.alpha,d.alpha,r)}}}var Ru=kl(wo(),1),K2=1.08,KT=1.04,P2=.08,PT=6,WT=.25,W2=new WeakMap;var J2=new WeakMap;var xc={tint:.85,blur:3,in:14,out:7,after:500},JT=200,I2=.16,$2=.15,C0={x:24,y:20},wc={amount:.5,in:30,out:5,even:4,back:12},z0={after:120,apart:50},ex=0,tx=0;function IT(e,t){let n=()=>{let a=Math.max(ex,tx+z0.after)-performance.now();if(a>0)return e(window.setTimeout(n,a));ex=performance.now()+z0.apart,e(0),t()};e(window.setTimeout(n,z0.after))}var gg=24,pg=128,$T=`
${B2}
/* Layered, so a utility class on the host (absolute, fixed) still wins over relative. */
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
/* Unlayered on purpose: once the glass draws, it must beat the host's own fill utilities. */
/* No grey flash on a tap: the glass answers the press itself. */
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
/* Focus as an outline: the reset above clears box-shadow, focus rings included, and forced colors draws no shadows. Unlayered, so it beats a host's outline-none. */
[data-glass-host]:focus-visible{outline:2px solid #3291FF;outline-offset:2px}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
/* Swapped labels and icons rise from a soft blur; a check draws itself in. */
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
/* What a button says changes letter by letter, each letter out of a blur and the dark (GlassSwap). */
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
/* A hidden fallback stops moving too. Its marquee ran on unseen, on the main thread, and made the browser work out the page's layers again on every frame of anything else on the page. */
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
/* Reduced motion keeps what is not movement: a swap fades, a spinner breathes instead of turning. */
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}
`;function e3(){return(0,Ru.jsx)("style",{href:"liquid-glass",precedence:"default",children:$T})}function nx({material:e="clear",droplet:t="none",tint:n,blur:a,backdrop:l,live:i=!1,slack:u=0,except:s,trigger:r,disabled:c=!1,swell:d=!0,flash:h=0,pulse:m,pulseHold:g,pull:M=!0,restHeight:A,optics:B,surface:v,darkSurface:b,look:y,floating:w=!1}){let z=j2(v==="clear"?void 0:v),R=v==="clear"?v:z,O=e==="clear"&&R!=="liquid"?R:null,C=O&&(b??O),F=O==="frosted"||O==="clear"?y:void 0,H=F?.amount??.5,ve=F?.color??"",pe=!!F?.adaptive,Se=!!F,fe=n??.6,le=a??0,Be=!O&&n===void 0&&a===void 0&&B?.dark?.tint===void 0,ae=(0,hn.useRef)(null),de=(0,hn.useRef)(t);de.current=t;let oe=Math.max(0,typeof u=="number"?u:u.x??0),Te=Math.max(0,typeof u=="number"?u:u.y??0),xe=typeof u=="object"&&!!u.fixedWidth,Z=(0,hn.useRef)({tint:fe,blur:le,covers:Be,optics:B,restHeight:A,surfaced:O,surfacedDark:C,floating:w,amount:H,dye:ve,adaptive:pe,squircle:Se});Z.current={tint:fe,blur:le,covers:Be,optics:B,restHeight:A,surfaced:O,surfacedDark:C,floating:w,amount:H,dye:ve,adaptive:pe,squircle:Se};let Y=(0,hn.useRef)(null);(0,hn.useEffect)(()=>Y.current?.(),[t,fe,le,Be,B,A,O,C,w,H,ve,pe,Se]);let Me=(0,hn.useRef)(null),Re=(0,hn.useRef)(g);Re.current=g;let Ae=(0,hn.useRef)(null),se=(0,hn.useRef)(t);(0,hn.useEffect)(()=>{let he=se.current;se.current=t,he!==t&&he!=="none"&&t!=="none"&&Ae.current?.()},[t]);let rt=(0,hn.useRef)(m);return(0,hn.useEffect)(()=>{Object.is(rt.current,m)||(rt.current=m,Me.current?.())},[m]),(0,hn.useEffect)(()=>{let he=ae.current,P=he?.parentElement,Kt=he?.getContext("2d"),W=c?null:Bi();if(!he||!P||!Kt||!W)return;let I=e==="clear",X=0,te=0,Ye=!1,tn=null,nn=null,Ft=[1,1,1],At=[[1,1,1],[1,1,1]],Ie=null,za=1,an=null,Tt=!1,mn,st=1,ca=!1,Et=!1,kt=!1,Lt=!1,gn=!1,U={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",notes:[],taken:0,others:0,changes:0,size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,ex:0,ey:0,a:1,d:1,e:0,f:0,box:{left:0,top:0,right:0,bottom:0},read:"",scrolled:!1,timer:0,near:void 0},ln={x:0,v:0},Nt={x:0,v:0},An={x:0,v:0},Oa={x:1,v:0},Ct={x:0,v:0},Ce=[],Cn=[],re=(j,Ze,Xe,pt)=>{let zt=`${Ze.toFixed(1)}|${Xe.toFixed(3)}|${pt.toFixed(3)}`;if(Cn[j]===zt)return;Cn[j]=zt;let bt=Ce[j].el.style;bt.setProperty("--glass-drop-x",`${Ze.toFixed(1)}px`),bt.setProperty("--glass-drop-size",Xe.toFixed(3)),bt.setProperty("--glass-drop-out",pt.toFixed(3))},ee=0,me=0,ie=0,De=0,$e=[],Oe=0,ue=0,ce=0,qe=!1,Yn=()=>{qe=!1,Lt?(Nt.v+=C0.x,An.v+=C0.y):ce=I2},pn=0,un=0,pl="",Ro="",Hi="",Ja=0,Jr=j=>{pl!==j&&(pl=j,j?P.style.setProperty("--glass-bend",j):P.style.removeProperty("--glass-bend"))},Ao=()=>1+2*PT/Math.max(X,1),Jn=0,_a=null,ii=0,Co=j=>{j||_a===null?(clearTimeout(ii),ii=0,_a===null&&(Jn=j?1:0),_a!==(j?1:0)&&(j||_a!==null)&&(Le.dirty=!0),_a=j?1:0,j&&W.wake()):_a&&!ii&&(ii=window.setTimeout(()=>{ii=0,_a=0,W.wake()},xc.after))},Ia=null,on="",ui=0,zu=0,oi=null,Ir="",zo=!1,Mc=j=>{clearTimeout(zu);let Ze=performance.now(),Xe=ui+JT-Ze;if(Xe>0){zu=window.setTimeout(()=>Mc(j),Xe);return}ui=Ze;let pt=`${U.changes}|${j.x}|${j.y}|${X}|${te}|${j.a}|${j.d}|${U.fill}`;Ia&&pt!==Ir&&(Ir=pt,oi=k2(U.canvas,{x:j.x,y:j.y,w:X*j.a,h:te*j.d},j.a,U.fill)),!(!oi||!Ia?.read(oi))&&(zo=!0,Le.dirty=!0,W.wake())},Ou=()=>{let j=mn&&mg(mn.color,mn.alpha),Ze=j?j==="light"?"dark":"light":Ia?.tone()??(Tt?"dark":"light");P.dataset.glassTone!==Ze&&(P.dataset.glassTone=Ze)},Le={canvas:he,ctx:Kt,dirty:!0,visible:!1,button:d,flash:h,pull:M&&d,grow:1,step:(j,Ze)=>{let Xe=_a??0,pt=Jn!==Xe;pt&&(Jn+=(Xe-Jn)*Math.min(1,j*(Xe?xc.in:xc.out)),(Ze||Math.abs(Xe-Jn)<.004)&&(Jn=Xe,Le.dirty=!0));let zt=!!Ia?.step(j,Ze);if(Ia&&(zt||zo)&&(Ou(),Le.dirty=!0),zo=zt,Ze){ln.x=Nt.x=An.x=ln.v=Nt.v=An.v=0,Ct.x=Ye&&de.current==="apart"?1:0,Ct.v=0;for(let ma of $e)ma.x=Ct.x,ma.v=0;return Oe=Ct.x?0:1,un=Lt?1:0,ue=ce=pn=0,qe=!1,Jr(""),Oa.x=1,Le.grow=1,st!==1&&(Le.dirty=!0),st=1,!1}let bt=ue>0;ue=Math.max(0,ue-j);let rn=ce>0;ce=Math.max(0,ce-j);let On=Lt||bt||rn?1:0,fa=kt||d&&Le.held===!0||bt,Bl=fa?Math.min(K2,Ao()):On?Math.min(KT,Ao()):1,da=hl(ln,fa?1:0,_l.press,j),Da=hl(Nt,On,_l.hoverX,j),ha=hl(An,On,_l.hoverY,j),Do=hl(Oa,Bl,_l.press,j),el=de.current==="apart"&&Le.visible&&!kt,Lo=Ce.length>0,$n=Ye?hl(Ct,el?1:0,Lo?el?_l.budBody:_l.budIn:el?_l.dropletOut:_l.dropletIn,j):!1;De=Lo&&el?De+j:0;for(let ma=0;ma<Ce.length;ma++){let ct=el&&De>=Dl.wait+(ma?Dl.lead+(ma-1)*Dl.stagger:0);(hl($e[ma]??={x:0,v:0},ct?1:0,ct?_l.budOut:_l.budIn,j)||el&&!ct)&&($n=!0)}Oe=k(Oe+(el?-1:1)*j*12),qe&&(el||Ct.x<$2)&&Yn(),pn=k(pn+((bt?1:0)-pn)*Math.min(1,j*(bt?wc.in:wc.out))),!bt&&pn<.004&&(pn=0),un=k(un+(On-un)*Math.min(1,j*(On>un?wc.even:wc.back)));let La=pn*wc.amount*2*P2;Jr(pn?`${(1+La*(Nt.x-un)*te/Math.max(X,1)).toFixed(4)} ${(1+La*(An.x-un)).toFixed(4)}`:""),Le.grow=Oa.x;let ri=1-st>.004;return st=ri?st+(1-st)*Math.min(1,j*14):1,da||Da||ha||Do||$n||bt||rn||qe||pn>0||ri||pt||zt||I&&i&&Le.visible},lens:j=>{if(j){X=P.offsetWidth,te=P.offsetHeight;let et=getComputedStyle(P),ba=ze=>ze.endsWith("%")?Math.min(X,te)*parseFloat(ze)/100:parseFloat(ze)||0,Vt=ba(et.borderTopLeftRadius);tn=Vt>=Math.min(X,te)/2-.5?null:Vt;let Na=[Vt,ba(et.borderTopRightRadius),ba(et.borderBottomRightRadius),ba(et.borderBottomLeftRadius)];nn=tn!==null&&Na.some(ze=>Math.abs(ze-Vt)>.01)?Na:null;let Ba=Ye,Ua=de.current==="none"?[]:[...P.children].filter(ze=>ze.hasAttribute("data-glass-drop"));Ye=Ua.length>0;let bl=Ua.length===1?Ua[0].dataset.glassDrop:"",va=bl==="above"||bl==="beside";Ce=Ua.length>1||va?Ua.map(ze=>({x:ze.offsetLeft+P.clientLeft+ze.offsetWidth/2-X/2,y:ze.offsetTop+P.clientTop+ze.offsetHeight/2-te/2,r:ze.offsetWidth/2,el:ze})).sort((ze,vl)=>ze.x-vl.x).slice(0,4):[],Cn.length=0,ee=Ce.length>1?Math.max(0,X/2-(Ce[0].x-Ce[0].r-Math.max(0,Ce[1].x-Ce[1].r-Ce[0].x-Ce[0].r))):0,me=bl==="above"?Math.max(0,-te/2-(Ce[0].y-Ce[0].r)):0,ie=bl!=="beside"?0:Ce[0].x<0?-Math.max(0,-X/2-(Ce[0].x-Ce[0].r)):Math.max(0,Ce[0].x+Ce[0].r-X/2),Ye!==Ba&&W.wake();let Wt=W.resolveColor(Ni(P.parentElement));if(Ft=[Wt[0],Wt[1],Wt[2]],I){let ze=Z.current.optics,vl=.2126*Ft[0]+.7152*Ft[1]+.0722*Ft[2],wn=ze?.tintColor||getComputedStyle(P).getPropertyValue("--glass-tint").trim()||(vl>.5?"":ze?.dark?.tintColor??""),je=wn?W.resolveColor(wn):null,_n=je?[je[0],je[1],je[2]]:vl>.5?[1,1,1]:[0,0,0];Tt=(.2126*_n[0]+.7152*_n[1]+.0722*_n[2]>.5?"light":"dark")==="dark";let{dye:ci,adaptive:tl,surfaced:jn}=Z.current,Ke=ci?W.resolveColor(ci):null;mn=Ke?{color:[Ke[0],Ke[1],Ke[2]],alpha:Ke[3]}:void 0;let nl=tl?`${jn}:${Tt}`:"";nl!==on&&(on=nl,Ia=nl?X2(jn==="clear",Tt):null,nl&&(U.stale=!0),ui=0),Ou(),At=[_n,_n];let sn=Tt?{...ze,...ze?.dark}:ze,Dn=sn?.borderColor&&(sn.borderAlpha??0)>0?W.resolveColor(sn.borderColor):null;Ie=Dn?[[Dn[0],Dn[1],Dn[2]],[Dn[0],Dn[1],Dn[2]]]:null,za=Dn?k((sn?.borderAlpha??0)*Dn[3]):1;let ta=(sn?.outlineAlpha??0)>0?W.resolveColor(sn?.outlineColor||"#000000"):null;an=ta?{color:[ta[0],ta[1],ta[2]],alpha:k((sn?.outlineAlpha??0)*ta[3])}:null,st=1,Et=!0}else{let ze="glassReady"in P.dataset,vl=P.style.transition;P.style.transition="none",ze&&delete P.dataset.glassReady;let wn=getComputedStyle(P),je=W.resolveColor(wn.backgroundColor),_n=wn.borderTopStyle==="solid"&&parseFloat(wn.borderTopWidth)||0,ea=W.resolveColor(wn.borderTopColor),ci=wn.backgroundImage!=="none"||wn.borderTopStyle!=="solid"&&wn.borderTopStyle!=="none";ze&&(P.dataset.glassReady="",getComputedStyle(P).backgroundColor),P.style.transition=vl;let tl=xo(Ft,[je[0],je[1],je[2]],je[3]),jn=_n>0&&ea[3]>.02?xo(tl,[ea[0],ea[1],ea[2]],ea[3]):null;ca=ci||je[3]<.02&&!jn;let Ke=Et?xo(At[0],At[1],st):tl,nl=Et&&Ie?xo(Ie[0],Ie[1],st):jn??tl,sn=Et&&(Ke.some((Dn,ta)=>Math.abs(Dn-tl[ta])>.004)||!!Ie!=!!jn);At=[Ke,tl],Ie=jn?[nl,jn]:null,st=sn?0:1,Et=!0,sn&&W.wake()}}if(X<2||te<2)return null;if(ca)return gn&&(gn=!1,delete P.dataset.glassReady),null;let Ze=k(ln.x,-.12,1.15),Xe=Math.max(.5,Oa.x),pt=Dt(1,Math.min(K2,Ao()),Ze)/Xe,zt=te*P2/Xe,bt=Ce.length>0,rn=Ye?k(Ct.x,0,bt?1.2:1.06):0,On=bt?ee*rn:te*(1+WT)*rn,fa=me*(1-rn),Bl=Math.abs(ie)*(1-rn),da=Math.sign(ie),Da=Math.max(1,Z.current.restHeight??te),ha=te/2*pt+zt*An.x,Do=(X/2-te/2)*pt+zt*Dt(Nt.x-An.x,Nt.x*.5,Ol(0,.15,rn)),el=bt?Math.ceil((Ce[Ce.length-1].x-(X/2-ee))*Dl.overshoot)+2:0,Lo=Math.max(X/2*pt+zt*Nt.x,!bt&&rn>.001?Do+ha:0),$n=Le.pulled?.sx??1,La=Le.pulled?.sy??1,ri=Ja>0?Ja:$n===1&&La===1?0:Math.max(X,te)<=gt.smallUntil?gt.smallStretchMax:gt.stretchMax,ma=d?Math.ceil(rg(te)/4)+3:0,ct=Z.current.optics,No=(ct?.shadow??1)>0,Fi=(d?34:34*.6)*Math.max(.05,ct?.shadowSoftness??1)*1.5,V0=((d?22:22*.5)*Math.max(0,ct?.shadowOffset??1)*1.6+Fi)/Vr,ki=No&&(ct?.shadowSoftness??1)>1?Math.ceil(Da*Fi/Vr)+8:0,$r=ct?.bendMode!=="bezel"?0:ct.bendDepth===void 0?Math.min(.3*Math.min(X,te),36):k(ct.bendDepth)*Math.min(X,te)/2,Ve=$r>0?{depth:$r,bend:(ct?.refraction??2)*.5*$r,zoom:ct?.zoom,split:.2*Math.max(0,ct?.dispersion??.6),shine:ct?.rimShine}:void 0,ft=Ve&&Ve.bend<0?Math.ceil(-Ve.bend)+2:0,Vn=Tt?Z.current.surfacedDark:Z.current.surfaced,qt=Vn&&Vn!=="liquid"?Z2(Vn,X,Da,Tt,Z.current.floating,Z.current.amount):void 0;qt&&Z.current.squircle&&(qt.squircle=!0,qt.tint=mn,Ia?.apply(qt,mn&&mg(mn.color,mn.alpha)));let Pt=qt?Math.ceil(2.5*Math.max(Ui.frost,qt.frost??0,qt.shadow.sigma))+2:0,es=!qt&&ct?.frame?Q2(Tt):void 0,ts=es?xe?14:26:0,Cc=et=>Math.max(8,Pt,ts,Math.ceil(Lo*(1+et)-X/2+2),ma,el,ki,ft,ie?Math.ceil(Math.abs(ie))+10:0),zc=et=>Math.max(10,Pt,ts,Math.ceil(ha*(1+et)-te/2+2),ma,Math.ceil(ki/3),ft,me?Math.ceil(me)+10:0),Yt=Cc(ri),Du=zc(ri),yn=Math.max(qt?Pt+qt.shadow.y:No?Math.round(Da*Math.max(.8,V0+.08)+4)+(ki?8:0):Du,ft),xn=Du+(oe>0||Te>0?(gg-(Math.ceil(te)+Du+yn)%gg)%gg:0),Lu=ri?{x:Yt-Cc(0),top:Du-zc(0)}:void 0,ns=oe>0&&!xe?(pg-(Math.ceil(X)+2*Yt)%pg)%pg:0,as=`${Yt+X/2}px ${xn+te/2}px`,ga=$n===1&&La===1?"":`${(1/$n).toFixed(6)} ${(1/La).toFixed(6)}`;(ga!==Ro||ga&&as!==Hi)&&(he.style.transformOrigin=Hi=as,he.style.scale=Ro=ga);let Xi=P.getBoundingClientRect(),qi=k(ln.x),ls=Da/Vr,is=Dt(Vr*.42,62,qi),Bo=tn===null?999:tn*(ha/(te/2)),Oc=nn?nn.map(et=>et*(ha/(te/2))):void 0,{optics:Ue,covers:Uo}=Z.current,Go=Uo||qt?.kitLight!==void 0?Jn:0,si=Go?Dt(Z.current.tint,Math.max(Z.current.tint,xc.tint),Go):Z.current.tint,us=Go?Dt(Z.current.blur,Math.max(Z.current.blur,xc.blur),Go):Z.current.blur,_c=k(Tt?Ue?.dark?.tint??si:si);qt?.kitLight!==void 0&&(qt.kitLight=_c);let os=Math.max(k(Ue?.light??1,0,3),1e-4),rs=te*.34*La*Ol(0,.15,rn)*(1-Ol(.8,1,rn)),pa=Math.hypot(ha*La,On*pt*$n/2)-ha*La,ss=bt?Ce.flatMap((et,ba)=>{let Vt=Math.min($e[ba]?.x??0,1+Dl.overshoot),Na=Dt(Dl.seed,1,Ol(0,Math.min(1,Dl.grown+ba*Dl.grownStep),Vt)),Ba=Dt(Dt(Ce[0].x,et.x,k(Dl.from)),et.x,Vt);if(re(ba,Ba-et.x,Na,k(Vt)),Vt<=.001)return[];let Ua=Da*Dl.softness*Ol(0,.15,Vt)*(1-Ol(.8,1,Vt));return[{x:Ba,y:et.y+fa/2,r:et.r*Na,k:Ua*(1-.6*Oe)}]}):void 0,Nu=j?new Map:void 0;return{left:-Yt-P.clientLeft,top:-xn-P.clientTop,width:X+2*Yt+ns,height:te+xn+yn,room:Lu,unit:ls,cx:Yt+X/2,cy:xn+te/2-fa/2,hx:((X/2-On/2)*pt+zt*Nt.x)*$n+Bl/2,hy:ha*La+fa/2,radius:Bo,corners:Oc,bodyX:-On/2*pt*$n+da*Bl/2,droplets:ss,droplet:!bt&&rn>.001?{x:Do*$n,r:ha*La,k:Dt(rs,Math.min(rs,4*pa),Oe)}:void 0,bevel:(tn===null?is:Math.min(is,Bo/ls*1.2))*Math.max(.05,Ue?.bevel??1),band:tn===null||Ye?void 0:is*.35*Math.max(.05,Ue?.bendDepth??1),face:qt,frame:es,shadow:.12*Dt(.55,1,qi)*Math.max(0,Ue?.shadow??1)/os,shadowSoftness:34*Dt(.6,1,qi)*Math.max(.05,Ue?.shadowSoftness??1),shadowOffset:22*Dt(.5,1,qi)*Math.max(0,Ue?.shadowOffset??1),shadowFlush:Ue?.shadowFlush,strength:os,tune:Ue&&{rim:Ue.rim,rimWidth:Ue.rimWidth,fresnel:Ue.fresnel,inner:Ue.inner,reflection:Ue.reflection,caustic:Ue.caustic,mirror:Ue.mirror,bendCurve:Ue.bendCurve,bendDepth:Ue.bendDepth,saturation:Ue.saturation,frostEdge:Ue.frostEdge},color:xo(At[0],At[1],st),border:Ie?xo(Ie[0],Ie[1],st):void 0,borderAlpha:I?za:void 0,borderWidth:I?Ue?.borderWidth:void 0,outline:I&&an?{...an,width:Math.max(0,Ue?.outlineWidth??1)}:void 0,surface:Ft,edgeClear:.2,cursorLight:Ue?.cursorLight??!0,pointerLight:Ue?.pointerLight??!0,reflection:I?{height:Da,live:i,paint:(et,ba)=>{let Vt=P.getBoundingClientRect(),Na={left:Vt.left+(Vt.width-X)/2-Yt,top:Vt.top+(Vt.height-te)/2-xn,width:X+2*Yt+ns,height:te+xn+yn};O2(et,(l?P.closest(l):null)??document.body,Na,ba,{skip:Ba=>Ba===P||Ba.hasAttribute("data-glass-skip")||!!s&&Ba.matches(s),onStale:In,seen:Nu})}}:void 0,refraction:I?{front:!1,paint:(et,ba,Vt)=>{et.translate(Yt,xn);let Na=U2(Ft),Ba=Na!==U.fill;U.fill=Na;let Ua=(l?P.closest(l):null)??document.body,bl=P.getBoundingClientRect(),va=bl.left+(bl.width-X)/2,Wt=bl.top+(bl.height-te)/2,ze=et.canvas,vl=`${ze.width}:${ze.height}:${Math.round(va*2)}:${Math.round(Wt*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,wn=performance.now();U.ctx||(U.ctx=U.canvas.getContext("2d"));let je={left:va-Yt,top:Wt-xn,right:va+X+Yt,bottom:Wt+te+yn},_n=va-U.lx+scrollX-U.sx,ea=Wt-U.ly+scrollY-U.sy,ci=U.pinned.filter(nt=>{let na=nt.getBoundingClientRect();return na.width>0&&na.height>0&&na.right>je.left&&na.left<je.right&&na.bottom>je.top&&na.top<je.bottom}),tl=scrollX===U.sx&&scrollY===U.sy?ci.every(nt=>U.painted.includes(nt)):U.rigid&&!ci.length&&!U.pins.some(nt=>nt.right>_n-Yt&&nt.left<_n+X+Yt&&nt.bottom>ea-xn&&nt.top<ea+te+yn),jn=!i&&tl&&U.size===`${ze.width}:${ze.height}`&&Math.abs(_n)<.05&&Math.abs(ea)<.05,Ke=et.getTransform(),nl=vl!==U.key,sn=!i&&U.ex+U.ey>0&&tl&&Ke.a===U.a&&Ke.d===U.d&&_n-Yt>U.box.left-.05&&ea-xn>U.box.top-.05&&_n+X+Yt<U.box.right+.05&&ea+te+yn<U.box.bottom+.05,Dn=U.scrolled;U.scrolled=!1,U.near!==Le.near&&(U.near=Le.near,U.stale=!0);let ta=wn-U.at>(i?12:120),Bu=jn&&Dn,Yi=!1,Uu=!!U.ctx&&(U.stale||(sn?Ba:nl&&!jn||ta&&!Bu));if(clearTimeout(U.timer),U.timer=0,U.ctx&&Uu){U.stale=!1,U.key=vl,U.at=wn,U.size=`${ze.width}:${ze.height}`,U.lx=va,U.ly=Wt,U.sx=scrollX,U.sy=scrollY;let nt=i?0:oe,na=i?0:Te,Vi=Math.round(nt*Ke.a),ji=Math.round(na*Ke.d);U.ex=Vi,U.ey=ji,U.a=Ke.a,U.d=Ke.d,U.e=Ke.e,U.f=Ke.f,U.box={left:-Yt-nt,top:-xn-na,right:X+Yt+nt,bottom:te+yn+na};let Lc={left:je.left-nt,top:je.top-na,right:je.right+nt,bottom:je.bottom+na};(U.canvas.width!==ze.width+2*Vi||U.canvas.height!==ze.height+2*ji)&&(U.canvas.width=ze.width+2*Vi,U.canvas.height=ze.height+2*ji);let Fu=U.others<4||U.taken%24<2;U.taken++,Fu||(U.notes.length=0);let ku=Fu?C2(U.ctx,U.notes):U.ctx;ku.setTransform(1,0,0,1,0,0),ku.clearRect(0,0,U.canvas.width,U.canvas.height),ku.setTransform(Ke.a,Ke.b,Ke.c,Ke.d,Ke.e+Vi,Ke.f+ji);let fi={pinned:[],touched:!1,loose:!1,text:!1,within:{left:va,top:Wt,right:va+X,bottom:Wt+te}};yo(ku,Ua,{origin:{left:va,top:Wt},region:Lc,pinnedIn:je,skip:Ul=>Ul===P||Ul.hasAttribute("data-glass-skip")||!!Le.near?.includes(Ul)||!!s&&Ul.matches(s),onStale:()=>{U.stale=!0,Le.dirty=!0,W.wake()},found:fi,seen:Nu}),Yi=Fu&&z2(),Fu&&(U.others=Yi?0:U.others+1),Yi||U.changes++,(Z.current.covers||Z.current.surfaced==="hybrid")&&Co(fi.text),Ia&&Mc({x:Ke.e+Vi,y:Ke.f+ji,a:Ke.a,d:Ke.d}),U.pinned=fi.pinned,U.rigid=!fi.loose,U.painted=[],U.pins=[];for(let Ul of fi.touched?fi.pinned:[]){let o=Ul.getBoundingClientRect();o.width>0&&o.height>0&&o.right>je.left&&o.left<je.right&&o.bottom>je.top&&o.top<je.bottom&&(U.painted.push(Ul),U.pins.push({left:o.left-va,top:o.top-Wt,right:o.right-va,bottom:o.bottom-Wt}))}}let Ga=sn&&!Uu,Gu=Ga?-Math.round(U.ex+U.a*_n+U.e-Ke.e):-U.ex,Dc=Ga?-Math.round(U.ey+U.d*ea+U.f-Ke.f):-U.ey,tt=`${ze.width}:${ze.height}:${Gu}:${Dc}`,Hu=tt!==U.read;U.read=tt;let cs=Ba||Hu||Uu&&!Yi;return(cs||!Vt)&&(et.fillStyle=Na,et.fillRect(-Yt,-xn,X+2*Yt+ns,te+xn+yn),et.save(),et.setTransform(1,0,0,1,0,0),et.drawImage(U.canvas,Gu,Dc),et.restore()),(Ga?!jn||!Dn&&wn-U.at>z0.after:Bu&&ta&&!Uu)&&IT(nt=>U.timer=nt,()=>{U.stale=!0,Le.repaint=!0,W.wake()}),Ga&&Hu&&(tx=wn),cs||Yi&&"same"},refract:Dt(44,37,qi)*Math.max(0,Ue?.refraction??1),magnify:Math.max(0,Ue?.magnify??0),dispersion:Math.max(0,Ue?.dispersion??.12),blurCenter:Math.max(0,Ue?.clearBlur??.35),blurEdge:Math.max(0,Ue?.clearBlurEdge??2.2),frost:qt?0:_c,blur:qt?qt.frost??Ui.frost:us,blurMix:Ue?.frostMix,radial:Ue?.bendMode==="radial"?.065*Math.max(0,Ue?.refraction??1):void 0,bezel:Ve}:void 0,screenX:Xi.left+Xi.width/2,screenY:Xi.top+Xi.height/2,scale:Xi.width/Math.max(X*$n,.001)}},drawn:()=>{gn||(gn=!0,P.dataset.glassReady="")},lost:()=>{delete P.dataset.glassReady,gn||delete P.dataset.glassTone,Le.grow=1}},Oo=()=>P.matches(":disabled, [aria-disabled='true']"),In=()=>{Le.dirty=!0,W.wake()};Y.current=In,Ae.current=()=>{!d||P.matches(":disabled")||(Ye&&de.current==="merged"&&Ct.x>=$2?qe=!0:Yn(),In())},Me.current=()=>{!d||P.matches(":disabled")||(Lt&&(Nt.v+=C0.x,An.v+=C0.y),ue=Math.max(0,Re.current??I2),W.light(Le),In())},W2.set(P,()=>{W.light(Le),In()}),J2.set(P,(j,Ze,Xe)=>{Ja!==Xe&&(Le.dirty=!0),Ja=Xe,Le.pulled={x:0,y:0,sx:j,sy:Ze},Le.repaint=!0,W.wake()});let Y0=()=>{W2.delete(P),J2.delete(P)},Rc=()=>{!d||Oo()||(kt=!0,W.wake())},_o=()=>{kt=!1,W.wake()},zn=j=>{!d||j.pointerType!=="mouse"||Oo()||(Lt=!0,In())},$a=()=>{kt=!1,Lt=!1,In()},bn=(r?P.closest(r):null)??P;bn!==P&&(Le.pressArea=bn),bn.addEventListener("pointerdown",Rc),bn.addEventListener("pointerup",_o),bn.addEventListener("pointercancel",_o),bn.addEventListener("pointerenter",zn),bn.addEventListener("pointerleave",$a);let G=new IntersectionObserver(([j])=>{Le.visible=j.isIntersecting;let{width:Ze,height:Xe}=j.boundingClientRect;I&&Le.parts&&!Le.parts.includes("pass")&&Ze*Xe*Math.min(window.devicePixelRatio||1,2)**2>=12e4&&W.prepare(Le.parts=[...Le.parts,"pass"]),In()});G.observe(P);let Ac=new ResizeObserver(In);Ac.observe(P),P.addEventListener("glass-measure",In);let _u=new MutationObserver(In);_u.observe(P,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});let vn=j=>{let Ze=j.target instanceof Element?j.target:null;if(!Ze)U.scrolled=!0;else if(Ze.contains(P))U.stale=!0;else{let Xe=Ze.getBoundingClientRect(),pt=he.getBoundingClientRect();if(!(Xe.right>pt.left&&Xe.left<pt.right&&Xe.bottom>pt.top&&Xe.top<pt.bottom))return}Le.repaint=!0,W.wake()};I&&addEventListener("scroll",vn,{passive:!0,capture:!0});let Xt=[];if(I){let{surfaced:j,surfacedDark:Ze,optics:Xe,squircle:pt,restHeight:zt}=Z.current,bt=!1;if(j==="hybrid"){let[fa,Bl,da]=W.resolveColor(Ni(P.parentElement));bt=.2126*fa+.7152*Bl+.0722*da<=.5}let rn=bt?Ze:j,On=!!rn&&rn!=="liquid";On?Xt.push("face"):Xe?.frame&&Xt.push("frame"),On&&bt&&Xt.push("lit"),!On&&Xe?.bendMode&&Xe.bendMode!=="edge"&&Xt.push("bend"),(pt||Xe?.frame||Xe?.bendMode||zt!==void 0)&&Xt.push("pass")}let Nl=de.current==="merged"&&!!P.querySelector(':scope > :is([data-glass-drop="beside"], [data-glass-drop="above"])');return Le.parts=de.current==="apart"||Nl?[...Xt,"drops"]:Xt,W.add(Le),de.current==="merged"&&!Nl&&W.prepare([...Xt,"drops"],!0),()=>{W.remove(Le),clearTimeout(U.timer),clearTimeout(ii),clearTimeout(zu),Kt.clearRect(0,0,he.width,he.height),G.disconnect(),Ac.disconnect(),P.removeEventListener("glass-measure",In),_u.disconnect(),removeEventListener("scroll",vn,{capture:!0}),bn.removeEventListener("pointerdown",Rc),bn.removeEventListener("pointerup",_o),bn.removeEventListener("pointercancel",_o),bn.removeEventListener("pointerenter",zn),bn.removeEventListener("pointerleave",$a),delete P.dataset.glassReady,delete P.dataset.glassTone,P.style.removeProperty("--glass-bend");for(let j of Ce)for(let Ze of["--glass-drop-x","--glass-drop-size","--glass-drop-out"])j.el.style.removeProperty(Ze);he.style.scale="",Y.current=null,Me.current=null,Ae.current=null,Y0()}},[e,l,i,oe,Te,xe,s,r,c,d,h,M]),(0,Ru.jsxs)(Ru.Fragment,{children:[(0,Ru.jsx)(e3,{}),(0,Ru.jsx)("canvas",{ref:ae,"aria-hidden":!0,style:{position:"absolute",zIndex:-1,maxWidth:"none",pointerEvents:"none",width:0,height:0}})]})}var qn={span:420,reach:1.15,in:360,release:220,run:1100,ramp:140,ringIn:120,peek:.08,tight:28,pull:.16,falloff:.45,haze:16,crest:22,trough:8,wake:14,split:2},t3=120,n3=`#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,a3=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2  uRes;     // the field, CSS px
uniform float uDpr;
uniform vec2  uO;       // the point, CSS px from the field's top left
uniform float uSpan;    // the length the lean is measured by, CSS px
uniform float uReach;   // where the field ends, CSS px from the point
uniform float uScale;   // 0..1, how hard the page moves, by the span
uniform float uGather;  // 0..1, pull towards the point (a lean its caller drives: up to 2)
uniform float uHaze;    // 0..1, how much the gather softens
uniform float uFront;   // the crest, CSS px from the point
uniform float uWidth;   // crest half-width, CSS px
uniform float uRing;    // 0..1, ripple strength (fades as it travels)
uniform vec2  uLean;    // the pull at the point, and the share of the span it fades over
uniform vec4  uWave;    // the haze, the crest, the trough and the wake, CSS px
uniform float uSplit;   // how far apart the colours are read at the crest, CSS px
uniform vec4  uKeep;    // what is left as it is: its centre and its half size, CSS px (no size: nothing is)
uniform float uKeepR;   // its corner radius, CSS px
uniform float uKeepSoft; // how far in from its edge the picture fades out, CSS px (0: at the edge)

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uRes, vec2(0.0), vec2(1.0)), lod);
}

vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 5.0));
  vec4 acc = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    acc += page(p + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r, lod);
  }
  return acc / 16.0;
}

void main() {
  vec2 px = vUV * uRes;
  vec2 d = px - uO;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  // The field ends where nothing is moved any more: past it the page itself shows.
  float within = 1.0 - smoothstep(0.6 * uReach, uReach, dist);

  // Gather: read further out near the point, so the page there is drawn in towards it. The
  // softening rings it: the point is where something is about to stand, and the blur comes in around it.
  float near = exp(-dist / (uLean.y * uSpan));
  vec2 move = d * uGather * uLean.x * near;
  float blur = uHaze * uWave.x * uScale * near * near * smoothstep(48.0, 48.0 + 0.22 * uSpan, dist);

  // The crest pushes the page on as it passes and a weaker trough behind it pulls back, so the
  // surface ripples and springs flat. It runs out of the point, every way alike.
  float u = (dist - uFront) / uWidth;
  float crest = exp(-u * u);
  float trough = exp(-pow(abs((u + 2.6) / 1.4), 2.0));
  move -= dir * (crest * uWave.y - trough * uWave.z) * uRing * uScale;
  // Heaviest just behind the crest, easing out ahead of it and over a longer run behind.
  blur += uWave.w * uScale * uRing * exp(-pow(abs((u * 0.5 + 0.2) / 0.9), 2.0));

  move *= within;
  blur *= within;

  // The picture shows only where it differs from the page under it.
  float shown = smoothstep(0.2, 1.2, length(move) + blur);
  // What was pressed is left as it is, live: the page leans in around it.
  if (uKeep.z > 0.0) {
    vec2 q = abs(px - uKeep.xy) - uKeep.zw + uKeepR;
    // (A box of room around what was pressed lets the picture go softly, over its room: light
    // that reaches past the glass, a lit thumb's halo, fades there and is not cut off on a line.)
    shown *= smoothstep(-0.5 - uKeepSoft, 0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uKeepR);
  }
  // Where it does not show, the picture is not read at all. (Only this: the lines above stay as
  // they are written. Keeping the ripple's own lines for when a ripple runs would spare three
  // exponentials a pixel, and the compiler then rounds one value in two million another way.)
  if (shown <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 sp = px + move;
  vec4 col = soft(sp, blur);

  // A hairline of colour either side of the crest, as soft as the page around it.
  float split = crest * uRing * uSplit * uScale * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 5.0));
    col.r = page(sp + dir * split, lod).r;
    col.b = page(sp - dir * split, lod).b;
  }

  outColor = vec4(col.rgb * shown, shown);
}`,O0=.19;function l3(e,t,n,a){let l=s=>s*e*Math.exp(-s/n)+t*Math.exp(-2*s/n);if(e*n/Math.E+t*Math.exp(-96/n)<O0)return 0;if(l(a)>=O0)return a;let i=Math.min(n,a);if(l(i)<O0)return i;let u=a;for(let s=0;s<24;s++){let r=(i+u)/2;l(r)>=O0?i=r:u=r}return u}var ml,ix=!1,Qr;function ux(){if(Qr!==void 0)return Qr;Qr=null;let e=document.createElement("canvas");e.width=e.height=1;let t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1}),n=document.createElement("canvas"),a=n.getContext("2d");if(!t||!a)return null;let l=t.getExtension("KHR_parallel_shader_compile"),i=(c,d)=>{let h=t.createShader(c);return h?(t.shaderSource(h,d),t.compileShader(h),h):null},u=i(t.VERTEX_SHADER,n3),s=i(t.FRAGMENT_SHADER,a3),r=t.createProgram();return!u||!s||!r?null:(t.attachShader(r,u),t.attachShader(r,s),t.linkProgram(r),t.flush(),e.addEventListener("webglcontextlost",()=>{So?.end(),ml=Qr=ix?null:void 0}),Qr={canvas:e,gl:t,picture:n,ctx:a,program:r,shaders:[u,s],finished:()=>!l||!!t.getProgramParameter(r,l.COMPLETION_STATUS_KHR)},Qr)}function ox(){if(ml!==void 0)return ml;ml=null;let e=ux();if(!e)return null;let{canvas:t,gl:n,picture:a,ctx:l,program:i}=e;if(!n.getProgramParameter(i,n.LINK_STATUS)){for(let r of e.shaders)n.getShaderParameter(r,n.COMPILE_STATUS)||console.warn("[liquid-glass] gather shader failed to compile",n.getShaderInfoLog(r));return null}n.useProgram(i),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let u=n.getAttribLocation(i,"aPos");n.enableVertexAttribArray(u),n.vertexAttribPointer(u,2,n.FLOAT,!1,0,0),n.uniform1i(n.getUniformLocation(i,"uPage"),0);let s={};for(let r of["uRes","uDpr","uO","uSpan","uReach","uScale","uGather","uHaze","uFront","uWidth","uRing","uLean","uWave","uSplit","uKeep","uKeepR","uKeepSoft"])s[r]=n.getUniformLocation(i,r);return t.setAttribute("aria-hidden","true"),t.setAttribute("data-glass-skip",""),t.setAttribute("data-glass-gather",""),t.style.cssText="position:fixed;z-index:2147482999;pointer-events:none;margin:0",ml={canvas:t,gl:n,at:s,tex:null,tw:0,th:0,picture:a,ctx:l},ml}var bg={wait:2e3,again:100,calm:1e3,most:4e3},i3=["pointermove","pointerdown","touchmove","wheel","scroll","keydown"];function vg(e,t=0){let n=0,a=0,l=0,i=performance.now(),u=new AbortController,s=()=>{window.clearTimeout(n),a&&cancelIdleCallback(a),u.abort()},r=h=>{if(document.hidden)return addEventListener("visibilitychange",d,{once:!0,signal:u.signal});let m=performance.now(),g=!h||h.timeRemaining()>20||m-l>bg.most;e(g&&m-i>bg.calm)?c(bg.again):s()},c=h=>{n=window.setTimeout(()=>{typeof requestIdleCallback=="function"?a=requestIdleCallback(r,{timeout:2e3}):r()},h)},d=()=>{l=performance.now()+t,c(t)};for(let h of i3)addEventListener(h,()=>{i=performance.now()},{capture:!0,passive:!0,signal:u.signal});return d(),s}var Gi=null,u3=["scroll","load","input","change","toggle","pointerover","pointerdown","focusin","focusout","keydown","animationstart","transitionrun","fullscreenchange"];function o3(e,t,n){let a=c=>{let d=c instanceof Element?c:c instanceof Node?c.parentElement:null;for(;d;d=d.parentElement)if(d===t||n(d))return!1;return!0},l=c=>c.some(d=>d.type==="attributes"&&d.attributeName?.startsWith("data-glass")||d.type==="childList"&&[...d.addedNodes,...d.removedNodes].every(h=>h instanceof Element&&h.hasAttribute("data-glass-skip"))?!1:a(d.target)),i=new AbortController,u=()=>{s.disconnect(),i.abort(),Gi===r&&(Gi=null)},s=new MutationObserver(c=>{l(c)&&u()}),r={key:e,keep:t,fresh:()=>!l(s.takeRecords()),drop:u};s.observe(document.documentElement,{subtree:!0,childList:!0,characterData:!0,attributes:!0});for(let c of u3)addEventListener(c,d=>{a(d.target)&&u()},{capture:!0,passive:!0,signal:i.signal});document.fonts?.addEventListener("loadingdone",u,{signal:i.signal}),Gi=r}var So=null,yg=1e4,r3=0,ax=()=>{};function s3(){ax(),ml&&(ax=vg(e=>!ml||So||Gi||r3?!1:e?(ml.gl.deleteTexture(ml.tex),ml.tex=null,ml.canvas.height=1,!1):!0,yg))}function c3(e,t,n,a,l){if(!f3())return null;let i=Bi(),u=ox();if(!i||!u)return null;let{canvas:s,gl:r,at:c,picture:d,ctx:h}=u,m=Math.max(120,t.span??qn.span),g=m*qn.reach,M=Math.max(0,Math.floor(e.x-g)),A=Math.max(0,Math.ceil(t.above??0),Math.floor(e.y-g)),B=Math.min(innerWidth,Math.ceil(e.x+g)),v=Math.min(innerHeight,Math.ceil(e.y+g)),b=B-M,y=v-A;if(b<8||y<8)return null;let w=Math.min(2,devicePixelRatio||1),z=So?.gather??0;So?.end();let R=I=>I.hasAttribute("data-glass-skip")||!!t.skip?.(I),O=!1,C=()=>{O||l?.(),O=!0,Gi?.drop()},F=()=>{O=!1,h.setTransform(w,0,0,w,0,0),h.fillStyle=Ni(document.body),h.fillRect(0,0,b,y),yo(h,document.body,{origin:{left:M,top:A},region:{left:M,top:A,right:B,bottom:v},skip:R,onStale:C}),r.texSubImage2D(r.TEXTURE_2D,0,0,0,r.RGBA,r.UNSIGNED_BYTE,d),r.generateMipmap(r.TEXTURE_2D)},H=()=>document.getAnimations().some(I=>{if(I.playState!=="running")return!1;let X=I.effect?.target;if(!X)return!1;for(let Ye=X;Ye;Ye=Ye.parentElement)if(R(Ye))return!1;let te=X.getBoundingClientRect();return te.width>0&&te.height>0&&te.right>M&&te.left<B&&te.bottom>A&&te.top<v}),ve=Math.round(b*w),pe=Math.round(y*w);for(let I of[d,s])I.width!==ve&&(I.width=ve),I.height!==pe&&(I.height=pe);s.style.left=`${M}px`,s.style.top=`${A}px`,s.style.width=`${b}px`,s.style.height=`${y}px`,r.viewport(0,0,s.width,s.height),r.activeTexture(r.TEXTURE0);let Se=[M,A,b,y,w,scrollX,scrollY,Ni(document.body)].join(),fe=!l&&!!u.tex&&Gi?.key===Se&&Gi.keep===t.keep&&Gi.fresh()&&!H();Gi?.drop(),!u.tex||u.tw!==d.width||u.th!==d.height?(u.tex&&r.deleteTexture(u.tex),u.tex=r.createTexture(),r.bindTexture(r.TEXTURE_2D,u.tex),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR_MIPMAP_LINEAR),r.texStorage2D(r.TEXTURE_2D,Math.floor(Math.log2(Math.max(d.width,d.height)))+1,r.RGBA8,d.width,d.height),u.tw=d.width,u.th=d.height):r.bindTexture(r.TEXTURE_2D,u.tex),fe||F(),l&&!O&&!H()&&![...document.querySelectorAll("video, canvas")].some(I=>I!==s&&!t.keep?.contains(I)&&!I.closest("[data-glass-skip]"))&&o3(Se,t.keep,R);let le=performance.now(),Be=k(m/600,.25,1),ae=.5*g/Math.sqrt(qn.tight);r.uniform2f(c.uRes,b,y),r.uniform1f(c.uDpr,w),r.uniform2f(c.uO,e.x-M,e.y-A),r.uniform1f(c.uSpan,m),r.uniform1f(c.uReach,g),r.uniform1f(c.uScale,Be),r.uniform1f(c.uWidth,ae);let de=qn.pull,oe=qn.falloff*m,Te=(t.haze??qn.haze)*Be;r.uniform2f(c.uLean,de,qn.falloff),r.uniform4f(c.uWave,t.haze??qn.haze,qn.crest,qn.trough,qn.wake),r.uniform1f(c.uSplit,qn.split);let xe=t.keep&&parseFloat(getComputedStyle(t.keep).borderTopLeftRadius)||0,Z=Math.max(0,t.soft??0),Y="",Me=()=>{let I=t.keep?.getBoundingClientRect(),X=I?`${I.left},${I.top},${I.width},${I.height}`:"";if(!I||X===Y)return;Y=X,r.uniform4f(c.uKeep,I.left+I.width/2-M,I.top+I.height/2-A,I.width/2,I.height/2),r.uniform1f(c.uKeepR,Math.min(I.width/2,I.height/2,xe));let te=t.keep instanceof HTMLElement&&t.keep.offsetWidth?I.width/t.keep.offsetWidth:1;r.uniform1f(c.uKeepSoft,Z*te)};r.uniform4f(c.uKeep,0,0,0,0),r.uniform1f(c.uKeepR,0),r.uniform1f(c.uKeepSoft,0),Me();let Re=performance.now(),Ae=!1,se=()=>{},rt=()=>{Ae||(Ae=!0,se(),removeEventListener("scroll",he,{capture:!0}),removeEventListener("resize",rt),s.remove(),So===P&&(So=null),l||s3())},he=()=>{a?.()||rt()},P={end:rt,gather:z};So=P;let Kt=!0,W=()=>{if(Ae)return!1;let I=performance.now();a?.()||(O?F():I-le>=t3&&(le=I,H()&&F())),t.keep?.isConnected&&!a?.()&&Me();let X=n(I-Re,z,g);if(!X)return rt(),!1;P.gather=X.gather;let te=X.ring>0?g:l3(Math.abs(X.gather)*de,Math.abs(X.haze)*Te,oe,g);if(te<=0)return Kt||(Kt=!0,r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT)),!0;Kt=!1,r.uniform1f(c.uGather,X.gather),r.uniform1f(c.uHaze,X.haze),r.uniform1f(c.uFront,X.front),r.uniform1f(c.uRing,X.ring),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT);let Ye=Math.max(0,Math.floor((e.x-M-te-1)*w)),tn=Math.min(s.width,Math.ceil((e.x-M+te+1)*w)),nn=Math.max(0,Math.floor((e.y-A-te-1)*w)),Ft=Math.min(s.height,Math.ceil((e.y-A+te+1)*w)),At=tn-Ye<s.width||Ft-nn<s.height;return At&&(r.enable(r.SCISSOR_TEST),r.scissor(Ye,s.height-Ft,Math.max(0,tn-Ye),Math.max(0,Ft-nn))),r.drawArrays(r.TRIANGLES,0,3),At&&r.disable(r.SCISSOR_TEST),!0};return addEventListener("scroll",he,{capture:!0,passive:!0}),addEventListener("resize",rt),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT),document.body.appendChild(s),se=i.drive(W),{end:rt,canvas:s}}function f3(){return typeof window>"u"||document.hidden||matchMedia("(prefers-reduced-motion: reduce)").matches||!Bi()?!1:(ix=!0,!!ox())}var rx=()=>{let e=ux();return!e||e.finished()};var lx=2;function sx(e,t={}){let n=0,a=0,l=0,i=0,u=!1,s=c3(e,t,(r,c,d)=>({gather:n,haze:a,front:l*d,ring:i}),()=>u);return s&&{lean:(r,c=r)=>{n=k(r,0,lx),a=k(c)},ripple:(r,c)=>{l=k(r),i=k(c,0,lx)},still:()=>{u=!0},end:s.end,canvas:s.canvas}}var Ec={colorful:{colors:[[255,201,21],[126,196,255],[180,40,230],[235,100,160],[255,176,122],[154,160,255],[127,217,238]],ahead:[255,122,182],behind:[90,190,255]},green:{colors:[[53,186,0],[140,235,90],[0,196,110],[190,250,130],[40,160,60],[110,225,160],[90,210,40]],ahead:[196,255,120],behind:[0,150,70]},ocean:{colors:[[40,120,255],[90,200,255],[20,80,200],[120,230,240],[60,150,255],[150,180,255],[0,180,220]],ahead:[150,230,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[255,200,80],[240,70,90],[255,170,120],[220,90,200],[255,120,80]],ahead:[255,220,120],behind:[200,60,160]},mono:{colors:[[240,240,245],[200,205,215],[255,255,255],[170,175,190],[225,228,235],[190,195,205],[245,245,250]],ahead:[255,255,255],behind:[160,165,180]}};var dx={colorful:{colors:[[255,186,0],[70,160,255],[180,40,230],[235,90,150],[255,140,80],[120,110,255],[40,190,220]],ahead:[235,90,150],behind:[70,160,255]},green:{colors:[[53,186,0],[40,160,60],[0,196,110],[90,210,40],[0,150,70],[60,200,120],[70,180,20]],ahead:[53,186,0],behind:[0,150,70]},ocean:{colors:[[40,120,255],[20,80,200],[60,150,255],[0,140,220],[30,70,220],[90,130,255],[0,160,230]],ahead:[60,150,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[240,150,40],[240,70,90],[255,120,80],[220,90,200],[235,100,60]],ahead:[255,140,60],behind:[200,60,160]},mono:{colors:[[150,154,162],[120,124,134],[175,178,186],[105,109,118],[140,144,152],[165,168,176],[128,132,140]],ahead:[175,178,186],behind:[100,104,112]}};function d3(e){for(let t in Ec)if(Ec[t]===e)return dx[t];return e}var Zr={colour:.6,blur:.35,trail:.5};function hx(e){let t={...e};return t.strength*=Zr.colour,t.rimStrength*=Zr.colour,t.hairlineOpacity*=Zr.colour,t.gatherGlow*=Zr.colour,t.blur*=Zr.blur,t.blurBehind*=Zr.trail,(e.palette===Ec.mono||e.palette===dx.mono)&&(t.hairlineOpacity=0),t.palette=d3(e.palette),t}function mx(e){let t={type:e,anticipation:.5,travel:2.28,launchGap:0,linger:-.35,rimFade:3.03,returnSpeed:1.45,pull:24,inhale:56,gatherGlow:.33,gatherDots:1,amplitude:34,lensWidth:150,aberration:.78,swell:22,blur:18,blurAhead:90,blurBehind:240,lead:130,tail:300,strength:.92,rimWidth:14,rimUnevenness:1,rimStrength:.82,rimSoftness:343,cornerRadius:62,rimPulse:.6,hairlineWidth:1.5,hairlineOpacity:.9,hairlineWhite:.95,hairlineLinger:.47,hairlineFade:3,orientation:.5,particleCount:64,particleSize:1.8,particleReach:150,particleFlight:30,particleGap:24,particleLife:2.19,particleSpread:1,palette:Ec.colorful};return e!=="center"?t:{...t,anticipation:.25,travel:3.43,rimFade:2.51,hairlineLinger:.96,strength:.6,rimStrength:.6,aberration:0,gatherGlow:0,gatherDots:0,particleCount:89,particleLife:3.93,particleSpread:.64,palette:Ec.green,cornerRadius:48,pull:14.4,inhale:33.6,amplitude:20.4,lensWidth:90,swell:13.2,blur:10.8,blurAhead:54,blurBehind:144,lead:78,tail:180,rimSoftness:205.8,particleReach:90,particleFlight:18,particleGap:11}}function wg(e){return e.anticipation+Math.max(e.travel*.6,e.linger+e.rimFade,e.linger+e.hairlineLinger+e.hairlineFade,e.particleLife)}function Sg(e,t,n,a){let l=(i,u,s)=>{let r=1-i;return 3*r*r*i*u+3*r*i*i*s+i*i*i};return i=>{if(i<=0)return 0;if(i>=1)return 1;let u=0,s=1;for(let r=0;r<24;r++){let c=(u+s)/2;l(c,e,n)<i?u=c:s=c}return l((u+s)/2,t,a)}}var gx=Sg(.22,1,.36,1),Sc=[.22,1,.36,1],cx=gx;function h3(e){let t=e.easeX1??.22,n=e.easeY1??1,a=e.easeX2??.36,l=e.easeY2??1;return t===.22&&n===1&&a===.36&&l===1?gx:((t!==Sc[0]||n!==Sc[1]||a!==Sc[2]||l!==Sc[3])&&(Sc=[t,n,a,l],cx=Sg(Math.min(Math.max(t,0),1),n,Math.min(Math.max(a,0),1),l)),cx)}var fx=Sg(.42,0,.58,1),Wn=(e,t,n)=>{let a=Math.min(Math.max((n-e)/(t-e),0),1);return a*a*(3-2*a)};function Eg(){return{ox:0,oy:0,tilt:0,spine:0,radius:0,moved:0,squash:1,time:0,energy:0,swell:0,width:0,height:0,gravity:0,glow:0,clearRadius:0,hairClearRadius:0,rim:0,sparkle:0,flying:0,launched:!1,hasCleared:!1,ring:!1,sideways:!1,hold:0}}var Kr=60,m3=1.4,g3=.22,p3=.5,b3=100,v3=.45,y3=.2,x3=.55;function px(e,t,n,a,l,i,u){let s=wg(l),r=Math.min(Math.max(e,0),1)*s,c=r-l.anticipation,d=Wn(0,Math.max(l.anticipation,.001),r),h=Math.min(Math.max(c/l.travel,0),1),m=h3(l)(h),g=l.type==="center",M=l.type==="horizontal",A=g?1:m3,B=t.x+t.w/2,v=t.y+t.h/2,b=Math.min(t.w,t.h)/2,y=M?t.h:t.w,w=g?0:Math.max(0,y/2-b),z=M?Math.PI/2:0,R=Math.cos(z),O=Math.sin(z),C=0;if(!g&&i){let Re=M?i.y-v:i.x-B;C=Math.min(Math.max(Re/Math.max(y/2,1),-1),1)}let F=C*y/2*l.orientation,H=C*l.orientation*v3,ve=z+H,pe=Wn(0,.45,m),Se=Math.cos(ve),fe=Math.sin(ve),le=0;for(let Re=0;Re<4;Re++){let Ae=(Re&1?n:0)-B-F*R,se=(Re&2?a:0)-v-F*O;le=Math.max(le,Math.hypot((Se*Ae+fe*se)*A,-fe*Ae+Se*se))}let Be=le+(l.swell+Kr)*A,ae=1-Wn(y3,x3,h),de=b+Math.max(l.launchGap,0),oe=c<0?de+l.inhale*(1-d):de+(Be+b3-de)*m,Te=Math.min(p3*Math.max(l.gatherGlow,0),1),xe=b-l.rimSoftness,Z=le+(l.rimSoftness+l.swell)*A,Y=u??Eg(),Me=Wn(0,.1,m);return Y.ox=B+F*Me*R,Y.oy=v+F*Me*O,Y.tilt=z+H*Me,Y.spine=w*(1-pe),Y.radius=oe,Y.moved=m,Y.squash=1+(A-1)*Wn(0,.5,m),Y.time=r,Y.energy=Wn(0,.05,h)*ae,Y.swell=l.swell*Wn(0,.3,m),Y.width=n,Y.height=a,Y.gravity=l.pull*d*(1-Wn(0,g3,c)),Y.glow=c<0?Te*d:(Te+(1-Te)*Wn(0,.07,h))*ae,Y.clearRadius=xe+(Z-xe)*fx((c-l.linger)/Math.max(l.rimFade,.01)),Y.hairClearRadius=xe+(Z-xe)*fx((c-l.linger-l.hairlineLinger)/Math.max(l.hairlineFade,.01)),Y.rim=l.rimStrength*Wn(0,.1,h)*(1-Wn(.9,1,r/s)),Y.sparkle=Wn(0,Math.max(l.anticipation,.001)*.35,r),Y.flying=Math.max(c,0),Y.launched=c>0,Y.hasCleared=oe>Be,Y.ring=g,Y.sideways=M,Y.hold=g?b:0,Y}var Eo=7,w3=new Float32Array(Eo*3),xg=(e,t,n)=>{let a=Math.sin(e*t+n)*43758.5453;return a-Math.floor(a)};function Tg(e,t,n,a,l){let i=Math.max(t/2-a,0),u=Math.max(n/2-a,0),s=4*(i+u+.5*Math.PI*a),r=w3;for(let c=0;c<Eo;c++){let d=xg(c,12.9898,1.3),h=xg(c,78.233,4.1),m=xg(c,39.425,2.7),g=s*(c+.35*d)/Eo+e*(-22+44*h)*(1+2*l),M=s/Eo*(.2+.25*m),A=(.25+.3*l)*Math.sin(e*(1.1+1.2*d)*(1+l)+c*2.4);r[c*3]=g,r[c*3+1]=M,r[c*3+2]=(.2+2.6*h)*(1+A)}return r}var S3=.22,E3=.3,_0=(e,t,n)=>{let a=Math.sin(e*12.9898+t*78.233+n*37.719)*43758.5453;return a-Math.floor(a)};function bx(e){let t=[];for(let n=0;n<Math.round(e.particleCount);n++){let a=n+1,l=u=>a*u%1,i=l(.5497004779);t.push({index:a,column:(l(.7548776662)*2-1)*.92,heading:l(.7548776662)*2*Math.PI,pace:.35+.72*Math.sqrt(l(.8191725134)),drift:15+50*l(.6710436067),sway:3+11*l(.4142135624),swayRate:2.5+3.5*l(.7320508076),twinkleRate:8+12*l(.2360679775),phase:l(.6180339887)*2*Math.PI,life:e.particleLife*(.4+.6*l(.6457513111)),size:e.particleSize*(.55+.45*i*i),brightness:.3+.7*l(.6055512755),hop:.16+.14*l(.1231056256),hopOffset:l(.472135955)})}return t}function vx(e,t,n,a,l={x:0,y:0,a:0}){let i=.5+.5*Math.sin(t.time*e.twinkleRate+e.phase),u=e.brightness*(.7+.3*i),s=Math.min(Math.max(a.particleSpread,0),1),r=n.x+n.w/2,c=n.y+n.h/2;if(!t.launched){let y=t.time/e.hop+e.hopOffset,w=Math.floor(y),z=y-w,R=Wn(0,.25,z)*(1-Wn(.55,1,z)),O=1-Wn(a.anticipation*.75,a.anticipation,t.time),C=t.sparkle*R*O*u*a.gatherDots;if(t.ring){let Y=_0(e.index,w,1)*2*Math.PI,Me=Math.min(n.w,n.h)/2+a.particleGap+a.particleFlight,Ae=Me+Math.max(a.particleReach-Me,0)*_0(e.index,w,2)-a.particleFlight*z*z;return l.x=r+Math.cos(Y)*Ae,l.y=c+Math.sin(Y)*Ae,l.a=C,l}let F=(t.sideways?n.h:n.w)/2,H=(t.sideways?n.w:n.h)/2,ve=(_0(e.index,w,1)*2-1)*(F+24),pe=a.particleGap+a.particleFlight,Se=pe+Math.max(a.particleReach-pe,0)*_0(e.index,w,2),fe=Math.min(n.w,n.h)/2,le=H+Se,Be=Math.min(Math.max(ve,-F+fe),F-fe),ae=t.sideways?r+le:r+ve,de=t.sideways?c+ve:c-le,oe=(t.sideways?r+H:r+Be)-ae,Te=(t.sideways?c+Be:c-H)-de,xe=Math.max(Math.hypot(oe,Te),1),Z=a.particleFlight*z*z;return l.x=ae+oe/xe*Z,l.y=de+Te/xe*Z,l.a=C,l}let h=(1-Wn(e.life*.55,e.life,t.flying))*u,m=e.sway*Math.sin(e.swayRate*t.flying+e.phase)*Math.min(t.flying/.25,1);if(t.ring){let y=Math.min(n.w,n.h)/2,w=y+((t.radius-y)*e.pace+e.drift*t.flying)*s,z=Math.cos(e.heading),R=Math.sin(e.heading);return l.x=t.ox+z*w-R*m,l.y=t.oy+R*w+z*m,l.a=h,l}let g=Math.min(n.w,n.h)/2,M=1+S3*t.moved*e.pace*s,A=e.column*(t.sideways?n.h:n.w)/2*M+m,B=(g+(t.radius-g)*e.pace*s)*(1-E3*e.column*e.column)+e.drift*t.flying*s,v=Math.cos(t.tilt),b=Math.sin(t.tilt);return l.x=t.ox+v*A+b*B,l.y=t.oy+b*A-v*B,l.a=h,l}function D0(e){let t=r=>{let c=r/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)},[n,a,l]=[t(e[0]),t(e[1]),t(e[2])],i=Math.cbrt(.4122214708*n+.5363325363*a+.0514459929*l),u=Math.cbrt(.2119034982*n+.6806995451*a+.1073969566*l),s=Math.cbrt(.0883024619*n+.2817188376*a+.6299787005*l);return[.2104542553*i+.793617785*u-.0040720468*s,1.9779984951*i-2.428592205*u+.4505937099*s,.0259040371*i+.7827717662*u-.808675766*s]}var Mg=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,T3=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  float r = ceil(uSigma * 3.0);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (float i = -48.0; i <= 48.0; i += 1.0) {
    if (abs(i) > r) continue;
    float w = exp(-0.5 * i * i / (uSigma * uSigma));
    acc += texture(uTex, vUv + uStep * i) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`,M3=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`,R3=`#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPx;
uniform float uF[19];
uniform sampler2D uC0;
uniform sampler2D uC1;
uniform sampler2D uC2;
uniform sampler2D uR0;
uniform sampler2D uR1;
uniform sampler2D uR2;
uniform int uContent;
uniform int uRevealed;
uniform int uLens;
uniform int uLive;
uniform int uSame;
uniform int uRound;
uniform float uFloor;
uniform float uRelease;
uniform float uAmplitude;
uniform float uLensWidth;
uniform float uAberration;
uniform float uBlur;
uniform float uBlurAhead;
uniform float uBlurBehind;
uniform float uNear;
uniform vec3 uPal[9];
uniform int uPalCount;
uniform vec3 uAhead;
uniform vec3 uBehind;
uniform float uLead;
uniform float uTail;
uniform float uStrength;
uniform float uRimWidth;
uniform float uRimSoftness;
uniform float uCorner;
uniform float uUneven;
uniform float uPulse;
uniform float uHairW;
uniform float uHairO;
uniform float uHairWhite;
uniform float uLight;
uniform vec3 uLumps[${Eo}];
out vec4 outColor;

const float coverZone = ${Kr.toFixed(1)};
const float PI = 3.14159265;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

float heldAt(vec2 p) {
  if (uF[16] <= 0.0) return 1.0;
  return smoothstep(uF[16] * 0.9, uF[16] * 1.8, length(p - vec2(uF[0], uF[1])));
}

Field fieldAt(vec2 p) {
  vec2 raw = p - vec2(uF[0], uF[1]);
  float cs = cos(uF[14]), sn = sin(uF[14]);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7];
  float mx = q.x * squash;
  vec2 v = vec2(max(abs(mx) - spine, 0.0), q.y);
  float l = max(length(v), 1e-3);
  vec2 grad = vec2(v.x * sign(q.x) * squash, v.y) / l;
  float g = max(length(grad), 1e-3);
  float bend;
  if (uF[15] > 0.5) {
    float a = atan(q.y, q.x);
    bend = 0.62 * sin(2.0 * a + time * 1.1) + 0.38 * sin(3.0 * a - time * 1.5 + 1.7);
  } else {
    float s = mx * 0.0058;
    bend = 0.62 * sin(s + time * 1.1) + 0.38 * sin(s * 2.1 - time * 1.5 + 1.7);
  }
  vec2 n = grad / g;
  Field o;
  o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y);
  o.q = q;
  o.raw = raw;
  o.g = g;
  return o;
}

/* The progressive blur, as the stacked blurred copies: near over sharp, far
   over that, each taking over where the last ends.

   Every read names its level. These calls sit inside branches that differ
   from one pixel to the next, where the derivatives a plain texture() picks
   its mip level from are undefined: along each branch's boundary it would
   read a far smaller level, and draw the boundary as a thin dotted line. */
vec3 side(sampler2D a, sampler2D b, sampler2D c, vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(a, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(b, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(c, uv, 0.0).rgb, tf);
  return col;
}

const vec3 spectrum[5] = vec3[5](
  vec3(0.571, 0.0, 0.0), vec3(0.343, 0.206, 0.0), vec3(0.086, 0.588, 0.086), vec3(0.0, 0.206, 0.343), vec3(0.0, 0.0, 0.571)
);

vec3 lensed(int which, vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) {
    return which == 0 ? side(uC0, uC1, uC2, s, tn, tf) : side(uR0, uR1, uR2, s, tn, tf);
  }
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    vec3 c = which == 0 ? side(uC0, uC1, uC2, s + split * along, tn, tf) : side(uR0, uR1, uR2, s + split * along, tn, tf);
    o += c * spectrum[i];
  }
  return o;
}

float continuousRectSDF(vec2 p, vec2 halfSize, float radius) {
  float a = min(radius * 1.528665, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - a);
  if (q.x <= 0.0 || q.y <= 0.0) return max(abs(p.x) - halfSize.x, abs(p.y) - halfSize.y);
  const float n = 3.26;
  vec2 u = q / a;
  float norm = pow(pow(u.x, n) + pow(u.y, n), 1.0 / n);
  vec2 gg = pow(u / max(norm, 1e-4), vec2(n - 1.0));
  return (norm - 1.0) * a / max(length(gg), 1e-3);
}

/* The area's edge: the continuous corners of an iOS screen, or the circular
   ones CSS draws. */
float edgeSDF(vec2 p, vec2 halfSize, float radius) {
  if (uRound == 0) return continuousRectSDF(p, halfSize, radius);
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 perimeterAt(vec2 p, vec2 halfSize, float r) {
  float ex = max(halfSize.x - r, 0.0);
  float ey = max(halfSize.y - r, 0.0);
  float arc = 0.5 * PI * r;
  float P = 4.0 * (ex + ey + arc);
  float ax = abs(p.x), ay = abs(p.y);
  if (ax > ex && ay > ey) {
    vec2 v = p - vec2(sign(p.x) * ex, sign(p.y) * ey);
    float a, base;
    if (p.x >= 0.0 && p.y < 0.0) { a = atan(v.x, -v.y); base = ex; }
    else if (p.x >= 0.0) { a = atan(v.y, v.x); base = ex + arc + 2.0 * ey; }
    else if (p.y >= 0.0) { a = atan(-v.x, v.y); base = 3.0 * ex + 2.0 * arc + 2.0 * ey; }
    else { a = atan(-v.y, -v.x); base = 3.0 * ex + 3.0 * arc + 4.0 * ey; }
    return vec2(base + r * clamp(a, 0.0, 0.5 * PI), P);
  }
  bool sideHit = ax > ex ? true : (ay > ey ? false : (halfSize.x - ax) < (halfSize.y - ay));
  if (sideHit) return vec2(p.x >= 0.0 ? ex + arc + (p.y + ey) : 3.0 * ex + 3.0 * arc + 2.0 * ey + (ey - p.y), P);
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : ex + 2.0 * arc + 2.0 * ey + (ex - p.x), P);
}

float rimThickness(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < ${Eo}; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}

float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

vec3 paletteAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1);
  int j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x);
  m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}

vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 lin = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);

  if (uLive == 0) {
    outColor = vec4(uRevealed == 1 ? textureLod(uR0, p / uSize, 0.0).rgb : textureLod(uC0, p / uSize, 0.0).rgb, 1.0);
    return;
  }

  Field w = fieldAt(p);
  float energy = uF[6], gravity = uF[10];
  float held = heldAt(p);

  // ─── The two screens, through the swell (waveLens) ───
  vec2 s = p;
  vec2 split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    float lift = exp(-u * u);
    float r = max(length(w.raw), 1.0);
    vec2 swollen = w.n * energy * uAmplitude * lift * held;
    vec2 inward = w.raw / r;
    s = p - swollen + inward * gravity * exp(-r / 900.0) * held;
    split = (swollen - inward * gravity * exp(-r / 240.0) * held) * uAberration;
  }
  // The progressive blur, read where the pixel is (waveBlurMask).
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu) * held;
  float tn = clamp(radius / max(uNear, 1e-3), 0.0, 1.0);
  tn = tn * tn * (3.0 - 2.0 * tn);
  float tf = clamp((radius - uNear) / max(uBlur - uNear, 1e-3), 0.0, 1.0);
  tf = tf * tf * (3.0 - 2.0 * tf);

  float cover = 1.0;
  if (uContent == 1 && uF[17] > 0.5) cover = smoothstep(-coverZone, coverZone, w.d);
  if (uContent == 0) cover = 0.0;

  // How much of this pixel the canvas owns. All of it when opaque; over a
  // page, only what the wave changes: where the lens moves, splits or blurs
  // the screen, and where the revealed screen has taken over from the
  // content the page is still showing. Each reaches 1 well before its
  // effect can be seen, so the hand-over to the page has no seam.
  float own = uFloor;
  if (own < 1.0) {
    float moved = max(smoothstep(0.03, 0.4, length(s - p)), smoothstep(0.03, 0.4, length(split)));
    own = max(own, max(moved, smoothstep(0.0, 0.6, radius)));
    // (Ours, for a whole page: behind the front the page itself is the revealed screen already, so
    // the canvas lets go of it uRelease points behind the front. 0: it keeps all of it, as the package does.)
    float kept = uRelease > 0.0 ? smoothstep(-uRelease - 40.0, -uRelease, w.d) : 1.0;
    if (uSame == 0 && uContent == 1) own = max(own, (1.0 - smoothstep(0.9, 1.0, cover)) * kept);
  }

  vec3 col = vec3(0.0);
  if (own > 0.0) {
    if (uSame == 1) {
      col = lensed(0, s, split, tn, tf);
    } else {
      bool showRevealed = uRevealed == 1 && w.d <= coverZone + 6.0 && cover < 1.0;
      if (showRevealed) col = lensed(1, s, split, tn, tf);
      if (cover > 0.0) col = mix(col, lensed(0, s, split, tn, tf), cover);
    }
  }

  // ─── The colour (waveBand) ───
  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = max(-edgeSDF(c, uSize * 0.5, uCorner), 0.0);
  bool nearEdge = rim > 0.0 && inset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
  if (glow <= 0.0 && !nearEdge) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  bool ring = uF[15] > 0.5;
  float turn = atan(w.q.y, w.q.x);
  float along = w.q.x * 0.0068;
  float lobes = ring
    ? 0.5 + 0.5 * sin(2.0 * turn + time * 1.4) * cos(turn - time * 0.7 + 1.2)
    : 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) {
      float k = 1.0 - d / uLead;
      bandA = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    } else {
      bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3);
    }
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0)) * held;
  }
  float aroundA = atan(c.y / uSize.y, c.x / uSize.x);
  float rimA = 0.0;
  float hairA = 0.0;
  float shimmer = 0.5;
  if (nearEdge) {
    vec2 edge = perimeterAt(c, uSize * 0.5, uCorner);
    float thickness = 1.0;
    if (uUneven > 0.0) thickness = max(1.0 + (rimThickness(edge.x, edge.y) - 1.0) * uUneven, 0.04);
    float hk = inset / (uRimWidth * thickness);
    float hug = exp(-hk * hk);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float kept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / edge.y * 4.0 * PI);
    rimA = hug * reached * kept * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
    if (uHairW > 0.0) {
      float line = 1.0 - smoothstep(uHairW * 0.5, uHairW * 0.5 + 0.75, inset);
      float hairKept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[18]) / w.g);
      hairA = line * reached * hairKept * rim * uHairO
        * mix(0.5, 1.0, smoothstep(0.1, 1.5, thickness))
        * mix(1.0, 0.55 + 0.45 * shimmer, uPulse);
    }
  }
  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  float total = 1.0 - (1.0 - a) * (1.0 - hairA);
  if (total <= 0.0005) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  float flow = 0.62 + (ring ? turn / (2.0 * PI) : along * 0.2) + time * 0.13 + d * 0.0015 + (ring ? 0.0 : 0.05 * sin(w.q.y * 0.009 + time));
  vec3 lab = paletteAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow(abs((d - 30.0) / 50.0), 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow(abs((d + 84.0) / 72.0), 2.0)));
  lab.yz *= 1.22;
  // the near-white core just behind the front: a glow on a dark screen, a milky ring on a light one
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * (1.0 - uLight) * exp(-pow(abs((d + 8.0) / 26.0), 2.0)));
  vec3 rimLab = paletteAt(aroundA / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  if (hairA > 0.0) {
    // the edge line leans to white on a dark surface, to near-black on a light one
    vec3 hair = mix(oklabToSRGB(rimLab), mix(vec3(1.0), vec3(0.05), uLight), uHairWhite * (0.5 + 0.5 * shimmer));
    rgb = (rgb * a * (1.0 - hairA) + hair * hairA) / total;
  }
  float noise = dither(gl_FragCoord.xy) * 2.0 / 255.0;
  // The colour over the screens, as the band view over the transition —
  // premultiplied, so it lies as well over the page where the canvas is clear.
  float over = clamp(total + noise, 0.0, 1.0);
  outColor = vec4(col * own * (1.0 - over) + clamp(rgb + noise, 0.0, 1.0) * over, 1.0 - (1.0 - own) * (1.0 - over));
}`,A3=`#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  vec2 clip = vec2(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`,C3=`#version 300 es
precision highp float;
in float vA;
uniform float uScale;
uniform float uPoint;
uniform float uLight;
out vec4 outColor;
void main() {
  float a = fract(vA);
  float size = floor(vA) / 10.0;
  float r = length(gl_PointCoord - 0.5) * uPoint;
  float edge = size * uScale * 0.5;
  float cov = clamp(edge - r + 0.5, 0.0, 1.0);
  // white particles on a dark surface, near-black on a light one
  outColor = vec4(mix(vec3(1.0), vec3(0.05), uLight) * a * cov, a * cov);
}`;function yx(e,t,n){let a=e.createShader(t);return e.shaderSource(a,n),e.compileShader(a),a}function L0(e,t,n){let a=e.createProgram();e.attachShader(a,yx(e,e.VERTEX_SHADER,t)),e.attachShader(a,yx(e,e.FRAGMENT_SHADER,n)),e.bindAttribLocation(a,0,"aPos"),e.bindAttribLocation(a,0,"aDot"),e.linkProgram(a);let l=new Map;return{p:a,loc:u=>(l.has(u)||l.set(u,e.getUniformLocation(a,u)),l.get(u))}}var z3=["uC0","uC1","uC2","uR0","uR1","uR2"],To=7;function xx(e){let t=e;return{w:t.naturalWidth||t.videoWidth||t.displayWidth||t.width||1,h:t.naturalHeight||t.videoHeight||t.displayHeight||t.height||1}}var N0=class{constructor(t,n={}){this.canvas=t;this.alpha=!!n.alpha;let a=t.getContext("webgl2",{antialias:!1,premultipliedAlpha:!0,alpha:this.alpha,depth:!1,stencil:!1,preserveDrawingBuffer:!1});if(this.ok=!!a,this.gl=a,!a){this.quad=this.dots=null,this.main=this.blur=this.copy=this.dot=null,this.beside=null;return}this.beside=a.getExtension("KHR_parallel_shader_compile"),this.main=L0(a,Mg,R3),this.blur=L0(a,Mg,T3),this.copy=L0(a,Mg,M3),this.dot=L0(a,A3,C3),this.quad=a.createBuffer(),a.bindBuffer(a.ARRAY_BUFFER,this.quad),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),a.STATIC_DRAW),this.dots=a.createBuffer(),a.flush()}canvas;gl;quad;dots;main;blur;copy;dot;beside;screens={content:null,revealed:null};blank=null;sizePt={w:1,h:1};farBlur=-1;field=new Float32Array(19);dotsSize=0;pal=new Float32Array(27);palKey=null;ahead=new Float32Array(3);behind=new Float32Array(3);alpha;ok;get compiled(){let t=this.beside;return!t||[this.main,this.blur,this.copy,this.dot].every(n=>this.gl.getProgramParameter(n.p,t.COMPLETION_STATUS_KHR))}check(){let t=this.gl;for(let{p:n}of[this.main,this.blur,this.copy,this.dot]){if(t.getProgramParameter(n,t.LINK_STATUS)){t.getUniformLocation(n,"uTex");continue}for(let a of t.getAttachedShaders(n)??[])if(!t.getShaderParameter(a,t.COMPILE_STATUS))throw new Error(`shader: ${t.getShaderInfoLog(a)}`);throw new Error(t.getProgramInfoLog(n)||(t.isContextLost()?"context lost":"link"))}}get lost(){return!this.ok||this.gl.isContextLost()}get maxTextureSize(){return this.ok?this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE):0}has(t){return!!this.screens[t]}texture(t,n,a,l=!1){let i=this.gl,u=i.createTexture();return i.bindTexture(i.TEXTURE_2D,u),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),a?i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,a):i.texImage2D(i.TEXTURE_2D,0,i.RGBA,t,n,0,i.RGBA,i.UNSIGNED_BYTE,null),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,l?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),l&&i.generateMipmap(i.TEXTURE_2D),u}target(t,n){let a=this.gl,l=this.texture(t,n),i=a.createFramebuffer();return a.bindFramebuffer(a.FRAMEBUFFER,i),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,l,0),{tex:l,fb:i,w:t,h:n}}drop(t){t&&(this.gl.deleteTexture(t.tex),this.gl.deleteFramebuffer(t.fb))}quadDraw(t){let n=this.gl;n.useProgram(t.p),n.bindBuffer(n.ARRAY_BUFFER,this.quad),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.drawArrays(n.TRIANGLE_STRIP,0,4)}blurred(t,n,a,l,i){let u=this.gl,s=n/this.sizePt.w,r=l*s,c=Math.max(1,Math.round(r/5)),d=Math.max(1,Math.round(n/c)),h=Math.max(1,Math.round(a/c)),m=i;(!m||m.w!==d||m.h!==h)&&(this.drop(m),m=this.target(d,h));let g=this.scratch(d,h);u.viewport(0,0,d,h),u.bindFramebuffer(u.FRAMEBUFFER,m.fb),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,t),u.useProgram(this.copy.p),u.uniform1i(this.copy.loc("uTex"),0),u.uniform1f(this.copy.loc("uLod"),Math.log2(c)),this.quadDraw(this.copy);let M=r/c;return u.useProgram(this.blur.p),u.uniform1i(this.blur.loc("uTex"),0),u.uniform1f(this.blur.loc("uSigma"),Math.max(M,.01)),u.bindFramebuffer(u.FRAMEBUFFER,g.fb),u.bindTexture(u.TEXTURE_2D,m.tex),u.uniform2f(this.blur.loc("uStep"),1/d,0),this.quadDraw(this.blur),u.bindFramebuffer(u.FRAMEBUFFER,m.fb),u.bindTexture(u.TEXTURE_2D,g.tex),u.uniform2f(this.blur.loc("uStep"),0,1/h),this.quadDraw(this.blur),u.bindFramebuffer(u.FRAMEBUFFER,null),m}scratches=new Map;scratch(t,n){let a=`${t}x${n}`,l=this.scratches.get(a);if(!l){for(let[i,u]of this.scratches){if(this.scratches.size<2)break;this.drop(u),this.scratches.delete(i)}l=this.target(t,n),this.scratches.set(a,l)}return l}setScreen(t,n,a,l,i="content"){if(!this.ok)return;let u=this.gl,{w:s,h:r}=xx(t);this.sizePt.w=n,this.sizePt.h=a;let c=this.screens[i];c&&(c.w!==s||c.h!==r)&&(this.dropScreen(c),c=null),c?(u.bindTexture(u.TEXTURE_2D,c.sharp),u.pixelStorei(u.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),u.texSubImage2D(u.TEXTURE_2D,0,0,0,u.RGBA,u.UNSIGNED_BYTE,t),u.generateMipmap(u.TEXTURE_2D)):c={sharp:this.texture(s,r,t,!0),near:null,far:null,w:s,h:r},c.near=this.blurred(c.sharp,c.w,c.h,To,c.near),c.far=this.blurred(c.sharp,c.w,c.h,Math.max(l,To),c.far),this.screens[i]=c,this.farBlur=l}setSize(t,n){this.sizePt.w=Math.max(t,1),this.sizePt.h=Math.max(n,1)}clearScreen(t){this.ok&&(this.dropScreen(this.screens[t]),this.screens[t]=null)}dropScreen(t){t&&(this.gl.deleteTexture(t.sharp),this.drop(t.near),this.drop(t.far))}patchScreen(t,n,a,l){if(!this.ok)return;let i=this.screens[t];if(!i)return;let{w:u,h:s}=xx(n);if(a<0||l<0||a+u>i.w||l+s>i.h)return;let r=this.gl;r.bindTexture(r.TEXTURE_2D,i.sharp),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texSubImage2D(r.TEXTURE_2D,0,a,l,r.RGBA,r.UNSIGNED_BYTE,n),r.generateMipmap(r.TEXTURE_2D)}reblur(t){if(!this.ok)return;let n=this.screens[t];n&&(n.near=this.blurred(n.sharp,n.w,n.h,To,n.near),n.far=this.blurred(n.sharp,n.w,n.h,Math.max(this.farBlur,To),n.far))}setBlur(t){if(!(!this.ok||t===this.farBlur)){this.farBlur=t;for(let n of[this.screens.content,this.screens.revealed])n&&(n.far=this.blurred(n.sharp,n.w,n.h,Math.max(t,To),n.far))}}clear(){if(!this.ok)return;let t=this.gl;t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,this.canvas.width,this.canvas.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT)}blankTexture(){if(!this.blank){let t=this.gl;this.blank=t.createTexture(),t.bindTexture(t.TEXTURE_2D,this.blank),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST)}return this.blank}render(t,n,a,l,i={}){if(!this.ok)return;let u=this.screens.content;if(!u&&!this.alpha)return;if(!t&&this.alpha){this.clear();return}let s=i.same?u:this.screens.revealed??u,r=this.gl,c=this.canvas.width,d=this.canvas.height;r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,c,d),r.disable(r.BLEND);let h=this.main;r.useProgram(h.p);let m=u?null:this.blankTexture();for(let w=0;w<6;w++){let z=w<3?u:s,R=z?w%3===0?z.sharp:w%3===1?z.near.tex:z.far.tex:m;r.activeTexture(r.TEXTURE0+w),r.bindTexture(r.TEXTURE_2D,R),r.uniform1i(h.loc(z3[w]),w)}r.uniform2f(h.loc("uSize"),this.sizePt.w,this.sizePt.h),r.uniform2f(h.loc("uPx"),c,d);let g=!!t;if(r.uniform1i(h.loc("uLive"),g?1:0),!t){r.uniform1i(h.loc("uRevealed"),0),this.quadDraw(h);return}let M=u?Math.min(Math.max(i.gain??1,0),1):0,A=t.energy*M,B=t.gravity*M,v=this.field;v[0]=t.ox,v[1]=t.oy,v[2]=t.spine,v[3]=t.radius,v[4]=t.squash,v[5]=t.time,v[6]=A,v[7]=t.swell,v[8]=t.width,v[9]=t.height,v[10]=B,v[11]=t.glow,v[12]=t.clearRadius,v[13]=t.rim,v[14]=t.tilt,v[15]=t.ring?1:0,v[16]=t.hold,v[17]=t.launched?1:0,v[18]=t.hairClearRadius,r.uniform1fv(h.loc("uF"),v);let b=A>0;r.uniform1i(h.loc("uContent"),t.hasCleared?0:1),r.uniform1i(h.loc("uRevealed"),t.launched?1:0),r.uniform1i(h.loc("uLens"),b||B>0?1:0),r.uniform1i(h.loc("uSame"),i.same||s===u?1:0),r.uniform1i(h.loc("uRound"),i.round?1:0),r.uniform1f(h.loc("uFloor"),Math.min(Math.max(i.floor??(this.alpha?0:1),0),1)),r.uniform1f(h.loc("uRelease"),Math.max(i.release??0,0)),r.uniform1f(h.loc("uAmplitude"),n.amplitude),r.uniform1f(h.loc("uLensWidth"),n.lensWidth),r.uniform1f(h.loc("uAberration"),n.aberration),r.uniform1f(h.loc("uBlur"),b?Math.max(n.blur,To):0),r.uniform1f(h.loc("uBlurAhead"),n.blurAhead),r.uniform1f(h.loc("uBlurBehind"),n.blurBehind),r.uniform1f(h.loc("uNear"),To);let y=Math.min(n.palette.colors.length,9);if(this.palKey!==n.palette){this.palKey=n.palette;for(let w=0;w<y;w++)this.pal.set(D0(n.palette.colors[w]),w*3);this.ahead.set(D0(n.palette.ahead)),this.behind.set(D0(n.palette.behind))}if(r.uniform3fv(h.loc("uPal"),this.pal),r.uniform1i(h.loc("uPalCount"),Math.max(y,1)),r.uniform3fv(h.loc("uAhead"),this.ahead),r.uniform3fv(h.loc("uBehind"),this.behind),r.uniform1f(h.loc("uLead"),n.lead),r.uniform1f(h.loc("uTail"),n.tail),r.uniform1f(h.loc("uStrength"),n.strength),r.uniform1f(h.loc("uRimWidth"),n.rimWidth),r.uniform1f(h.loc("uRimSoftness"),n.rimSoftness),r.uniform1f(h.loc("uCorner"),n.cornerRadius),r.uniform1f(h.loc("uUneven"),n.rimUnevenness),r.uniform1f(h.loc("uPulse"),n.rimPulse),r.uniform1f(h.loc("uHairW"),n.hairlineWidth),r.uniform1f(h.loc("uHairO"),n.hairlineOpacity),r.uniform1f(h.loc("uHairWhite"),n.hairlineWhite),r.uniform1f(h.loc("uLight"),i.light?1:0),r.uniform3fv(h.loc("uLumps"),a),this.quadDraw(h),l&&l.count>0){let w=this.dot;r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE_MINUS_SRC_ALPHA),r.useProgram(w.p),r.uniform2f(w.loc("uSize"),this.sizePt.w,this.sizePt.h);let z=c/this.sizePt.w;r.uniform1f(w.loc("uScale"),z),r.uniform1f(w.loc("uLight"),i.light?1:0),r.uniform1f(w.loc("uPoint"),Math.ceil((n.particleSize+1)*z)+2),r.bindBuffer(r.ARRAY_BUFFER,this.dots),this.dotsSize<l.data.length&&(r.bufferData(r.ARRAY_BUFFER,l.data.byteLength,r.DYNAMIC_DRAW),this.dotsSize=l.data.length),r.bufferSubData(r.ARRAY_BUFFER,0,l.data,0,l.count*3),r.enableVertexAttribArray(0),r.vertexAttribPointer(0,3,r.FLOAT,!1,0,0),r.drawArrays(r.POINTS,0,l.count),r.disable(r.BLEND)}}prime(t,n,a,l,i={}){if(!this.ok)return;let u=this.gl;u.enable(u.SCISSOR_TEST),u.scissor(0,0,1,1),this.render(t,n,a,l,i),u.disable(u.SCISSOR_TEST),this.clear(),u.flush()}dispose(){if(!this.ok)return;let t=this.gl;this.dropScreen(this.screens.content),this.dropScreen(this.screens.revealed),this.screens={content:null,revealed:null},this.blank&&t.deleteTexture(this.blank),this.blank=null;for(let n of this.scratches.values())this.drop(n);this.scratches.clear();for(let n of[this.main,this.blur,this.copy,this.dot])t.deleteProgram(n.p);t.deleteBuffer(this.quad),t.deleteBuffer(this.dots)}};var O3=["top","bottom","left","right","center"],Sx={look:"wave",wave:{},letGo:240,from:"top",colors:null,edge:0,tones:1,soft:0,dusk:0,wake:600,line:30,dots:.5,linger:.5,drag:.2,dragCurve:3,dragHaze:1,warm:3e3,gather:1500,hold:1.35,strike:1.8,sink:0,beat:0,snap:700,ripple:1,rippleRun:900,release:1200,run:1700,ramp:140,peek:.08,tight:15,curve:.4,alpha:1.1,brightness:1.8,dim:1.8,swell:.3,palette:{a:[.3868,.4775,.9051],b:[.3987,.2431,.0931],c:[.5,.5,.5],d:[.4333,.0268,.7671]}},_3=`
html[data-sweep] { view-transition-name: root !important; }
html[data-sweep] [data-sweep-unnamed] { view-transition-name: none !important; }
html[data-sweep] [data-glass-gather] { view-transition-name: sweep-lean !important; }
html[data-sweep] [data-sweep-band] { view-transition-name: sweep-band !important; }
html[data-sweep] [data-sweep-kept] { view-transition-name: sweep-keep !important; }
@keyframes sweep-hold { from { opacity: 1; } to { opacity: 1; } }
html[data-sweep]::view-transition { pointer-events: none; }
html[data-sweep]::view-transition-group(*) { animation: sweep-hold 86400s linear both; }
html[data-sweep]::view-transition-image-pair(*) { isolation: auto; }
html[data-sweep]::view-transition-old(*),
html[data-sweep]::view-transition-new(*) { animation: none; mix-blend-mode: normal; opacity: 1; }
html[data-sweep]::view-transition-old(root) { z-index: 2; }
html[data-sweep]::view-transition-new(root) { z-index: 1; }
html[data-sweep]::view-transition-group(sweep-lean) { z-index: 2147483645; }
html[data-sweep]::view-transition-group(sweep-band) { z-index: 2147483646; }
html[data-sweep]::view-transition-group(sweep-keep) { z-index: 2147483647; }
html[data-sweep]::view-transition-old(sweep-lean),
html[data-sweep]::view-transition-old(sweep-band),
html[data-sweep]::view-transition-old(sweep-keep) { display: none; }
html[data-sweep]::view-transition-old(sweep-keep):only-child { display: block; }
`,Ex=200,U0=["pointerdown","wheel","keydown"],D3=`
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`,L3=`
precision mediump float;
uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;    // 0..1 along the travel
uniform float uAlpha;
uniform float uTight;
uniform vec2  uTravel;      // where the crest starts and ends, in screens from the side it leaves
uniform float uFrom;        // 0 top, 1 bottom, 2 left, 3 right, 4 a ring from uOrigin
uniform vec2  uOrigin;      // where the ring opens, in pixels from the top left corner
uniform float uEdge;        // how far in from the edges its colour is left, in pixels (0: none)
uniform float uWake;        // how long the wake behind the front is, in pixels (0: a crest)
uniform float uLine;        // how thick the pale line at the front is, in pixels
uniform float uDots;        // how many specks of light the wake carries, 0..1
uniform float uDpr;
uniform float uLinger;      // how far past an edge the front is when its colour has gone, in screens
uniform vec4  uUnder;       // what a ring comes out from under: its centre and half size, in pixels (no size: nothing)
uniform float uUnderR;      // its corner radius, in pixels
uniform float uUnderA;      // 0..1, how much of it is still kept clear of the band
uniform float uDusk;        // 0..1, how much the page away from uOrigin darkens (while it leans in)
uniform float uTones;       // how far the colours run across the band and along it
uniform float uStops;       // 1: four colours of its own, 0: the palette
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uC3;
uniform float uHue;
uniform float uBrightness;
uniform float uSwell;
uniform float uCurve;       // how far the ends trail the middle, in screen heights
uniform float uCenter;      // where the curve centres, 0..1 across
uniform vec3  uPalA;
uniform vec3  uPalB;
uniform vec3  uPalC;
uniform vec3  uPalD;

#define PI 3.14159265359

vec3 pal(float t) {
  if (uStops < 0.5) return uPalA + uPalB * cos(2.0 * PI * (uPalC * t + uPalD));
  // Four colours in a ring, each run into the next.
  float f = fract(t) * 4.0;
  float k = smoothstep(0.0, 1.0, fract(f));
  if (f < 1.0) return mix(uC0, uC1, k);
  if (f < 2.0) return mix(uC1, uC2, k);
  if (f < 3.0) return mix(uC2, uC3, k);
  return mix(uC3, uC0, k);
}

// The page under the band darkens a little while it leans in, least at the point it leans towards.
vec4 dusked(vec4 c) {
  if (uDusk <= 0.0) return c;
  vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float near = exp(-distance(at, uOrigin) / (0.45 * min(uRes.x, uRes.y)));
  return vec4(c.rgb, c.a + (1.0 - c.a) * uDusk * (1.0 - near));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 s = vec2(uv.x, 1.0 - uv.y);   // from the top left corner
  // What a ring comes out from under is left clear: the band is drawn around it, not over it.
  float clear = 1.0;
  if (uUnder.z > 0.0) {
    vec2 q = abs(s * uRes - uUnder.xy) - uUnder.zw + uUnderR;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uUnderR;
    clear = mix(1.0, smoothstep(-0.5 * uDpr, 0.5 * uDpr, edge), uUnderA);
  }
  float pos = uTravel.x + uProgress * (uTravel.y - uTravel.x);
  float cross = s.x;
  float unit = uRes.y;   // what d is measured in, in pixels
  float d;
  if (uFrom > 3.5) {
    // A ring: how far out from where it opened, in screen heights.
    d = distance(s * uRes, uOrigin) / uRes.y - pos;
  } else {
    // A band: away from the side it leaves, down the screen from the top.
    bool sideways = uFrom > 1.5;
    float axis = sideways ? s.x : s.y;
    if (sideways) cross = s.y;
    if (mod(uFrom, 2.0) > 0.5) axis = 1.0 - axis;
    float shape = sideways ? uRes.x / uRes.y : uRes.y / uRes.x;
    if (sideways) unit = uRes.x;

    // The ends trail the middle on a parabola.
    float c = (cross - uCenter) / 0.5;
    float cc = clamp(c, -1.0, 1.0);
    d = axis - pos + uCurve * cc * cc;
    // Measured square to the band, not along its travel: its slanted ends would come out thinner.
    // Past the end of the curve (a band centred on something near a side of the screen runs
    // straight from there on) the measure is let go over a quarter of the screen, not at once:
    // the band would change its width along a line.
    float bend = 2.0 * uCurve * cc / 0.5 * (1.0 - smoothstep(1.0, 1.5, abs(c))) * shape;
    d /= sqrt(1.0 + bend * bend);
  }
  if (uWake > 0.5 && uStops > 0.5) {
    // A front with a wake. From the front back: a pale line, the light colour, the vivid one,
    // then the deep one thinning out; ahead of it, a faint dark haze.
    float far = d * unit;
    vec2 at = s * uRes;
    float turn = uFrom > 3.5 ? atan(at.y - uOrigin.y, at.x - uOrigin.x) / (2.0 * PI) : cross;
    float uneven = 1.0 + uTones * (sin(turn * 2.0 * PI * 3.0 + uTime * 0.6) * 0.18 + sin(turn * 2.0 * PI * 7.0 - uTime * 0.4) * 0.08);
    float b = max(-far, 0.0) / (uWake * uneven);
    float a = max(far, 0.0) / (uWake * 0.3);
    vec3 wakeCol = b < 0.07 ? mix(uC3, uC2, b / 0.07) : b < 0.22 ? mix(uC2, uC1, (b - 0.07) / 0.15) : mix(uC1, uC0, clamp((b - 0.22) / 0.4, 0.0, 1.0));
    float wakeA = step(far, 0.0) * min(0.9 * exp(-b * 4.5) + 0.35 * (1.0 - smoothstep(0.35, 1.0, b)), 1.0);
    float hazeA = step(0.0, far) * 0.45 * exp(-a * a * 1.6);
    vec3 rgb = uC0 * 0.45 * hazeA + wakeCol * wakeA;
    float alpha = hazeA + wakeA;

    // Specks of light in the wake, each in a cell of its own, coming and going.
    vec2 cell = floor(at / (16.0 * uDpr));
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 spot = (cell + 0.2 + 0.6 * vec2(fract(h * 17.0), fract(h * 71.0))) * 16.0 * uDpr;
    float speck = step(1.0 - uDots * 0.35, h) * (1.0 - smoothstep(0.5 * uDpr, 1.5 * uDpr, distance(at, spot)));
    speck *= (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * step(far, 0.0) * (1.0 - smoothstep(0.1, 1.0, b));
    rgb = rgb * (1.0 - speck) + vec3(speck);
    alpha = alpha * (1.0 - speck) + speck;

    // The colour it leaves on the edges of the screen: pale as it arrives, then vivid, then deep, then gone.
    float behindIt = max(-d, 0.0);
    float inset = min(min(at.x, uRes.x - at.x), min(at.y, uRes.y - at.y)) / max(uEdge, 1.0);
    float age = clamp(behindIt / uLinger, 0.0, 1.0);
    vec3 rimCol = age < 0.12 ? mix(uC3, uC2, age / 0.12) : age < 0.4 ? mix(uC2, uC1, (age - 0.12) / 0.28) : mix(uC1, uC0, (age - 0.4) / 0.6);
    rimCol = mix(rimCol, uC0, clamp(inset * 0.6, 0.0, 1.0));
    float rimA = exp(-inset * inset) * smoothstep(0.0, 0.04, behindIt) * (1.0 - smoothstep(0.55, 1.0, age)) * step(0.5, uEdge);
    rgb = rgb * (1.0 - rimA) + rimCol * rimA;
    alpha = alpha * (1.0 - rimA) + rimA;

    // The line at the front, over all of it.
    float line = 0.85 * exp(-far * far / (uLine * uLine));
    rgb = rgb * (1.0 - line) + mix(uC3, vec3(1.0), 0.6) * line;
    alpha = alpha * (1.0 - line) + line;

    float k = min(uAlpha, 1.0);
    gl_FragColor = dusked(vec4(rgb * uBrightness * k, alpha * k) * clear);
    return;
  }

  float band = exp(-d * d * uTight);

  // The slope of the crest, as if it stood up from the page: the colours turn with it.
  float slope = -2.0 * d * uTight * band;
  vec3 N = normalize(vec3(0.0, -slope * 0.18, 1.0));

  // A short, faint wake behind the crest, and a halo while it is mid-screen.
  float behind = max(-d, 0.0);
  float trail = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.12, 0.65, behind)) * 0.10;
  float halo = exp(-d * d * 2.5) * 0.05 * 4.0 * uProgress * (1.0 - uProgress);
  // The colour it leaves on the edges of the screen, where it has passed.
  vec2 px = s * uRes;
  float inset = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / max(uEdge, 1.0);
  float rim = exp(-inset * inset) * smoothstep(0.0, 0.12, behind) * step(0.5, uEdge);
  float intensity = clamp(max(band, trail) + halo * (1.0 - band) + rim, 0.0, 1.0);

  float ripple = sin(cross * 12.0 + uv.y * 3.0 + uTime * 0.40) * 0.015;
  float t = N.y * 0.08 + uv.y * 0.90 + cross * 0.16 + ripple + uHue + uTime * 0.04;
  // Several tones at once: the colours run across the band, front to back, and drift along it.
  float along = uFrom > 3.5 ? atan(s.y * uRes.y - uOrigin.y, s.x * uRes.x - uOrigin.x) / (2.0 * PI) : cross;
  t += uTones * (d * 2.4 + sin(along * 2.0 * PI * 2.0 + uTime * 0.30) * 0.14 + sin(along * 2.0 * PI * 5.0 - uTime * 0.22) * 0.06);
  // Neighbouring hues run into one another instead of standing in lanes (less so with tones on: they would run into one).
  float near = mix(0.18, 0.05, clamp(uTones, 0.0, 1.0));
  vec3 col = (pal(t) * 0.50 + pal(t - near) * 0.25 + pal(t + near) * 0.25) * uBrightness;

  vec3 H = normalize(normalize(vec3(0.35, 0.55, 0.9)) + vec3(0.0, 0.0, 1.0));
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 80.0);

  // Weaker as it comes on and as it leaves the screen.
  float entry = mix(0.2, 1.0, 4.0 * uProgress * (1.0 - uProgress));
  float bodyA = intensity * uAlpha * entry;
  float high = band * uAlpha * entry * uSwell;
  vec3 emit = (col * fresnel * 0.55 + vec3(spec) * 1.1) * high;
  gl_FragColor = dusked(vec4(col * bodyA + emit, min(bodyA + (fresnel * 0.4 + spec * 0.9) * high, 1.0)) * clear);
}`,Au;function N3(){if(Au!==void 0)return Au;Au=null;let e=document.createElement("canvas"),t=e.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,depth:!1,stencil:!1});if(!t)return null;let n=(r,c)=>{let d=t.createShader(r);return d?(t.shaderSource(d,c),t.compileShader(d),d):null},a=n(t.VERTEX_SHADER,D3),l=n(t.FRAGMENT_SHADER,L3),i=t.createProgram();if(!a||!l||!i)return null;if(t.attachShader(i,a),t.attachShader(i,l),t.linkProgram(i),!t.getProgramParameter(i,t.LINK_STATUS))return console.warn("[sweep] the band shader failed to compile",t.getShaderInfoLog(l)),null;t.useProgram(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);let u=t.getAttribLocation(i,"a");t.enableVertexAttribArray(u),t.vertexAttribPointer(u,2,t.FLOAT,!1,0,0);let s={};for(let r of["uRes","uTime","uProgress","uAlpha","uTight","uTravel","uHue","uBrightness","uSwell","uCurve","uCenter","uFrom","uOrigin","uEdge","uWake","uLine","uDots","uDpr","uLinger","uUnder","uUnderR","uUnderA","uDusk","uTones","uStops","uC0","uC1","uC2","uC3","uPalA","uPalB","uPalC","uPalD"])s[r]=t.getUniformLocation(i,r);return e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.setAttribute("data-sweep-band",""),e.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0",e.addEventListener("webglcontextlost",()=>{e.remove(),Au=void 0}),Tx(),Au={canvas:e,gl:t,at:s,hue:Math.random()*.4,born:performance.now()},Au}function Tx(){if(document.querySelector("style[data-sweep-css]"))return;let e=document.createElement("style");e.setAttribute("data-sweep-css",""),e.textContent=_3,document.head.appendChild(e)}function G0(e){let t=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_ELEMENT),n=t.nextNode();for(;n;){let a=!0;if(!e.has(n)&&!n.hasAttribute("data-glass-gather")&&!n.hasAttribute("data-sweep-band")){let l=getComputedStyle(n),i=l.getPropertyValue("view-transition-name");i&&i!=="none"&&(n.setAttribute("data-sweep-unnamed",""),e.add(n)),a=l.display!=="none"}n=a?t.nextNode():B3(t)}}function B3(e){do if(e.nextSibling())return e.currentNode;while(e.parentNode());return null}function Mx(e){for(let t of e)t.removeAttribute("data-sweep-unnamed");e.clear()}var li,U3=393*852,G3=9e6,H3={anticipation:0,pull:0,inhale:0,gatherGlow:0,gatherDots:0};function F3(){if(li!==void 0)return li;li=null;let e=document.createElement("canvas");e.width=e.height=1;let t=new N0(e,{alpha:!0});if(!t.ok)return null;e.setAttribute("aria-hidden","true"),e.setAttribute("data-glass-skip",""),e.setAttribute("data-sweep-band",""),e.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0";let n=()=>{let l=document.createElement("canvas");return l.setAttribute("aria-hidden","true"),l.setAttribute("data-glass-skip",""),l.style.cssText="position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none",l},a={canvas:e,renderer:t,pictures:[n(),n()],cut:null};e.addEventListener("webglcontextlost",()=>{e.remove();for(let l of a.pictures)l.remove();li=void 0}),Tx();try{let l=document.createElement("style");l.setAttribute("data-sweep-cut",""),document.head.appendChild(l);let i=l.sheet;i&&(i.insertRule("html[data-sweep]::view-transition-old(root) {}",0),i.insertRule("html[data-sweep]::view-transition-new(sweep-lean) {}",1),a.cut=[i.cssRules[0],i.cssRules[1]])}catch{}return li=a,a}function k3(e){if(e.sure)return!0;try{return e.renderer.check(),e.sure=!0}catch(t){return e.renderer.lost||(console.warn("[sweep] the wave could not be made",t),li=null),!1}}var wx=()=>{};function Rx(){wx(),wx=vg(e=>Cu?!1:!e||Rg?!0:(li&&(li.renderer.clearScreen("content"),li.renderer.clearScreen("revealed"),li.canvas.height=1),Au&&(Au.canvas.height=1),!1),yg)}var X3=e=>{let[t,n,a]=Cx(e);return[t*255,n*255,a*255]},B0=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n];function q3(e,t){if(e){let[a,l,i,u]=[0,1,2,3].map(s=>X3(e[s%e.length]));return{colors:[l,i,a,u,l,B0(i,u,.5),B0(l,a,.5)],ahead:u,behind:a}}let n=a=>[0,1,2].map(l=>k(t.a[l]+t.b[l]*Math.cos(2*Math.PI*(t.c[l]*a+t.d[l])))*255);return{colors:[0,1,2,3,4,5,6].map(a=>n(a/7)),ahead:B0(n(.2),[255,255,255],.45),behind:B0(n(.7),[0,0,0],.3)}}var Mo=null;function Y3(e){if(!Mo){let i=document.createElement("canvas");i.width=i.height=1,Mo=i.getContext("2d",{willReadFrequently:!0})}if(!Mo)return!1;Mo.clearRect(0,0,1,1),Mo.fillStyle=e,Mo.fillRect(0,0,1,1);let[t,n,a]=Mo.getImageData(0,0,1,1).data,l=i=>(i/=255)<=.04045?i/12.92:Math.pow((i+.055)/1.055,2.4);return .2126*l(t)+.7152*l(n)+.0722*l(a)>.3}function V3({point:e,keep:t,under:n,span:a,above:l,work:i,change:u,S:s,from:r,colors:c,taken:d,engine:h,w:m}){Cu=!0;let g=t instanceof HTMLElement?t:null,M=g?.contains(document.activeElement)?document.activeElement:null;g&&(g.inert=!0);let A=()=>{!g||!g.inert||(g.inert=!1,M?.isConnected&&document.activeElement===document.body&&M.focus({preventScroll:!0}))},{canvas:B,renderer:v,pictures:b}=m,y=document.documentElement,w=innerWidth,z=innerHeight,R=d?.lean.canvas.isConnected?d:null,O=!R,C=R?R.lean:O?null:Ox(e,a,t,l),F=R?.gather??0,H=R?.haze??0,ve=_x(t,e,s.sink,F),pe=()=>s.beat>0?Pr(s.beat):void 0,Se=r==="center",fe=Se?"center":r==="left"||r==="right"?"horizontal":"vertical",le=r==="right",Be=r==="top",ae=k(Math.sqrt(w*z/U3),.6,2.2),de=w/ae,oe=z/ae,Te=mx(fe),xe=Te;for(let[ee,me]of Object.entries({...Se&&!O?H3:null,...s.wave}))typeof me=="number"&&Number.isFinite(me)&&(xe[ee]=me);Te.palette=q3(c,s.palette),Te.cornerRadius=0,Te.hairlineWidth/=Math.sqrt(ae),Te.particleSize/=Math.sqrt(ae);let Z=Y3(Ni(document.body)),Y=Z?hx(Te):Te,Me=wg(Y),Re=bx(Y),Ae={data:new Float32Array(Re.length*3),count:0},se=Eg(),rt={x:0,y:0,a:0},he=Se&&n?.isConnected?n.getBoundingClientRect():null,P=le?w-e.x:e.x,Kt=Be?z-e.y:e.y,W;if(Se)W=he&&he.width>0?{x:he.left,y:he.top,w:he.width,h:he.height}:{x:P-29*ae,y:Kt-29*ae,w:58*ae,h:58*ae};else if(fe==="horizontal"){let ee=z-48*ae;W={x:-20*ae,y:(z-ee)/2,w:40*ae,h:ee}}else{let ee=w-48*ae;W={x:(w-ee)/2,y:z-20*ae,w:ee,h:40*ae}}let I={x:W.x/ae,y:W.y/ae,w:W.w/ae,h:W.h/ae},X=Math.min(2,devicePixelRatio||1,Math.sqrt(G3/(w*z))),te=Math.max(1,Math.round(w*X)),Ye=Math.max(1,Math.round(z*X)),tn=ee=>ee.hasAttribute("data-glass-skip")||ee===t,nn=(ee,me)=>{let ie=b[ee];ie.isConnected||document.body.appendChild(ie),(ie.width!==te||ie.height!==Ye)&&(ie.width=te,ie.height=Ye);let De=ie.getContext("2d");return De?(De.setTransform(le?-X:X,0,0,Be?-X:X,le?te:0,Be?Ye:0),De.globalAlpha=1,De.fillStyle=Ni(document.body),De.fillRect(0,0,w,z),yo(De,document.body,{origin:{left:0,top:0},region:{left:0,top:0,right:w,bottom:z},skip:tn}),v.setScreen(ie,de,oe,Y.blur,me),!0):!1},Ft=(ee=0,me=0)=>{let ie=se.radius-Kr;if(ie<=0)return"none";let De=[],$e=(ce,qe)=>De.push(`${(ce-ee).toFixed(1)}px ${(qe-me).toFixed(1)}px`);for(let[ce,qe]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])$e(ce*w,qe*z);let Oe=Math.cos(se.tilt),ue=Math.sin(se.tilt);for(let ce=0;ce<=56;ce++){let qe=ce/56*Math.PI*2,Yn=((Math.cos(qe)>=0?se.spine:-se.spine)+ie*Math.cos(qe))/se.squash,pn=ie*Math.sin(qe),un=(se.ox+Oe*Yn-ue*pn)*ae,pl=(se.oy+ue*Yn+Oe*pn)*ae;$e(le?w-un:un,Be?z-pl:pl)}return`polygon(evenodd, ${De.join(", ")})`},At=Kr+Y.swell+12,Ie="waiting",za=performance.now(),an=0,Tt=0,mn=0,st=1,ca={gather:F,haze:H},Et=!1,kt=null,Lt=null,gn=new Set,U=()=>{for(let ee of m.cut??[])ee.style.clipPath=""},ln=()=>{let ee=!!kt&&!se.hasCleared;kt?.skipTransition(),C?.end(),C=null,A(),ee&&Et&&(Et=!1,nn(1,"content"))},Nt=ee=>{ln(),ee instanceof PointerEvent&&ee.isPrimary&&ee.button===0&&zx(ee)},An=()=>{kt=null,Lt?.cancel(),Lt=null,U();for(let ee of U0)removeEventListener(ee,Nt,!0);y.removeAttribute("data-sweep"),Mx(gn),t?.removeAttribute("data-sweep-kept"),Ie==="run"&&ln()},Oa=()=>{mn=performance.now(),st=ca.gather,Ie="run"},Ct=ee=>ee.catch(()=>{}).then(()=>{ln(),Et=!1,nn(0,"content"),requestAnimationFrame(Oa)}),Ce=()=>{if(Ie="turn",!k3(m)){Cn(),Promise.resolve().then(u).catch(()=>{});return}C?.still(),nn(0,"content"),B.width!==te&&(B.width=te),B.height!==Ye&&(B.height=Ye),B.style.width=`${w}px`,B.style.height=`${z}px`,B.style.transform=le||Be?`scale(${le?-1:1}, ${Be?-1:1})`:"",v.clear(),document.body.appendChild(B),G0(gn),y.setAttribute("data-sweep",""),he&&t?.setAttribute("data-sweep-kept","");let ee=Promise.resolve(),me=!1,ie=document.startViewTransition(async()=>{m.primed||v.prime(se,Y,Tg(0,de,oe,0,Y.rimPulse),{data:new Float32Array(3),count:1}),m.primed=!0,ee=Promise.resolve().then(u),me=!await Promise.race([ee.then(()=>!0,()=>!0),Pr(Ex).then(()=>!1)]),me||(Et=nn(1,"revealed"),G0(gn))});kt=ie,ie.finished.catch(()=>{}).then(An),ie.ready.then(()=>{if(me){ie.skipTransition(),Ct(ee);return}if(he)try{Lt=y.animate({opacity:[1,0]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"}),Lt.pause()}catch{}for(let De of U0)addEventListener(De,Nt,{capture:!0,passive:!0});Oa()},()=>{Ct(ee)})},Cn=()=>{C?.end(),C=null,ve.end(),kt?.skipTransition(),U(),v.lost||v.clear(),B.remove(),Cu=!1,Rx(),A()};Promise.all([i,Pr(O?0:s.gather)]).then(pe).then(()=>{an=performance.now(),Tt=ca.gather,Ie="snap"},Cn);let re=he?Math.max(...[he.left,he.right].flatMap(ee=>[he.top,he.bottom].map(me=>Math.hypot(ee-(he.left+he.width/2),me-(he.top+he.height/2))))):0;return h.drive(()=>{if(!Cu)return!1;let ee=performance.now(),{gather:me,haze:ie}=ca;if(O&&Ie==="snap")return Ce(),!0;if(O&&Ie==="waiting")return!0;if(Ie==="waiting"||Ie==="snap"){let De=k((ee-za)/(s.gather+s.beat));if(me=F+Math.max(0,s.hold-F)*gl(De)*De,ie=H,Ie==="snap"){let $e=Math.max(s.strike,Tt),Oe=$e>0?s.snap*(1-Tt/$e):0,ue=Oe>0?k((ee-an)/Oe):1;if(me=Tt+($e-Tt)*Ax(ue),ie=H+(1-H)*gl(ue),ue>=1)return ca={gather:me,haze:ie},C?.lean(me,ie),ve.to(me),Ce(),!0}}else if(Ie==="run"){if(v.lost)return Cn(),!1;let De=ee-mn,$e=k(De/(Me*1e3)),Oe=Math.max(0,1-Math.max(0,De-Y.anticipation*1e3)/Math.max(1,s.letGo))**2;if(me=st*Oe,ie=Math.min(1,st)*Oe,$e>=1)return Cn(),!1;if(px($e,I,de,oe,Y,null,se),kt){if(se.hasCleared)ln();else if(m.cut){m.cut[0].style.clipPath=Ft();let ce=C?.canvas.getBoundingClientRect();m.cut[1].style.clipPath=ce?Ft(ce.left,ce.top):""}Lt&&(Lt.currentTime=gl(k((se.radius*ae-re-24)/(.3*z)))*1e3)}let ue=0;for(let ce of Re)vx(ce,se,I,Y,rt),!(rt.a<=.002)&&(Ae.data[ue*3]=rt.x,Ae.data[ue*3+1]=rt.y,Ae.data[ue*3+2]=Math.floor(ce.size*10)+Math.min(rt.a,.999),ue++);Ae.count=ue,v.setSize(de,oe),v.setBlur(Y.blur),v.render(se,Y,Tg($e*Me,de,oe,0,Y.rimPulse),Ae,{floor:0,gain:1,round:!0,same:!Et,light:Z,release:Et?At:0})}return ca={gather:me,haze:ie},C?.lean(me,ie),ve.to(me),!0}),!0}var gl=e=>e*e*(3-2*e),Ax=e=>1-(1-e)**3,Cx=e=>{let t=e.replace("#",""),n=parseInt(t.length===3?t.replace(/./g,"$&$&"):t,16)||0;return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]},Pr=e=>new Promise(t=>setTimeout(t,e));function zx(e){let t=l=>{if(a(),l.target!==document.documentElement)return;let i=document.elementFromPoint(e.clientX,e.clientY);!(i instanceof HTMLElement)||i===document.documentElement||(l.stopImmediatePropagation(),i.closest("a[href], button, input, select, textarea, summary, [tabindex]")?.focus({preventScroll:!0}),i.click())},n=setTimeout(()=>a(),1500),a=()=>{clearTimeout(n),removeEventListener("click",t,!0)};addEventListener("click",t,!0)}function j3({zone:e,along:t,lag:n,center:a,sideways:l,far:i}){let r=n+e,c=Math.ceil((r+e+1.5*t)/4),d=c*4,h=document.createElement("canvas");h.width=l?c:96,h.height=l?96:c;let m=h.getContext("2d");if(!m)return null;let g=m.createImageData(h.width,h.height);for(let B=0;B<96;B++){let v=k(((B+.5)/96-a)/.5,-1,1),b=r-n*v*v;for(let y=0;y<c;y++){let w=k(((y+.5)*4-b+e)/(2*e)),z=i?c-1-y:y;g.data[(l?B*h.width+z:z*h.width+B)*4+3]=Math.round(255*w*w*(3-2*w))}}m.putImageData(g,0,0);let M=h.toDataURL("image/png"),A=new Image;return A.src=M,A.decode?.().catch(()=>{}),{url:M,length:d,crest:r,read:A}}var Cu=!1,Q3=()=>typeof document<"u"&&!document.hidden&&typeof document.startViewTransition=="function"&&!matchMedia("(prefers-reduced-motion: reduce)").matches,Ox=(e,t,n,a)=>sx(e,{span:t??Math.min(innerWidth,innerHeight),keep:n,soft:Z3(n),above:a,skip:n&&(l=>l===n)}),Z3=e=>{if(!e?.hasAttribute("data-sweep-keep"))return 0;let t=getComputedStyle(e);return Math.max(0,Math.min(parseFloat(t.paddingTop),parseFloat(t.paddingRight),parseFloat(t.paddingBottom),parseFloat(t.paddingLeft))||0)};function _x(e,t,n,a){let l=n>0&&e instanceof HTMLElement?e:null;if(!l)return{to:s=>{},end:()=>{}};let i=l.getBoundingClientRect(),u={origin:l.style.transformOrigin,transform:l.style.transform};return l.style.transformOrigin=`${t.x-i.left}px ${t.y-i.top}px`,{to:s=>{l.style.transform=`scale(${(1/(1+n*qn.pull*Math.max(0,s-a))).toFixed(4)})`},end:()=>{l.style.transformOrigin=u.origin,l.style.transform=u.transform}}}var Rg=null;function Dx({at:e,keep:t,under:n=t,span:a,above:l,tune:i,work:u,change:s,...r}){let c={...Sx,...i},d=r.from??c.from,h=r.colors!==void 0?r.colors:c.colors,m=Rg;Rg=null;let g=Q3()&&!Cu?Bi():null,M=g&&c.look==="wave"?F3():null;if(g&&M)return V3({point:e,keep:t,under:n,span:a,above:l,work:u,change:s,S:c,from:d,colors:h?.length?h:null,taken:m,engine:g,w:M});g&&!m&&rx();let A=g&&N3();if(!g||!A)return m?.lean.end(),!1;Cu=!0;let B=t instanceof HTMLElement?t:null,v=B?.contains(document.activeElement)?document.activeElement:null;B&&(B.inert=!0);let{canvas:b,gl:y,at:w}=A,z=document.documentElement,R=innerWidth,O=innerHeight,C=Math.min(2,devicePixelRatio||1),F=m?.lean.canvas.isConnected?m:null,H=F?F.lean:Ox(e,a,t,l),ve=F?.gather??0,pe=F?.haze??0,Se=_x(t,e,c.sink,ve),fe=()=>c.beat>0?Pr(c.beat):void 0,le=h?.length?h:null,Be=d==="center",ae=d==="left"||d==="right",de=d==="bottom"||d==="right",oe=c.wake>0&&!!le,Te=Math.max(.2,c.linger),xe=oe?Te:Math.max(.2,Math.sqrt(4.6/c.tight)),Z=Math.hypot(Math.max(e.x,R-e.x),Math.max(e.y,O-e.y))/O,Y=Be?{start:0,end:Z+xe}:{start:-.2,end:1+xe+c.curve},Me=k(ae?e.y/O:e.x/R),Re=(re,ee)=>{let me=de?1-ee:ee;return ae?[me*R,re*O]:[re*R,me*O]},Ae=(re,ee=0,me=0)=>{let ie=Y.start+(Y.end-Y.start)*re,De=[],$e=(Oe,ue)=>De.push(`${(Oe-ee).toFixed(1)}px ${(ue-me).toFixed(1)}px`);if(Be){let Oe=[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]];for(let[ue,ce]of Oe)$e(ue*R,ce*O);for(let ue=0;ue<=48;ue++){let ce=ue/48*Math.PI*2;$e(e.x+Math.cos(ce)*ie*O,e.y+Math.sin(ce)*ie*O)}return`polygon(evenodd, ${De.join(", ")})`}for(let Oe=0;Oe<=32;Oe++){let ue=-.02+1.04*Oe/32,ce=k((ue-Me)/.5,-1,1);$e(...Re(ue,ie-c.curve*ce*ce))}return $e(...Re(1.02,ie+3)),$e(...Re(-.02,ie+3)),`polygon(${De.join(", ")})`},se=ae?R:O,rt=Be?0:Math.max(0,c.soft)*.5*se/Math.sqrt(c.tight),he=rt>0?j3({zone:rt,along:se,lag:c.curve*se,center:Me,sideways:ae,far:de}):null,P=((Be?Z:1+c.curve+rt/se)-Y.start)/(Y.end-Y.start),Kt=Math.round(R*C),W=Math.round(O*C);b.width!==Kt&&(b.width=Kt),b.height!==W&&(b.height=W),b.style.width=`${R}px`,b.style.height=`${O}px`,y.viewport(0,0,b.width,b.height),y.uniform2f(w.uRes,b.width,b.height),y.uniform1f(w.uTight,c.tight),y.uniform2f(w.uTravel,Y.start,Y.end),y.uniform1f(w.uHue,A.hue),y.uniform1f(w.uBrightness,z.getAttribute("data-theme")==="dark"?c.dim:c.brightness),y.uniform1f(w.uSwell,c.swell),y.uniform1f(w.uCurve,c.curve),y.uniform1f(w.uCenter,Me),y.uniform1f(w.uFrom,O3.indexOf(d)),y.uniform2f(w.uOrigin,e.x*C,e.y*C),y.uniform1f(w.uEdge,c.edge*C),y.uniform1f(w.uTones,c.tones),y.uniform1f(w.uWake,c.wake*C),y.uniform1f(w.uLine,Math.max(.5,c.line)*C),y.uniform1f(w.uDots,c.dots),y.uniform1f(w.uDpr,C),y.uniform1f(w.uLinger,Te);let I=Be&&n?n.getBoundingClientRect():null,X=()=>{let re=n?.isConnected?n.getBoundingClientRect():null;if(!n||!re||re.width<=0)return;let ee=Math.min(re.width/2,re.height/2,parseFloat(getComputedStyle(n).borderTopLeftRadius)||0);y.uniform4f(w.uUnder,(re.left+re.width/2)*C,(re.top+re.height/2)*C,re.width/2*C,re.height/2*C),y.uniform1f(w.uUnderR,ee*C)};y.uniform4f(w.uUnder,0,0,0,0),I&&X();let te=I?Math.max(Math.hypot(I.left-e.x,I.top-e.y),Math.hypot(I.right-e.x,I.top-e.y),Math.hypot(I.left-e.x,I.bottom-e.y),Math.hypot(I.right-e.x,I.bottom-e.y)):0,Ye=[(te+24)/(Y.end*O),(te+24)/(Y.end*O)+.3/Y.end].map(re=>k(re,0,.98)),tn=re=>1-gl(k((re-Ye[0])/Math.max(.001,Ye[1]-Ye[0])));if(y.uniform1f(w.uStops,le?1:0),le)for(let re=0;re<4;re++)y.uniform3f(w[`uC${re}`],...Cx(le[re%le.length]));let{a:nn,b:Ft,c:At,d:Ie}=c.palette;y.uniform3f(w.uPalA,nn[0],nn[1],nn[2]),y.uniform3f(w.uPalB,Ft[0],Ft[1],Ft[2]),y.uniform3f(w.uPalC,At[0],At[1],At[2]),y.uniform3f(w.uPalD,Ie[0],Ie[1],Ie[2]),y.clearColor(0,0,0,0),y.clear(y.COLOR_BUFFER_BIT),document.body.appendChild(b);let za=c.hold>=c.strike,an="waiting",Tt=performance.now(),mn=0,st=0,ca=0,Et=1,kt=1,Lt={gather:ve,haze:pe,progress:0,strength:0},gn=null,U=[],ln=new Set,Nt=()=>{gn?.skipTransition(),H?.end(),H=null},An=re=>{Nt(),re instanceof PointerEvent&&re.isPrimary&&re.button===0&&zx(re)},Oa=()=>{gn=null;for(let re of U)re.cancel();U=[];for(let re of U0)removeEventListener(re,An,!0);z.removeAttribute("data-sweep"),Mx(ln),t?.removeAttribute("data-sweep-kept"),an==="run"&&Nt()},Ct=()=>{ca=performance.now(),Et=Lt.strength,kt=Lt.gather,an="run"},Ce=()=>{an="turn",H?.still(),G0(ln),z.setAttribute("data-sweep",""),I&&t?.setAttribute("data-sweep-kept","");let re=Promise.resolve(),ee=!1,me=document.startViewTransition(async()=>{re=Promise.resolve().then(s),ee=!await Promise.race([re.then(()=>!0,()=>!0),Pr(Ex).then(()=>!1)]),ee||G0(ln)});gn=me,me.finished.catch(()=>{}).then(Oa),me.ready.then(()=>{if(ee){me.skipTransition(),re.catch(()=>{}).then(()=>{Nt(),requestAnimationFrame(Ct)});return}let ie=(ue,ce=0,qe=0)=>{try{let Yn=z.animate({clipPath:[Ae(0,ce,qe),Ae(1,ce,qe)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:ue});Yn.pause(),U.push(Yn)}catch{}},De=(ue,ce=0,qe=0)=>{if(!he)return!1;try{let Yn=Ro=>{let Hi=(Y.start+(Y.end-Y.start)*Ro)*se-he.crest,Ja=de?se-Hi-he.length:Hi;return ae?`${(Ja-ce).toFixed(1)}px ${-qe}px`:`${-ce}px ${(Ja-qe).toFixed(1)}px`},pn=ae?`${he.length}px ${O}px`:`${R}px ${he.length}px`,un=`url("${he.url}")`,pl=z.animate({maskImage:[un,un],maskSize:[pn,pn],maskRepeat:["no-repeat","no-repeat"],maskPosition:[Yn(0),Yn(1)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:ue});return pl.pause(),U.push(pl),!0}catch{return!1}},$e=(ue,ce=0,qe=0)=>{De(ue,ce,qe)||ie(ue,ce,qe)};$e("::view-transition-old(root)");let Oe=H?.canvas.getBoundingClientRect();if(Oe&&$e("::view-transition-new(sweep-lean)",Oe.left,Oe.top),I)try{let ue=z.animate({opacity:[1,1,0,0],offset:[0,Ye[0],Ye[1],1]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"});ue.pause(),U.push(ue)}catch{}for(let ue of U0)addEventListener(ue,An,{capture:!0,passive:!0});Ct()},()=>re.catch(()=>{}).then(()=>{Nt(),Ct()}))},Cn=()=>{H?.end(),H=null,Se.end(),gn?.skipTransition(),b.remove(),Cu=!1,Rx(),B&&(B.inert=!1,v?.isConnected&&document.activeElement===document.body&&v.focus({preventScroll:!0}))};return Promise.all([u,Pr(c.gather)]).then(fe).then(()=>{mn=performance.now(),st=Lt.gather,an="snap"},Cn),g.drive(()=>{if(!Cu)return!1;let re=performance.now(),{gather:ee,haze:me,progress:ie,strength:De}=Lt,$e={along:0,ring:0};if(an==="waiting"||an==="snap"){let Oe=k((re-Tt)/(c.gather+c.beat));if(ee=ve+Math.max(0,c.hold-ve)*gl(Oe)*Oe,me=za?Math.max(pe,Math.min(1,ee)):pe,De=(za?1:.55)*gl(Oe),ie=c.peek*gl(Oe),an==="snap"){let ue=Math.max(c.strike,st),ce=ue>0?c.snap*(1-st/ue):0,qe=ce>0?k((re-mn)/ce):1;ee=st+(ue-st)*Ax(qe),me=pe+(1-pe)*gl(qe),De=Math.max(De,gl(qe)),qe>=1&&Ce()}}else if(an==="run"){let Oe=re-ca,ue=k(Oe/c.run),ce=Math.max(0,1-Oe/c.release)**2;ee=kt*ce,me=Math.min(1,kt)*ce;let qe=c.rippleRun>0?k(Oe/c.rippleRun):1;$e={along:qn.peek+(1-qn.peek)*(1-(1-qe)**2.4),ring:c.ripple*(1-qe)**1.2*gl(k(Oe/c.ramp))},ie=c.peek+(1-c.peek)*(1-(1-ue)**2.4),De=(oe?1-gl(k((ue-.7)/.3)):(1-ue)**1.2)*(Et+(1-Et)*gl(k(Oe/c.ramp)));for(let Yn of U)Yn.currentTime=k(ie)*1e3;if(gn&&ie>=P&&Nt(),ue>=1)return Cn(),!1}return Lt={gather:ee,haze:me,progress:ie,strength:De},H?.lean(ee,me),Se.to(ee),H?.ripple($e.along,$e.ring),y.uniform1f(w.uTime,(re-A.born)/1e3),y.uniform1f(w.uProgress,ie),y.uniform1f(w.uAlpha,k(De*c.alpha,0,1.5)),y.uniform1f(w.uUnderA,an==="run"?tn(ie):1),y.uniform1f(w.uDusk,k(c.dusk)*k(ee)),I&&X(),y.clear(y.COLOR_BUFFER_BIT),y.drawArrays(y.TRIANGLE_STRIP,0,4),!0}),!0}var K3=e=>e.closest("[data-glass-value]")??e;function Lx(e,t=Sx.from){let n=K3(e),a=n.getBoundingClientRect(),l=t==="center"&&n.matches('[data-glass-value], [role="slider"]'),i={x:l?a.right-a.height/2:a.left+a.width/2,y:a.top+a.height/2},u=0;for(let h of document.querySelectorAll("[data-sweep-above]"))u=Math.max(u,h.getBoundingClientRect().bottom);let s=u<i.y?u:0,r=t==="top"?{x:i.x,y:s}:t==="bottom"?{x:i.x,y:innerHeight}:t==="left"?{x:0,y:i.y}:t==="right"?{x:innerWidth,y:i.y}:i,c=t==="center"&&u<i.y?(i.y-u)/qn.reach:1/0,d=l&&n.querySelector('[data-glass-slide="disc"]')||n;return{at:r,keep:n.closest("[data-sweep-keep]")??n,under:d,span:Math.min(innerWidth,innerHeight,c),above:s,from:t}}var Fx=kl(wo(),1),Ca=new Map,Hx=matchMedia("(prefers-reduced-motion: reduce),(forced-colors: active),(prefers-reduced-transparency: reduce)"),Wr=()=>!document.hidden&&!document.body.classList.contains("still")&&!Hx.matches&&!navigator.connection?.saveData,F0,P3=0,Ll=!0,k0,H0,Cg=!1,Ag=document.currentScript?.src||document.currentScript?.dataset.glassWorker,W3="[data-glass]",J3="header,#player,#rail,#stage,.prefBox,.hero,.browseFeature,.browseTools,.browseBatch,.subactions,#queue,dialog,.sheet,.switches,.userRow,main",I3="input,textarea,svg,video,canvas,audio,iframe,[data-glass-host],[data-glass-skip],[data-glass-target],#verses,.queueRows,#qrFrame,.profile,#rows,#events,#fields",$3=12;function zg(){k0.render([...Ca.values()].map(({skin:e,key:t,still:n,tinted:a,face:l,native:i})=>(0,Gx.createPortal)((0,Fx.jsx)(nx,{material:a?"tinted":"clear",surface:l,trigger:"[data-glass-target]",backdrop:J3,except:I3,live:!1,swell:!n&&!i,pull:!n&&!i,darkSurface:i&&l==="hybrid"?"liquid":void 0,optics:i?{dark:{tint:.84}}:void 0}),e,t)))}function X0(e){let t=Ca.get(e);t&&(Ca.delete(e),t.watch.disconnect(),t.skin.remove(),e.removeAttribute("data-glass-target"),e.removeAttribute("data-glass-mounted"))}function Tc(){if(F0=null,!!Ca.size){for(let e of Ca.keys())X0(e);zg()}}function eM(){let e=!1;for(let[t,{skin:n}]of Ca)(!t.isConnected||n.parentNode!==t||t.closest("[hidden],[inert],dialog:not([open])")||t.matches(":disabled,[aria-disabled=true]"))&&(X0(t),e=!0);e&&zg()}function tM(e){if(!e||!Ll||!Wr()||e.matches(":disabled,[aria-disabled=true],input,select,textarea,details,dialog")||e.closest("[inert],[hidden],dialog:not([open]),#rows,#events"))return;if(Ca.has(e)){let s=Ca.get(e);if(s.skin.parentNode===e){Ca.delete(e),Ca.set(e,s);return}X0(e)}let t=e.getBoundingClientRect();if(t.width<12||t.height<12||t.height>192||t.width>900||t.bottom<0||t.top>innerHeight)return;for(;Ca.size>=$3;)X0(Ca.keys().next().value);let n=document.createElement("dm-skin");n.setAttribute("aria-hidden","true"),n.setAttribute("data-glass-host","");let a=e.hasAttribute("data-glass-passive"),l=e.dataset.glass==="tinted",i=l?"liquid":e.dataset.glass==="frosted"?"frosted":"hybrid",u=new MutationObserver(()=>e.toggleAttribute("data-glass-mounted",n.hasAttribute("data-glass-ready")));u.observe(n,{attributes:!0,attributeFilter:["data-glass-ready"]}),e.setAttribute("data-glass-target",""),e.prepend(n),Ca.set(e,{key:String(++P3),skin:n,still:a,tinted:l,face:i,watch:u,native:!!document.getElementById("player")}),zg()}function nM(){if(!Wr()||!Ll)return!1;if(k0)return!0;try{return Bi()?(N2("quick"),k0=(0,Ux.createRoot)(document.createDocumentFragment(),{onUncaughtError:()=>{Ll=!1,Tc()}}),new MutationObserver(t=>{Ca.size&&t.some(n=>n.type==="attributes"||n.removedNodes.length)&&eM()}).observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["hidden","open","inert","disabled","aria-disabled"]}),!0):(Ll=!1,!1)}catch{return Ll=!1,!1}}function q0(e){if(!(!e||!Wr()||!Ll)){if(Cg){nM()&&tM(e);return}if(F0=e,!H0){if(!Ag||!window.Worker||!window.OffscreenCanvas||new URL(Ag,location.href).origin!==location.origin){Ll=!1;return}try{let a=function(l){if(t!==H0)return;clearTimeout(n),H0=null,t.terminate(),Ll=Cg=l;let i=F0;F0=null,l&&i?.isConnected&&i.matches(":hover,:active")&&Wr()&&q0(i)},t=H0=new Worker(Ag),n=setTimeout(()=>a(!1),13e3);t.onmessage=l=>a(l.data===!0),t.onerror=l=>{l.preventDefault(),a(!1)}}catch{Ll=!1}}}}function Nx(e){e.target instanceof Element&&q0(e.target.closest(W3))}function Og(){Wr()||Tc()}window.dmGlass={show:q0,clear:Tc,get status(){return Ll?Cg?"ready":"waiting":"fallback"},turn(e,t,n="left"){if(!Wr()||!e?.isConnected||!k0||!Ll)return!1;try{return Dx({...Lx(e,n),work:Promise.resolve(),change:t,colors:["#755ac6","#ab91fb","#d4beff","#f1e9ff"],tune:{gather:0,letGo:140,run:320,wake:190,beat:0,look:"wave"}})}catch{return!1}}};document.getElementById("player")||(document.addEventListener("pointerover",Nx,{passive:!0,capture:!0}),document.addEventListener("pointerdown",Nx,{passive:!0,capture:!0}));document.addEventListener("visibilitychange",Og);window.addEventListener("pagehide",Tc);Hx.addEventListener("change",Og);navigator.connection?.addEventListener?.("change",Og);window.addEventListener("dm:glass-clear",Tc);var Bx=document.querySelector("[data-glass]:hover,[data-glass]:active");Bx&&!document.getElementById("player")&&q0(Bx);})();
}
