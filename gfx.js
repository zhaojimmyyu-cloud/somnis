// ============================================================ Grafik, Teil 1: Licht und Oberflächen (greift in ALLE Materialien ein, muss vor dem ersten Bild stehen)
// Stufe 1 niedrig = wie früher · 2 mittel · 3 hoch
const GFXSET = (() => { try { return JSON.parse(localStorage.getItem('forgebound_settings') || '{}'); } catch (e){ return {}; } })();
const GFX = ({niedrig:1, mittel:2, hoch:3})[GFXSET.gfx] || (matchMedia('(pointer: coarse)').matches ? 2 : 3);
// Zufallstabelle für den Boden: je Feld die vier Eckwerte, so braucht Rauschen nur einen Zugriff statt vier Rechnungen je Bildpunkt (spart auf dem Tablet am meisten)
function noiseTab(){ const N = 256, h = new Uint8Array(N*N), d = new Uint8Array(N*N*4); let s = 987654321; for (let i = 0; i < N*N; i++){ s = (Math.imul(s, 1664525) + 1013904223) >>> 0; h[i] = (Math.imul(s ^ s >>> 15, 0x2c1b3c6d) >>> 24); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const o = (y*N + x)*4, x1 = (x + 1) & 255, y1 = (y + 1) & 255; d[o] = h[y*N + x]; d[o + 1] = h[y*N + x1]; d[o + 2] = h[y1*N + x]; d[o + 3] = h[y1*N + x1]; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
const RU = {uT:{value:0}, uRefl:{value:null}, uTM:{value:new THREE.Matrix4()}, uRO:{value:0}, uSky:{value:new THREE.Color(0xb4cbd0)}, uNz:{value:noiseTab()}};   // Zeit, Spiegelbild, Spiegel-Matrix, Spiegel an, Himmel
// 3D-Rauschen aus derselben Tabelle: zwei Zugriffe statt acht Rechnungen (Rost, Stein, Holz und Nebel brauchen es mehrfach je Bildpunkt)
const NZ_GLSL = '\n#ifndef MIT_UNZ\n#define MIT_UNZ\nuniform highp sampler2D uNz;\n#endif\n';
RU.uNz.value.clone = function(){ return this; }; for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon', 'shadow']) if (THREE.ShaderLib[k]) THREE.ShaderLib[k].uniforms.uNz = RU.uNz;
const NOISE_GLSL = NZ_GLSL + `
#if __VERSION__ >= 300
  float rN(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); int z = int(i.z); ivec2 a = ivec2(i.xy) + ivec2(z*37, z*59); vec4 h = mix(texelFetch(uNz, a & 255, 0), texelFetch(uNz, (a + ivec2(37, 59)) & 255, 0), f.z); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
#else   // sehr alte Geräte (WebGL 1) kennen texelFetch nicht: dort rechnen wie früher
  float rH(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
  float rN(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(rH(i), rH(i + e.yxx), f.x), mix(rH(i + e.xyx), rH(i + e.yyx), f.x), f.y), mix(mix(rH(i + e.xxy), rH(i + e.yxy), f.x), mix(rH(i + e.xyy), rH(i + 1.0), f.x), f.y), f.z); }
#endif`;
if (GFX >= 2){ const C = THREE.ShaderChunk, taps = GFX > 2 ? 14 : 7, bt = GFX > 2 ? 7 : 4;
  // Rauheit und Prägung sind pro Bildpunkt; der Boden setzt sie je nach Belag selbst
  C.lights_pars_begin = `float mRough = 0.78, mBump = 0.0, mMetal = 0.0;\n${NOISE_GLSL}\n` + C.lights_pars_begin;
  // Normal Mapping: Relief aus dem Bild der Fläche oder, wo es keins gibt, aus prozeduralem Rauschen
  C.normal_fragment_maps += `
  #if defined(LAMBERT) && !defined(USE_BUMPMAP)
  { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float px = max(length(sx), length(sy)); vec2 dH = vec2(0.0); vec3 wpos = (-viewMatrix[3].xyz - vViewPosition)*mat3(viewMatrix);   // Lambert bekommt kein cameraPosition
    if (mBump > 0.0){ float L0 = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); dH = vec2(dFdx(L0), dFdy(L0))*mBump; }
    else {
    #ifdef USE_MAP
      vec3 lw = vec3(0.3, 0.6, 0.1); float H0 = dot(texture2D(map, vUv).rgb, lw); dH = vec2(dot(texture2D(map, vUv + dFdx(vUv)).rgb, lw) - H0, dot(texture2D(map, vUv + dFdy(vUv)).rgb, lw) - H0)*0.09; mRough = 0.9 - 0.45*H0;
      #ifdef METALL
      { float ru = smoothstep(0.35, 0.65, rN(wpos*1.7)*0.65 + rN(wpos*6.0)*0.35); mMetal = 0.5*(1.0 - ru)*smoothstep(0.05, 0.2, H0); mRough = mix(0.42, 0.85, ru); }
      #endif
    #elif defined(STEIN)
      float fd = clamp(1.0 - px*7.0, 0.0, 1.0); { vec3 q = wpos*5.0, qx = sx*mat3(viewMatrix)*5.0, qy = sy*mat3(viewMatrix)*5.0; float n0 = rN(q)*0.6 + abs(rN(q*2.7) - 0.5)*0.8; dH = vec2(rN(q + qx)*0.6 + abs(rN((q + qx)*2.7) - 0.5)*0.8 - n0, rN(q + qy)*0.6 + abs(rN((q + qy)*2.7) - 0.5)*0.8 - n0)*0.05*fd; mRough = 0.72 + 0.25*n0; diffuseColor.rgb *= 0.86 + 0.28*rN(wpos*1.3) + 0.14*fd*(n0 - 0.5); }
    #elif defined(HOLZ)
      float fd = clamp(1.0 - px*7.0, 0.0, 1.0); { vec3 k = vec3(13.0, 1.7, 13.0), q = wpos*k, qx = sx*mat3(viewMatrix)*k, qy = sy*mat3(viewMatrix)*k; float n0 = rN(q); dH = vec2(rN(q + qx) - n0, rN(q + qy) - n0)*0.03*fd; mRough = 0.7 + 0.2*n0; diffuseColor.rgb *= 0.84 + 0.32*mix(0.5, n0, fd); }
    #elif defined(METALL)
      { float ru = smoothstep(0.42, 0.68, rN(wpos*1.9)*0.6 + rN(wpos*7.0)*0.4);
      #ifdef GLATT
        mMetal = 0.7; mRough = 0.16; vec2 g2 = abs(fract(vec2(dot(wpos, vec3(1.7, 0.6, 1.7)), wpos.y*3.0 + wpos.z*1.9)) - 0.5); diffuseColor.rgb *= 0.8 + 0.5*step(0.46, max(g2.x, g2.y));
      #else
        mMetal = 0.6*(1.0 - ru); mRough = mix(0.34, 0.86, ru); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.02, 0.72, 0.55), ru*0.55);
      #endif
      }
    #elif !defined(OHNEKORN)
      float fd = clamp(1.0 - px*9.0, 0.0, 1.0); if (fd > 0.0){ vec3 q = wpos*7.0; float n0 = rN(q); dH = vec2(rN(q + sx*mat3(viewMatrix)*7.0) - n0, rN(q + sy*mat3(viewMatrix)*7.0) - n0)*0.022*fd; mRough = 0.62 + 0.3*n0; diffuseColor.rgb *= 1.0 + 0.1*fd*(rN(wpos*2.3) - 0.5); }
    #endif
    }
    dH = clamp(dH, -px*0.9, px*0.9); vec3 R1 = cross(sy, normal), R2 = cross(normal, sx); float dt0 = dot(sx, R1); normal = normalize(abs(dt0)*normal - sign(dt0)*(dH.x*R1 + dH.y*R2)); }
  #endif`;
  C.output_fragment = `
  #if (defined(LAMBERT) || defined(TOON)) && NUM_DIR_LIGHTS > 0
  { vec3 vV = normalize(vViewPosition), vL = directionalLights[0].direction, dc = diffuseColor.rgb, sunC = directionalLights[0].color, lit = directLight.color; float nl = dot(normal, vL), nv = clamp(dot(normal, vV), 0.0, 1.0), upN = clamp((vec4(normal, 0.0)*viewMatrix).y, 0.0, 1.0);
    #ifdef LAMBERT
    // Rauheit: glatte Stellen glänzen, raue streuen (GGX)
    { vec3 h = normalize(vL + vV); float a = mRough*mRough, a2 = a*a, nh = max(dot(normal, h), 0.0), lh = max(dot(vL, h), 0.05), d = nh*nh*(a2 - 1.0) + 1.0, sp = a2/(d*d*max(0.1, lh*lh)*(mRough*4.0 + 2.0)); outgoingLight += lit*max(nl, 0.0)*min(sp, 12.0)*0.05*mix(vec3(0.35 + 0.65*dot(dc, vec3(0.333))), dc*3.0, mMetal);
      if (mMetal > 0.0){ vec3 rv = (vec4(reflect(-vV, normal), 0.0)*viewMatrix).xyz; vec3 env = mix(vec3(0.16, 0.14, 0.12), uRimC()*0.95, smoothstep(-0.25, 0.45, rv.y)); outgoingLight = mix(outgoingLight, outgoingLight*0.55 + env*mix(dc, vec3(1.0), 0.25 + 0.5*pow(1.0 - nv, 4.0))*0.75, mMetal*(1.0 - mRough*0.45)); } }
    // Subsurface Scattering bei Laub und Gras: Licht scheint warm durch die Rückseite
    { float fol = smoothstep(0.03, 0.14, dc.g - max(dc.r, dc.b)); outgoingLight += dc*vec3(1.05, 1.15, 0.5)*sunC*fol*0.3*smoothstep(0.35, -0.7, nl); }
    outgoingLight += uRimC()*pow(1.0 - nv, 4.0)*(0.25 + 0.75*upN)*0.1;
    #else
    // Haut: das Licht läuft an der Schattenkante rötlich aus. Dazu Fresnel-Lichtkante
    
    #ifdef FIGSKIN
    float sk = vS;
    #else
    float sk = 0.0;
    #endif
    { outgoingLight += dc*vec3(0.2, 0.045, 0.02)*sunC*sk*smoothstep(-0.5, 0.0, nl)*(1.0 - smoothstep(0.0, 0.42, nl)); outgoingLight += (uRimC()*0.7 + dc*0.5)*smoothstep(0.55, 0.85, 1.0 - nv)*(0.2 + 0.8*max(upN, 0.4 + 0.6*nl))*0.17; }
    #endif
    outgoingLight += totalEmissiveRadiance*0.9; }
  #endif
  #if !defined(LAMBERT) && !defined(TOON) && !defined(USE_MAP)
  { float mxc = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), mnc = min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b)); outgoingLight *= 1.0 + 0.9*smoothstep(0.25, 0.7, mxc - mnc)*smoothstep(0.6, 0.95, mxc); }   // Leuchtendes (Feuer, Kristalle, Lampen) darf überstrahlen
  #endif
  ` + C.output_fragment;
  C.lights_pars_begin += `\n vec3 uRimC(){ return ambientLightColor + hemisphereRim(); }`;
  C.lights_pars_begin = C.lights_pars_begin.replace('vec3 uRimC()', `vec3 hemisphereRim(){\n #if NUM_HEMI_LIGHTS > 0\n return hemisphereLights[0].skyColor;\n #else\n return vec3(0.3);\n #endif\n }\n vec3 uRimC()`);
  // Soft Shadows: nah am Gegenstand scharf, weiter weg weich
  const sp = C.shadowmap_pars_fragment, k0 = '#if defined( SHADOWMAP_TYPE_PCF )', i0 = sp.indexOf(k0);
  if (i0 > 0) C.shadowmap_pars_fragment = sp.slice(0, i0) + `#if 1
      vec2 ts = 1.0/shadowMapSize; float sz = shadowMapSize.x/2048.0, rA = 6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), bl = 0.0, bn = 0.0;
      for (int i = 0; i < ${bt}; i++){ float f = float(i) + 0.5, r = sqrt(f/${bt}.0)*11.0*sz, a = f*2.39996 + rA; float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a))*r*ts)); if (d < shadowCoord.z - 0.0004){ bl += d; bn += 1.0; } }
      if (bn > ${bt}.0 - 0.5) shadow = 0.0; else if (bn > 0.5){ float pen = clamp((shadowCoord.z - bl/bn)*210.0, 1.0, 10.0)*sz, z2 = shadowCoord.z - pen*0.00009/sz; shadow = 0.0; for (int i = 0; i < ${taps}; i++){ float f = float(i) + 0.5, r = sqrt(f/${taps}.0)*pen, a = f*2.39996 + rA; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a))*r*ts, z2); } shadow /= ${taps}.0; }
    #elif defined( SHADOWMAP_TYPE_PCF )` + sp.slice(i0 + k0.length);
}
// Wasser: Wellen, Kaustik am Grund, Spiegelung mit Fresnel, Sonnenfunkeln. depth 0 = Ufer, 1 = tief
const waterFx = (m, depth) => { if (GFX < 2) return m; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, RU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + (depth < 0 ? ' attribute float aD; varying float vDp;' : '')).replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix*vec4(transformed, 1.0)).xyz;' + (depth < 0 ? ' vDp = aD;' : ''));
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${depth < 0 ? 'varying float vDp;' : ''} varying vec3 vWp; uniform float uT, uRO; uniform sampler2D uRefl; uniform mat4 uTM; uniform vec3 uSky;\n${GND_GLSL}
    float wv(vec2 p){ return gN(p*0.55 + vec2(uT*0.22, uT*0.13))*0.6 + gN(p*1.35 - vec2(uT*0.31, -uT*0.24))*0.3 + gN(p*3.1 + vec2(-uT*0.4, uT*0.5))*0.1; }
    float caus(vec2 p){ vec2 q = p + 0.35*vec2(gN(p*0.9 + uT*0.35), gN(p*0.9 + 7.0 - uT*0.3)); float a = gV(q*0.85 + vec2(uT*0.13, uT*0.09)).y, b = gV(q*1.15 + vec2(4.0 - uT*0.11, uT*0.14)).y; return pow(clamp(1.0 - min(a, b)*2.6, 0.0, 1.0), 4.0); }`)
   .replace('#include <output_fragment>', `#include <output_fragment>
    { vec2 w = vWp.xz; float h0 = wv(w), e = 0.12; vec3 n = normalize(vec3(h0 - wv(w + vec2(e, 0.0)), e*2.2, h0 - wv(w + vec2(0.0, e)))); vec3 V = normalize(-viewMatrix[3].xyz*mat3(viewMatrix) - vWp), Lw = normalize((vec4(directionalLights[0].direction, 0.0)*viewMatrix).xyz), li = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse)/max(diffuseColor.rgb, vec3(0.05)); float px = max(fwidth(w.x), fwidth(w.y));
      float dp = ${depth < 0 ? 'vDp' : depth.toFixed(2)}*(0.75 + 0.5*gF(w*0.06)); vec3 body = mix(vec3(0.3, 0.54, 0.5), vec3(0.06, 0.21, 0.29), clamp(dp, 0.0, 1.0)); body *= 0.88 + 0.24*h0;
      // Brechung: der Blick knickt an der Oberfläche ab, darunter liegt der Grund mit Kies und Steinen; je tiefer, desto mehr schluckt das Wasser
      float D = 0.35 + dp*1.7; vec3 rr = refract(-V, normalize(vec3(n.x*0.5, 1.0, n.z*0.5)), 0.75); vec2 bw = w + rr.xz/max(-rr.y, 0.35)*D; vec2 vo = gV(bw*1.7), v2o = gV(bw*4.6 + 3.0); vec3 bed = mix(vec3(0.47, 0.42, 0.31), vec3(0.36, 0.36, 0.33), smoothstep(0.35, 0.65, gF(bw*0.4))); bed *= 0.88 + 0.2*smoothstep(0.0, 0.4, v2o.y); float st = step(0.62, gN(floor(bw*1.7) + 3.7))*smoothstep(0.1, 0.24, vo.y); bed = mix(bed, vec3(0.42, 0.43, 0.41)*(0.8 + 0.5*vo.y), st*0.8); vec3 ab = exp(-D*vec3(1.35, 0.52, 0.42)); body = mix(body, bed*1.25, ab*clamp(1.15 - px*1.2, 0.0, 1.0)*smoothstep(1.05, 0.45, dp));
      float ca = caus(bw)*0.75*clamp(1.0 - px*1.6, 0.0, 1.0); vec3 c = (body + vec3(0.4, 0.5, 0.4)*ca*(1.0 - 0.9*clamp(dp, 0.0, 1.0))*smoothstep(0.25, 0.7, gF(w*0.35 + uT*0.05)))*li;
      float F = 0.1 + 0.9*pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0); vec4 rp = uTM*vec4(vWp, 1.0); vec2 ruv = rp.xy/rp.w + n.xz*0.055; vec3 rc = mix(uSky, texture2D(uRefl, clamp(ruv, 0.002, 0.998)).rgb, uRO); c = mix(c, rc, clamp(F*1.25, 0.0, 0.85));
      vec3 H = normalize(Lw + V); c += directLight.color*pow(max(dot(n, H), 0.0), 240.0)*1.7; c += li*0.16*smoothstep(0.7, 0.78, h0)*smoothstep(0.45, 0.8, gN(w*3.4 + uT*0.2));
      gl_FragColor = vec4(c, mix(0.86, 0.95, clamp(dp, 0.0, 1.0))${depth < 0 ? '*smoothstep(0.0, 0.07, vDp)' : ''}); }`); }; m.customProgramCacheKey = () => 'wasser' + depth; m.transparent = true; return m; };
