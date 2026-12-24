// ============================================================ Oberwelt-Gruppe
const world = new THREE.Group(); scene.add(world);
// ============================================================ Bodenmalerei als Vektor-Liste (für Boden-Stücke, Karte, Minimap)
const GOPS = [];   // {k:'l'|'c'|'m', bb:[x0,z0,x1,z1], ...}
const opLine = (x1,z1,x2,z2,w,c,cap) => GOPS.push({k:'l', x1,z1,x2,z2,w,c,cap, bb:[Math.min(x1,x2)-w, Math.min(z1,z2)-w, Math.max(x1,x2)+w, Math.max(z1,z2)+w]});
const opCircle = (x,z,r,c) => GOPS.push({k:'c', x,z,r,c, bb:[x-r,z-r,x+r,z+r]});
let GIDX = null, GLEN = -1;   // Raster, damit nur die Striche in der Nähe durchsucht werden
function opsIn(x0, z0, x1, z1){ const CZ = 80, key = (i, j) => i*1000 + j, ci = v => Math.floor((v + HALF)/CZ); if (GLEN !== GOPS.length){ GLEN = GOPS.length; GIDX = new Map(); GOPS.forEach((o, n) => { for (let i = ci(o.bb[0]); i <= ci(o.bb[2]); i++) for (let j = ci(o.bb[1]); j <= ci(o.bb[3]); j++){ let l = GIDX.get(key(i, j)); if (!l) GIDX.set(key(i, j), l = []); l.push(n); } }); }
  const S = new Set(); for (let i = ci(x0); i <= ci(x1); i++) for (let j = ci(z0); j <= ci(z1); j++) for (const n of GIDX.get(key(i, j)) || []) S.add(n); return [...S].sort((a, b) => a - b).map(n => GOPS[n]).filter(o => !(o.bb[2] < x0 || o.bb[0] > x1 || o.bb[3] < z0 || o.bb[1] > z1)); }
function paintOps(c, x0, z0, size, px, minW=0, minPx=0, H=size){
  const k = px/size, X = x => (x-x0)*k, Z = z => (z-z0)*k, x1 = x0 + size, z1 = z0 + H;
  c.lineCap = 'round';
  for (const o of opsIn(x0, z0, x1, z1)){
    if (minPx && ((o.k === 'l' && o.w*k < minPx) || (o.k === 'c' && o.r*k < minPx))) continue;
    if (o.k === 'l'){ c.lineCap = o.cap || 'round'; c.strokeStyle = o.c; c.lineWidth = Math.max(minW, o.w*k); c.beginPath(); c.moveTo(X(o.x1), Z(o.z1)); c.lineTo(X(o.x2), Z(o.z2)); c.stroke(); }
    else if (o.k === 'c'){ c.fillStyle = o.c; c.beginPath(); c.arc(X(o.x), Z(o.z), Math.max(minW/2, o.r*k), 0, Math.PI*2); c.fill(); }
    else if (o.k === 'p'){ c.fillStyle = o.c; c.beginPath(); o.pts.forEach(([x,z],i) => i ? c.lineTo(X(x),Z(z)) : c.moveTo(X(x),Z(z))); c.closePath(); c.fill(); }
    else { const g = c.createRadialGradient(X(o.x),Z(o.z),0,X(o.x),Z(o.z),o.r*k); g.addColorStop(0,'#f2f2f2'); g.addColorStop(0.3,'#9a958c'); g.addColorStop(1,'#7d776c'); c.fillStyle = g; c.beginPath(); c.arc(X(o.x),Z(o.z),o.r*k,0,Math.PI*2); c.fill(); }
  }
}
// Straßen, Linien und Gehwege als echte Flächen statt als Bild: bleiben aus jeder Nähe gestochen scharf
const OP_COL = new Map(), opCol = c => { let v = OP_COL.get(c); if (!v){ const m = /rgba?\(([^)]+)\)/.exec(c); if (m){ const [r, g, b, a] = m[1].split(',').map(Number); v = [r/255, g/255, b/255, a === undefined ? 1 : a]; } else { const k = new THREE.Color(c); v = [k.r, k.g, k.b, 1]; } OP_COL.set(c, v); } return v; };
const clipRect = (P, x0, z0, x1, z1) => { for (const [ax, lim, sg] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]){ const O = []; for (let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length], da = (a[ax] - lim)*sg, db = (b[ax] - lim)*sg; if (da >= 0) O.push(a); if ((da >= 0) !== (db >= 0)){ const t = da/(da - db); O.push([a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t]); } } P = O; if (P.length < 3) return P; } return P; };
// ---------- Boden-Materialien (rechnet die Grafikkarte, daher aus jeder Nähe scharf): 1 Asphalt, 2 Gehwegplatten, 3 Bordstein, 4 Kies/Erde, 5 Gras, 6 Farbe auf der Straße, 7 Kopfsteinpflaster
const GND_GLSL = `
  float gH(vec2 p){ vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
#if __VERSION__ >= 300
${NZ_GLSL}  float gN(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); vec4 h = texelFetch(uNz, ivec2(i) & 255, 0); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
#else
  float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
#if __VERSION__ >= 300
  vec4 gR(vec2 i){ return texelFetch(uNz, ivec2(i) & 255, 0); }
#else
  vec4 gR(vec2 i){ return vec4(gH(i), gH(i + 5.3), gH(i + 41.0), gH(i + 19.7)); }
#endif
  float gF(vec2 p){ mat2 m = mat2(0.8, 0.6, -0.6, 0.8); vec2 a = m*p, b = m*a*2.1 + 7.3; return gN(a + 0.35*vec2(gN(p*1.7 + 4.0), gN(p*1.7 + 13.0)))*0.52 + gN(b)*0.31 + gN(m*b*2.05 + 1.7)*0.17; }
  float gFs(vec2 p){ mat2 m = mat2(0.8, 0.6, -0.6, 0.8); vec2 a = m*p, b = m*a*2.1 + 7.3; return gN(a)*0.52 + gN(b)*0.31 + gN(m*b*2.05 + 1.7)*0.17; }   // wie gF, ohne Verwirbelung (billiger)
  vec2 gV(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), o = gR(i + g).xw; float d = length(g + o*0.86 + 0.07 - f); if (d < a){ b = a; a = d; } else if (d < b) b = d; } return vec2(a, b - a); }
  vec3 gGrass(vec3 c, vec2 w, float px){
    float big = gFs(w*0.09), mid = gF(w*0.42 + 3.0), fine = clamp(1.0 - px*7.0, 0.0, 1.0);
    float zo = gFs(w*0.028 + 50.0); c = mix(c, c*vec3(1.13, 1.04, 0.8), smoothstep(0.52, 0.66, zo)*0.75); c = mix(c, c*vec3(0.74, 0.96, 0.86), smoothstep(0.48, 0.34, zo)*0.8); c *= 0.72 + 0.54*big; c = mix(c, c*vec3(1.2, 1.08, 0.74), smoothstep(0.54, 0.72, mid)*0.7); c = mix(c, c*vec3(0.68, 0.86, 0.78), smoothstep(0.52, 0.3, mid)*0.55);
    vec2 q = w + vec2(gN(w*1.7), gN(w*1.7 + 9.0))*0.2; float blades = gN(vec2(q.x*17.0 + q.y*5.0, q.y*4.5 - q.x*1.5)), bl2 = gN(vec2(q.x*4.0 - q.y*15.0, q.x*13.0 + q.y*4.0)); c *= 1.0 + fine*(0.42*(blades - 0.5) + 0.3*(bl2 - 0.5));
    float dirt = smoothstep(0.7, 0.82, gFs(w*0.2 + 40.0)); if (dirt > 0.0) c = mix(c, vec3(0.36, 0.29, 0.2)*(0.8 + 0.4*gN(w*9.0)), dirt*0.62);
    if (fine > 0.0 && gH(floor(w*0.7)) > 0.72){ vec2 v = gV(w*1.35 + 11.0); float dot1 = step(v.x, 0.075)*fine; c = mix(c, mix(vec3(0.86, 0.82, 0.68), vec3(0.8, 0.68, 0.35), step(0.5, gH(floor(w*1.35 + 11.0) + 3.0))), dot1*0.85); } return c; }
  vec3 gCob(vec3 c, vec2 r, vec2 w, float midF, float fine){ vec2 q = r*5.2; q.x += 0.5*mod(floor(q.y), 2.0) + 0.16*gN(w*3.0); vec2 id = floor(q), f = fract(q) - 0.5; float d = max(abs(f.x), abs(f.y)*1.05), h = gH(id); vec3 st = mix(vec3(1.05, 0.98, 0.9), vec3(0.9, 0.98, 1.08), gH(id + 4.4)); c *= mix(vec3(1.0), st*(0.66 + 0.6*h), midF)*(0.84 + 0.3*gF(w*0.22)); c = mix(c, mix(vec3(0.2, 0.19, 0.17), vec3(0.28, 0.36, 0.18), smoothstep(0.42, 0.6, gF(w*0.3 + 4.0))), smoothstep(0.36, 0.48, d)*0.8*midF); return c*(1.0 + fine*0.3*(0.35 - length(f - vec2(-0.08, -0.08)))); }
  // Einzelne Dinge locker verstreut (Blätter, Kiesel, Ziegel): asp = Länge zu Breite, cov = wie dicht. Ergibt (Deckung, Zufall je Ding, Licht)
  vec3 gScat(vec2 p, float asp, float cov){ vec2 i = floor(p), f = fract(p); vec3 r = vec3(0.0); float top = -1.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)); vec4 h = gR(i + g); if (h.y > cov || h.y < top) continue; vec2 o = f - g - h.xw*0.9 - 0.05; float a = h.z*6.283, s = sin(a), c = cos(a); o = vec2(o.x*c + o.y*s, (o.y*c - o.x*s)*asp); float z = 0.36 + 0.26*h.w, m = 1.0 - smoothstep(z*0.72, z, length(o)); if (m > 0.05){ top = h.y; r = vec3(m, h.z, o.y/z); } } return r; }
  vec3 gLeafC(float h){ return h < 0.55 ? mix(vec3(0.4, 0.3, 0.18), vec3(0.56, 0.44, 0.26), h/0.55) : h < 0.78 ? vec3(0.41, 0.26, 0.17) : vec3(0.42, 0.43, 0.2); }
  // Rand von Wegen und Plätzen: Gras wächst unregelmäßig hinein. l = Ort quer/längs, e = (halbe Länge, halbe Breite, Art)
  float gEdge(vec2 w, vec2 l, vec3 e, float t, float px){ float d = e.z > 2.5 ? l.x + 0.75 : e.z > 1.5 ? e.y - abs(l.y) : e.y - length(vec2(max(abs(l.x) - e.x, 0.0), l.y)); float big = e.x < 0.01 && e.y > 5.0 ? 1.0 : 0.0; if (d > 1.4 + 1.2*big) return 1.0; if (d < -1.3 - 0.8*big) return 0.0;
    float k = min(1.0, e.y*0.5)*(t < 1.5 ? 0.55 : 1.0); float n1 = gN(w*2.6 + 8.0); vec2 q = w + (n1 - 0.5)*0.16; float bl = gN(vec2(q.x*11.0 + q.y*3.0, q.y*3.5 - q.x*1.2));
    d += ((gN(mat2(0.8, 0.6, -0.6, 0.8)*w*0.62 + 70.0) - 0.5)*1.05 + (n1 - 0.5)*0.7)*k + (big > 0.5 ? (gN(w*0.16 + 3.0) - 0.6)*2.0 : 0.0) + (bl - 0.5)*0.5*k*clamp(1.0 - px*5.0, 0.0, 1.0); return smoothstep(-0.12, 0.26 + px, d); }
  // weiche Flecken: l = Ort im Fleck (-1..1), dadurch unregelmäßiger, weicher Rand
  vec4 gPatch(vec4 c, float t, vec2 w, float ang, vec2 l, float px){ if (t < 28.5 && length(l) > 1.5){ c.a = 0.0; return c; } float fine = clamp(1.0 - px*7.0, 0.0, 1.0), midF = clamp(1.0 - px*2.4, 0.0, 1.0), e = 1.0 - length(l) + (gF(w*0.9 + 3.0) - 0.5)*0.85 + (gN(w*5.0) - 0.5)*0.16; vec2 r = vec2(w.x*cos(ang) + w.y*sin(ang), -w.x*sin(ang) + w.y*cos(ang)); float a = smoothstep(0.1, 0.22, e);
    if (t < 20.5){ c.rgb = mix(vec3(0.42, 0.34, 0.23), vec3(0.56, 0.48, 0.35), gF(w*0.8))*(0.84 + 0.3*gN(w*11.0)); vec2 v = gV(w*4.5); c.rgb = mix(c.rgb, vec3(0.62, 0.59, 0.52)*(0.7 + 0.5*gH(floor(w*4.5))), step(v.x, 0.2)*midF*0.8); a = smoothstep(-0.02, 0.5, e + (gN(w*7.0) - 0.5)*0.35)*0.88; }   // Erde und Sand
    else if (t < 21.5){ float cov = smoothstep(-0.05, 0.75, e), un = 0.5*smoothstep(0.1, 0.7, e); vec3 A = gScat(w*4.6, 2.1, cov*0.95), B = A.x > 0.98 ? vec3(0.0) : gScat(mat2(0.8, 0.6, -0.6, 0.8)*w*5.3 + 7.7, 2.1, cov*0.9); c.rgb = vec3(0.27, 0.24, 0.14)*(0.8 + 0.4*gN(w*6.0)); a = un; if (B.x > 0.0){ c.rgb = mix(c.rgb, gLeafC(B.y)*0.86*(1.0 + 0.14*B.z), max(B.x, 1.0 - un)); a = max(a, B.x); } if (A.x > 0.0){ c.rgb = mix(c.rgb, gLeafC(A.y)*(1.0 + 0.14*A.z), A.x); a = max(a, A.x); } }   // Laub: einzelne Blätter, zum Rand hin immer weniger
    else if (t < 22.5){ float d2 = e; vec3 sky = mix(vec3(0.27, 0.32, 0.33), vec3(0.42, 0.47, 0.48), smoothstep(0.3, 0.8, gN(r*vec2(0.5, 1.3) + 2.0))); c.rgb = mix(vec3(0.17, 0.18, 0.17), sky, smoothstep(0.16, 0.42, d2)); c.rgb += 0.16*smoothstep(0.018, 0.0, abs(gN(w*0.7 + 30.0) - 0.62))*smoothstep(0.3, 0.5, d2); a = smoothstep(0.02, 0.16, d2)*0.9; }   // Pfütze mit nassem Rand
    else if (t < 23.5){ vec3 un = gCob(vec3(0.52, 0.49, 0.43), r, w, midF, fine); un = mix(un, vec3(0.36, 0.29, 0.2)*(0.8 + 0.4*gN(w*9.0)), smoothstep(0.45, 0.62, gF(w*0.7 + 9.0))); float rim = smoothstep(0.12, 0.17, e)*(1.0 - smoothstep(0.17, 0.3, e)); c.rgb = mix(un, vec3(0.2, 0.18, 0.15), rim*0.6); a = smoothstep(0.06, 0.2, e); }   // Schlagloch, darunter altes Pflaster
    else if (t < 24.5){ c.rgb = gGrass(vec3(0.37, 0.46, 0.27), w, px); a = smoothstep(0.1, 0.2, e + (gN(w*9.0) - 0.5)*0.24); }   // Gras kriecht über den Rand
    else if (t < 25.5){ vec2 v = gV(w*2.6 + 11.0); float h = gH(floor(w*0.35) + 9.0); vec3 fl = h < 0.3 ? vec3(0.93, 0.8, 0.34) : h < 0.58 ? vec3(0.93, 0.91, 0.83) : h < 0.8 ? vec3(0.82, 0.42, 0.32) : vec3(0.52, 0.62, 0.84); c.rgb = mix(vec3(0.33, 0.47, 0.22), vec3(0.5, 0.6, 0.27), gF(w*0.7)); c.rgb *= 0.86 + 0.3*gN(w*12.0); a = smoothstep(0.02, 0.5, e)*0.72; float dot1 = 1.0 - smoothstep(0.13, 0.17 + px, v.x); c.rgb = mix(c.rgb, fl, dot1); a = max(a*0.8, dot1*smoothstep(0.05, 0.2, e)); }   // Blumenwiese
    else if (t < 26.5){ vec2 v = gV(w*2.2); c.rgb = mix(vec3(0.22, 0.37, 0.2), vec3(0.33, 0.5, 0.25), smoothstep(0.1, 0.5, v.x))*(0.85 + 0.3*gN(w*7.0)); a = smoothstep(0.0, 0.4, e)*0.8; }   // Klee
    else if (t < 27.5){ vec2 q = vec2(r.x*7.0 + gN(w*0.6)*1.6, r.y*1.3); c.rgb = mix(vec3(0.66, 0.6, 0.33), vec3(0.8, 0.73, 0.45), gN(q)); c.rgb *= 0.78 + 0.4*gN(vec2(q.x*2.3, r.y*2.0)); a = smoothstep(0.0, 0.65, e)*0.6; }   // trockenes Gras
    else if (t < 28.5){ float cov = smoothstep(-0.05, 0.8, e), un = 0.72*smoothstep(0.0, 0.6, e + (gN(w*7.0) - 0.5)*0.35); vec3 A = gScat(w*3.4, 1.3, cov*0.6), B = A.x > 0.98 ? vec3(0.0) : gScat(w*8.5 + 3.3, 1.25, cov*0.95); c.rgb = mix(vec3(0.38, 0.33, 0.24), vec3(0.48, 0.42, 0.32), gN(w*3.0)); a = un; vec3 s1 = vec3(0.4, 0.39, 0.35), s2 = vec3(0.6, 0.57, 0.51); if (B.x > 0.0){ c.rgb = mix(c.rgb, mix(s1, s2, B.y)*(0.92 + 0.16*B.z), max(B.x, 1.0 - un)); a = max(a, B.x); } if (A.x > 0.0){ c.rgb = mix(c.rgb, mix(s1, s2, A.y)*(0.94 + 0.2*A.z), A.x); a = max(a, A.x); } }   // Kies: lose Steine auf Erde
    else if (t < 29.5){ float R = length(l); vec2 p = l*4.0; float gr = max(step(0.72, fract(p.x)), step(0.72, fract(p.y))); c.rgb = mix(vec3(0.27, 0.275, 0.28), vec3(0.42, 0.42, 0.41), gr); c.rgb = mix(c.rgb, vec3(0.13), smoothstep(0.02, 0.05, 0.06 - abs(R - 0.78))); c.rgb = mix(c.rgb, vec3(0.36, 0.3, 0.24), 0.45*gN(w*6.0)); c.rgb = mix(c.rgb, vec3(0.5, 0.5, 0.47), step(0.84, R)); a = 1.0 - smoothstep(0.96, 1.0, R); }   // Kanaldeckel
    else if (t < 30.5){ float bar = step(0.5, fract(l.x*4.0 + 0.25)), fr = step(0.86, max(abs(l.x), abs(l.y))); c.rgb = mix(vec3(0.06), vec3(0.36, 0.36, 0.35), max(bar, fr)); c.rgb = mix(c.rgb, vec3(0.38, 0.28, 0.18), 0.35*gN(w*7.0)); a = 1.0; }   // Gully
    else if (t < 31.5){ float v = abs(abs(l.y) - 0.8); a = (1.0 - smoothstep(0.1, 0.2, v))*(0.35 + 0.4*gN(vec2(l.x*9.0, l.y*3.0)))*smoothstep(1.0, 0.5, abs(l.x)); c.rgb = vec3(0.08); }   // Bremsspur
    else { float cov = smoothstep(-0.05, 0.7, e), un = 0.6*smoothstep(0.05, 0.6, e); vec3 A = gScat(w*3.6, 1.9, cov*0.85), B = A.x > 0.98 ? vec3(0.0) : gScat(w*7.0 + 5.1, 1.4, cov*0.9); c.rgb = vec3(0.36, 0.31, 0.25)*(0.8 + 0.4*gN(w*8.0)); a = un; if (B.x > 0.0){ c.rgb = mix(c.rgb, mix(vec3(0.44, 0.31, 0.25), vec3(0.5, 0.47, 0.41), B.y), max(B.x, 1.0 - un)); a = max(a, B.x); } if (A.x > 0.0){ c.rgb = mix(c.rgb, (A.y < 0.6 ? vec3(0.47, 0.31, 0.24) : vec3(0.5, 0.46, 0.4))*(1.0 + 0.12*A.z), A.x); a = max(a, A.x); } }   // Ziegelbruch
    c.a = a; return c; }
  vec4 gGround(vec4 c, float t, vec2 w, float ang){ float px = max(fwidth(w.x), fwidth(w.y)), fine = clamp(1.0 - px*7.0, 0.0, 1.0), midF = clamp(1.0 - px*2.4, 0.0, 1.0); vec2 r = vec2(w.x*cos(ang) + w.y*sin(ang), -w.x*sin(ang) + w.y*cos(ang)); vec3 moss = vec3(0.3, 0.38, 0.2);
    if (t < 0.5) c.rgb *= 0.9 + 0.2*gF(w*0.8);
    else if (t < 1.5){ float b = gFs(w*0.16), m = gFs(w*0.9); c.rgb *= 0.8 + 0.4*b; c.rgb *= 0.9 + 0.2*m; c.rgb *= 1.0 + fine*0.5*(gN(w*30.0) - 0.5); c.rgb += fine*0.09*step(0.87, gH(floor(w*22.0)));   // Körnung
      vec2 cell = floor(r/vec2(5.5, 3.4)), fp = fract(r/vec2(5.5, 3.4)); if (gH(cell) > 0.8){ vec2 lo = 0.12 + 0.3*vec2(gH(cell + 3.1), gH(cell + 5.7)), hi = 0.6 + 0.3*vec2(gH(cell + 8.3), gH(cell + 2.9)); float ins = step(lo.x, fp.x)*step(fp.x, hi.x)*step(lo.y, fp.y)*step(fp.y, hi.y); vec2 ed = min(fp - lo, hi - fp)*vec2(5.5, 3.4); vec2 e2 = max(ed, vec2(0.0)); float em = 1.4*e2.x*e2.y/(e2.x + e2.y + 0.01) + (gF(w*1.1 + 17.0) - 0.42)*0.55; ins *= smoothstep(0.0, 0.08, em); c.rgb *= 1.0 - ins*0.14; c.rgb *= 1.0 - ins*midF*0.2*(1.0 - smoothstep(0.03, 0.14, em)); }   // Flicken mit Teernaht
      float zone = smoothstep(0.42, 0.62, gF(w*0.07 + 21.0)); if (zone > 0.0){ vec2 cw = w + vec2(gF(w*0.7), gF(w*0.7 + 5.0))*2.6; float cr = gV(cw*0.24).y; float line = (1.0 - smoothstep(0.004, 0.02 + px*0.25, cr))*zone*midF; c.rgb = mix(c.rgb, vec3(0.1, 0.105, 0.1), line*0.85); if (cr < 0.075){ float mo = (1.0 - smoothstep(0.0, 0.075, cr))*zone*smoothstep(0.5, 0.68, gF(w*0.5 + 3.0)); c.rgb = mix(c.rgb, moss*(0.8 + 0.5*gN(w*13.0)), mo*0.85); } }   // Risse, aus denen Moos wächst
      float oil = smoothstep(0.76, 0.86, gFs(w*0.33 + 60.0)); c.rgb *= 1.0 - oil*0.35; }
    else if (t < 2.5){ vec2 q = r/vec2(0.72, 0.48); q.x += 0.5*mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q); float h = gH(id), e = min(min(f.x, 1.0 - f.x)*0.72, min(f.y, 1.0 - f.y)*0.48), jo = (1.0 - smoothstep(0.012, 0.03 + px*0.5, e))*midF; c.rgb *= 0.84 + 0.26*h*midF + 0.13*(1.0 - midF); c.rgb *= 0.88 + 0.24*gF(w*0.3); c.rgb *= 1.0 + fine*0.24*(gN(w*24.0) - 0.5); c.rgb = mix(c.rgb, mix(vec3(0.24, 0.235, 0.21), moss, smoothstep(0.42, 0.6, gF(w*0.24 + 8.0))), jo*0.8);
      float brk = step(0.93, gH(id + 7.7))*midF; c.rgb = mix(c.rgb, mix(vec3(0.3, 0.25, 0.18), moss, gN(w*6.0)), brk*0.8); float ck = step(0.86, gH(id + 2.2))*(1.0 - smoothstep(0.01, 0.03, abs(f.x - 0.3 - 0.4*gN(vec2(f.y*3.0, h*50.0)))))*fine; c.rgb *= 1.0 - ck*0.5; }   // Platten, manche fehlen oder sind gesprungen
    else if (t < 3.5){ float k = abs(fract(r.x) - 0.5); c.rgb *= 0.86 + 0.22*gH(vec2(floor(r.x), floor(r.y*0.2))); c.rgb *= 1.0 - 0.45*midF*smoothstep(0.47, 0.49, k); c.rgb *= 0.9 + 0.2*gF(w*1.4); }
    else if (t < 4.5){ c.rgb *= 0.8 + 0.4*gF(w*0.5); vec2 v = gV(w*5.5); c.rgb *= 1.0 + fine*(0.5*(gH(floor(w*5.5)) - 0.5) - 0.35*smoothstep(0.3, 0.55, v.x)); c.rgb = mix(c.rgb, moss*1.2, smoothstep(0.62, 0.78, gF(w*0.37 + 14.0))*0.6); }
    else if (t < 5.5) c.rgb = gGrass(mix(c.rgb, vec3(0.4, 0.53, 0.31), 0.45), w, px);
    else if (t < 6.5){ float wear = gF(w*1.6)*0.6 + gN(w*9.0)*0.4; c.a *= smoothstep(0.24, 0.5, wear)*(0.82 + 0.18*gN(w*0.4)); }
    else if (t > 7.5 && t < 8.5){ vec2 q = r/vec2(4.2, 3.1), id = floor(q), f = fract(q); float h = gH(id), e = min(min(f.x, 1.0 - f.x)*4.2, min(f.y, 1.0 - f.y)*3.1), jo = 1.0 - smoothstep(0.03, 0.06 + px*0.6, e); c.rgb *= 0.8 + 0.32*h; c.rgb *= 0.8 + 0.4*gF(w*0.4); c.rgb *= 1.0 + fine*0.22*(gN(w*20.0) - 0.5); c.rgb *= 1.0 - 0.22*smoothstep(0.55, 0.75, gN(vec2(r.x*0.5, r.y*3.0))); vec3 js = mix(vec3(0.2, 0.2, 0.18), vec3(0.33, 0.43, 0.2), smoothstep(0.4, 0.6, gF(w*0.33 + 2.0))); c.rgb = mix(c.rgb, js, jo*midF*0.9);
      if (h > 0.66){ vec2 cw = w + vec2(gF(w*0.7), gF(w*0.7 + 5.0))*2.2; float cr = gV(cw*0.36).y; c.rgb = mix(c.rgb, js*0.8, (1.0 - smoothstep(0.004, 0.02 + px*0.25, cr))*midF*0.8); } }   // Betonplatten
    else if (t > 8.5 && t < 9.5){ vec2 q = r*4.6; float row = floor(q.y), k = mod(floor(q.x) + row, 4.0); vec2 f = fract(q); bool ho = k < 2.0; vec2 id = ho ? vec2(floor(q.x) - k, row) : vec2(floor(q.x), row - (k - 2.0) + 77.0); float e = ho ? min(min(f.y, 1.0 - f.y), k < 1.0 ? f.x : 1.0 - f.x) : min(min(f.x, 1.0 - f.x), k < 3.0 ? 1.0 - f.y : f.y); float h = gH(id); c.rgb *= mix(vec3(1.0), mix(vec3(0.78, 0.74, 0.74), vec3(1.18, 1.1, 1.02), h), midF)*(0.8 + 0.4*gF(w*0.35)); c.rgb = mix(c.rgb, mix(vec3(0.3, 0.27, 0.22), moss, smoothstep(0.45, 0.62, gF(w*0.3 + 6.0))), (1.0 - smoothstep(0.05, 0.13, e))*0.75*midF); c.rgb *= 1.0 + fine*0.2*(gN(w*26.0) - 0.5); }   // Klinker
    else if (t > 9.5 && t < 10.5){ vec2 q = r/2.4; q.y += 0.5*mod(floor(q.x), 2.0); vec2 f = fract(q); float ra = length(vec2(f.x - 0.5, f.y + 0.1))*8.5, an = atan(f.x - 0.5, f.y + 0.1)*(2.0 + floor(ra))*1.3; vec2 id = vec2(floor(ra), floor(an)) + floor(q)*17.0, ff = abs(vec2(fract(ra), fract(an)) - 0.5); float h = gH(id), d = max(ff.x, ff.y); c.rgb *= mix(vec3(1.0), mix(vec3(0.74, 0.76, 0.8), vec3(1.16, 1.1, 1.0), h), midF)*(0.82 + 0.34*gF(w*0.25)); c.rgb = mix(c.rgb, mix(vec3(0.3, 0.29, 0.26), moss, smoothstep(0.5, 0.66, gF(w*0.3 + 1.0))), smoothstep(0.38, 0.48, d)*0.7*midF); }   // Kleinpflaster im Segmentbogen
    else if (t > 11.5){ c.rgb *= 0.84 + 0.3*gF(w*0.45); c.rgb *= 1.0 + 0.07*(gN(vec2(r.x*1.1 + 2.0*gN(w*0.5), r.y*5.0)) - 0.5) + fine*0.22*(gN(w*26.0) - 0.5); vec3 A = gScat(w*3.1, 1.3, 0.16 + 0.3*smoothstep(0.5, 0.7, gN(w*0.5 + 9.0))); c.rgb = mix(c.rgb, mix(vec3(0.46, 0.43, 0.37), vec3(0.68, 0.64, 0.55), A.y)*(0.94 + 0.16*A.z), A.x*midF*0.9); }   // Ufersand mit einzelnen Kieseln
    else if (t > 10.5){ c.rgb *= 0.78 + 0.44*gF(w*0.4); float rut = gF(vec2(r.x*0.25, r.y*1.9)); c.rgb *= 0.86 + 0.28*rut; vec2 v = gV(w*3.4); c.rgb = mix(c.rgb, vec3(0.62, 0.58, 0.5)*(0.7 + 0.5*gH(floor(w*3.4))), step(v.x, 0.17)*midF*0.8); float gk = smoothstep(0.58, 0.7, gF(w*0.55 + 31.0)); if (gk > 0.0) c.rgb = mix(c.rgb, gGrass(vec3(0.42, 0.54, 0.27), w, px), gk*0.85); c.rgb *= 1.0 + fine*0.25*(gN(w*22.0) - 0.5); }   // Feldweg
    else { vec2 q = r*vec2(5.2, 5.2); q.x += 0.5*mod(floor(q.y), 2.0) + 0.16*gN(w*3.0); vec2 id = floor(q), f = fract(q) - 0.5; float d = max(abs(f.x), abs(f.y)*1.05), h = gH(id); c.rgb *= 0.86 + 0.26*gF(w*0.22); c.rgb *= mix(1.0, 0.72 + 0.52*h, midF); c.rgb = mix(c.rgb, mix(vec3(0.2, 0.19, 0.17), moss*0.9, smoothstep(0.45, 0.62, gF(w*0.3 + 4.0))), smoothstep(0.37, 0.48, d)*0.75*midF); c.rgb *= 1.0 + fine*0.22*(0.35 - length(f)); }
    return c; }`;
const DECAL_M = new THREE.MeshLambertMaterial({color:0xb4b4b4, vertexColors:true, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1});
DECAL_M.onBeforeCompile = sh => { Object.assign(sh.uniforms, RU); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; attribute vec2 aL; attribute vec3 aE; varying vec3 vE; varying vec2 vL; varying vec2 vT; varying vec2 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix*vec4(transformed, 1.0)).xz; vT = aT; vL = aL; vE = aE;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; varying vec2 vL; varying vec2 vT; varying vec2 vG; uniform float uT, uRO; uniform sampler2D uRefl; uniform mat4 uTM; uniform vec3 uSky; float gWet = 0.0;' + GND_GLSL).replace('#include <color_fragment>', '#include <color_fragment>\n{ float gt = floor(vT.x + 0.5); if (gt > 19.5) diffuseColor = gPatch(diffuseColor, gt, vG, vT.y, vL, max(fwidth(vG.x), fwidth(vG.y))); else { float gpx = max(fwidth(vG.x), fwidth(vG.y)), ga = vE.z > 0.5 ? gEdge(vG, vL, vE, gt, gpx) : 1.0; if (ga > 0.004) diffuseColor = gGround(diffuseColor, gt, vG, vT.y); diffuseColor.a *= ga; } if (diffuseColor.a < 0.004) discard; }' + (GFX < 2 ? '' : `
{ float gt = floor(vT.x + 0.5); mBump = 0.05; mRough = gt < 0.5 ? 0.9 : gt < 1.5 ? 0.62 + 0.3*gN(vG*3.0) : gt < 2.5 ? 0.66 : gt < 4.5 ? 0.85 : gt < 5.5 ? 0.92 : gt < 6.5 ? 0.6 : gt < 7.5 ? 0.46 + 0.3*gN(vG*2.0) : gt < 11.5 ? 0.62 : gt > 21.5 && gt < 22.5 ? 0.12 : gt > 28.5 && gt < 30.5 ? 0.35 : 0.9; if (gt > 6.5 && gt < 7.5) mBump = 0.085; if (gt > 21.5 && gt < 22.5){ mBump = 0.004; float e = 1.0 - length(vL) + (gF(vG*0.9 + 3.0) - 0.5)*0.85; gWet = smoothstep(0.12, 0.34, e); vec2 rp = vec2(gN(vG*2.2 + uT*0.5), gN(vG*2.2 + 9.0 - uT*0.4)) - 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.14, 0.13), gWet); vec4 q = uTM*vec4(vG.x, 0.06, vG.y, 1.0); gRef = mix(uSky*0.8, texture2D(uRefl, clamp(q.xy/q.w + rp*0.02, 0.002, 0.998)).rgb, uRO); gRef = gRef/(1.0 + 1.5*max(gRef.r, max(gRef.g, gRef.b)));  } }`)).replace('#include <output_fragment>', GFX < 2 ? '#include <output_fragment>' : 'outgoingLight = mix(outgoingLight, gRef + outgoingLight*0.35, gWet*0.55);\n#include <output_fragment>').replace('float gWet = 0.0;', 'float gWet = 0.0; vec3 gRef = vec3(0.0);'); };
const grassShade = m => { m.onBeforeCompile = sh => { sh.uniforms.uNz = RU.uNz; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix*vec4(transformed, 1.0)).xz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;' + GND_GLSL).replace('#include <map_fragment>', '#include <map_fragment>\n{ float gr = smoothstep(0.02, 0.1, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)*0.94); vec3 gg = gGrass(diffuseColor.rgb, vG, max(fwidth(vG.x), fwidth(vG.y))); float rk = gr < 1.0 ? 0.82 + 0.36*gF(vG*0.7) : 1.0; diffuseColor.rgb = mix(diffuseColor.rgb*rk, gg, gr); }' + (GFX < 2 ? '' : '\nmBump = 0.05; mRough = 0.92;')); }; m.customProgramCacheKey = () => 'gras'; return m; };
const OP_T = {'#c9b98a':12, '#6aa0c0':12, '#3f7fb8':12, '#4e5054':1, '#5f5e59':1, '#7e766a':7, '#8c8a82':8, '#8a6656':9, '#987060':9, '#a39d90':10, '#a89c88':7, '#a0937e':10, '#d8cdb4':10, '#9aa478':5, '#8fae5c':5, '#b89a68':11, '#c4b28a':11, '#c8bc9a':11, '#b0a890':11, '#9a958a':8, '#a8c070':5, '#55565a':1, '#6a6a68':1, '#74767a':1, '#66656a':1, '#b4afa4':2, '#9a978c':2, '#8a887e':2, '#b8b0a0':7, '#a8a49a':2, '#d0ccc2':3, '#7aa05a':5, '#8a9a62':5, '#86907a':5, '#7a9a5a':5, '#6a7a5a':5, '#6f8a55':5, '#5f8f4a':5};
const opType = o => o.c === '#8a877e' ? (o.k === 'p' ? 7 : 4) : OP_T[o.c] || (/^rgb/.test(o.c || '') ? (/^rgba\((96|30|90)/.test(o.c) ? 0 : 6) : 4);
// Naturbeläge (Wege, Plätze, Wiesen, Ufer) bekommen einen unregelmäßigen Rand; Stadtstraßen mit Bordstein bleiben gerade
const SOFT = new Set(['#8a877e', '#66656a', '#b89a68', '#c4b28a', '#c8bc9a', '#b0a890', '#9aa478', '#8fae5c', '#a8c070', '#d8cdb4', '#a89c88', '#a0937e', '#7aa05a']);
// Was eine spätere, deckende Fläche (Asphalt über Gehweg …) ganz verdeckt, wird herausgeschnitten: sonst rechnet die Grafikkarte in Städten bis zu 15 Schichten je Bildpunkt
const polyArea = q => { let a = 0; for (let i = 0; i < q.length; i++){ const A = q[i], B = q[(i + 1) % q.length]; a += A[0]*B[1] - B[0]*A[1]; } return a/2; };
const isConvex = q => { let s = 0; for (let i = 0; i < q.length; i++){ const a = q[i], b = q[(i + 1) % q.length], c = q[(i + 2) % q.length], k = (b[0] - a[0])*(c[1] - b[1]) - (b[1] - a[1])*(c[0] - b[0]); if (Math.abs(k) < 1e-6) continue; if (s && Math.sign(k) !== s) return false; s = Math.sign(k); } return s !== 0; };
// Kanten als Halbebenen, 3 cm nach innen gerückt, damit an den Nähten kein Spalt aufblitzt
const cutEdges = q => { const s = Math.sign(polyArea(q)), E = []; for (let i = 0; i < q.length; i++){ const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1e-4) continue; const nx = -dz/l*s, nz = dx/l*s; E.push([nx, nz, nx*a[0] + nz*a[1] + 0.03]); } return E; };
const halfCut = (q, [nx, nz, d], sg) => { const O = []; for (let i = 0; i < q.length; i++){ const a = q[i], b = q[(i + 1) % q.length], da = (nx*a[0] + nz*a[1] - d)*sg, db = (nx*b[0] + nz*b[1] - d)*sg; if (da >= 0) O.push(a); if ((da >= 0) !== (db >= 0)){ const t = da/(da - db); O.push([a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t]); } } return O; };
const polyBB = q => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of q){ a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const bbHit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function hideCovered(q, covers){ let parts = [q]; const bb = polyBB(q);
  for (const cv of covers){ if (!bbHit(bb, cv.bb)) continue; const next = [];
    for (const p of parts){ if (!bbHit(polyBB(p), cv.bb)){ next.push(p); continue; } let rest = p; const out = []; for (const e of cv.E){ const o = halfCut(rest, e, -1); if (o.length > 2 && Math.abs(polyArea(o)) > 1e-4) out.push(o); rest = halfCut(rest, e, 1); if (rest.length < 3) break; }
      if (rest.length < 3 || Math.abs(polyArea(rest)) < 0.5) next.push(p); else next.push(...out); }   // nichts Nennenswertes verdeckt: ganz lassen
    if (next.length > 60) break; parts = next; if (!parts.length) break; }
  return parts; }
function groundDecals(x0, z0, size){ const x1 = x0 + size, z1 = z0 + size, P = [], C = [], N = [], U = [], Lc = [], Ed = [], items = [];
  for (const o of opsIn(x0, z0, x1, z1)){ let pts; const butt = o.k === 'l' && (o.cap || 'round') === 'butt', soft = o.k !== 'p' && o.k !== 'm' && SOFT.has(o.c) && (o.r || o.w/2) > 0.8, ext = soft ? (o.k === 'c' && o.r > 5 ? 2 : 1) : 0;
    if (o.k === 'l'){ const dx = o.x2 - o.x1, dz = o.z2 - o.z1, L = Math.hypot(dx, dz) || 1e-6, w = o.w/2 + ext, a = Math.atan2(dz, dx), nx = -dz/L*w, nz = dx/L*w; if ((o.cap || 'round') === 'butt') pts = [[o.x1 + nx, o.z1 + nz], [o.x2 + nx, o.z2 + nz], [o.x2 - nx, o.z2 - nz], [o.x1 - nx, o.z1 - nz]];
      else { pts = []; const n = w > 2 ? 14 : 7; for (let i = 0; i <= n; i++){ const t = a + Math.PI/2 - i/n*Math.PI; pts.push([o.x2 + Math.cos(t)*w, o.z2 + Math.sin(t)*w]); } for (let i = 0; i <= n; i++){ const t = a - Math.PI/2 - i/n*Math.PI; pts.push([o.x1 + Math.cos(t)*w, o.z1 + Math.sin(t)*w]); } } }
    else if (o.k === 'c' || o.k === 'm'){ const n = o.r > 3 ? 36 : 14; pts = Array.from({length:n}, (_, i) => [o.x + Math.cos(i/n*6.28319)*(o.r + ext), o.z + Math.sin(i/n*6.28319)*(o.r + ext)]); } else pts = o.pts;
    const q = clipRect(pts, x0, z0, x1, z1); if (q.length < 3) continue; const cx = isConvex(q), op = cx && !soft && opType(o) !== 6 && opCol(o.c || '#7d776c')[3] === 1 && Math.abs(polyArea(q)) > 4; items.push({o, q, butt, soft, cx, cover:op ? {bb:polyBB(q), E:cutEdges(q)} : null}); }
  items.forEach((it, n) => { const {o, q:q0, butt, soft} = it, covers = []; if (it.cx) for (let k = items.length - 1; k > n; k--) if (items[k].cover) covers.push(items[k].cover);
    const c = opCol(o.c === '#6aa0c0' || o.c === '#3f7fb8' ? '#8f8262' : o.c || '#7d776c'), ty = opType(o), an = o.k === 'l' ? Math.atan2(o.z2 - o.z1, o.x2 - o.x1) : o.k === 'p' ? Math.atan2(o.pts[1][1] - o.pts[0][1], o.pts[1][0] - o.pts[0][0]) : 0;
    const mx = o.k === 'l' ? (o.x1 + o.x2)/2 : o.x, mz = o.k === 'l' ? (o.z1 + o.z2)/2 : o.z, ca = Math.cos(an), sa = Math.sin(an), eL = o.k === 'l' ? Math.hypot(o.x2 - o.x1, o.z2 - o.z1)/2 : 0, eW = o.k === 'l' ? o.w/2 : o.r;
    for (const q of covers.length ? hideCovered(q0, covers) : [q0]){ const ar = polyArea(q); for (let i = 1; i < q.length - 1; i++) for (const v of ar < 0 ? [q[0], q[i], q[i + 1]] : [q[0], q[i + 1], q[i]]){ P.push(v[0], 0.006, v[1]); N.push(0, 1, 0); C.push(...c); U.push(ty, an); if (soft){ const ux = v[0] - mx, uz = v[1] - mz; Lc.push(ux*ca + uz*sa, -ux*sa + uz*ca); Ed.push(eL, eW, butt ? 2 : 1); } else { Lc.push(0, 0); Ed.push(0, 0, 0); } } }
    if (o.k === 'p' && (o.c === '#c9b98a' || o.c === '#6aa0c0')){ const n = o.pts.length; let gx = 0, gz = 0; for (const p of o.pts){ gx += p[0]/n; gz += p[1]/n; } const out = p => { const x = p[0] - gx, z = p[1] - gz, l = Math.hypot(x, z) || 1; return [p[0] + x/l*1.6, p[1] + z/l*1.6]; };   // Ufersand läuft ins Gras aus
      for (let i = 0; i < n; i++){ const A = o.pts[i], B = o.pts[(i + 1) % n], ex = B[0] - A[0], ez = B[1] - A[1], el = Math.hypot(ex, ez) || 1, A2 = out(A), sg = (A2[0] - A[0])*ez - (A2[1] - A[1])*ex > 0 ? 1 : -1, r = clipRect([A, B, out(B), A2], x0, z0, x1, z1); if (r.length < 3) continue; let a2 = 0; for (let k = 0; k < r.length; k++){ const a = r[k], b = r[(k + 1) % r.length]; a2 += a[0]*b[1] - b[0]*a[1]; }
        for (let k = 1; k < r.length - 1; k++) for (const v of a2 < 0 ? [r[0], r[k], r[k + 1]] : [r[0], r[k + 1], r[k]]){ P.push(v[0], 0.006, v[1]); N.push(0, 1, 0); C.push(...c); U.push(ty, an); Lc.push(-sg*((v[0] - A[0])*ez - (v[1] - A[1])*ex)/el, 0); Ed.push(0, 2, 3); } } } });
  if (typeof groundPatches === 'function') for (const [x, z, a, b, rot, ty] of groundPatches(x0, z0, size)){ const co = Math.cos(rot), si = Math.sin(rot), v = [[-1, -1], [-1, 1], [1, 1], [1, -1]]; for (const i of [0, 1, 2, 0, 2, 3]){ const [u, w] = v[i]; P.push(x + u*a*co - w*b*si, 0.008, z + u*a*si + w*b*co); N.push(0, 1, 0); C.push(1, 1, 1, 1); U.push(ty, rot); Lc.push(u, w); Ed.push(0, 0, 0); } }   // Pfützen, Laub, Schlaglöcher …
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aL', new THREE.Float32BufferAttribute(Lc, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(Ed, 3)); g.userData.own = true; const m = new THREE.Mesh(g, DECAL_M); m.layers.set(1); m.receiveShadow = true; m.renderOrder = -5; return m; }
const rangeT = (x,z) => { let best = 9; for (const R of RANGES) best = Math.min(best, Math.hypot((x-R.x)/(R.rx+40), (z-R.z)/(R.rz+40))); return best; };
function baseColor(x, z){
  const edge = HALF - Math.max(Math.abs(x), Math.abs(z));
  if (edge < HALF-EDGE+2) return [44,70,48];
  const [f, , TT] = forest(x,z), n = vnoise(x+90,z-40,22);
  let r = 100 + n*24, g = 136 + n*24, b = 78 + n*12;
  if (f === 1){ r -= 18; g -= 14; b -= 6; }
  if (f === 2){ r = 42 + n*10; g = 74 + n*12; b = 54; }
  if (TT){ r = 58 + n*14; g = 98 + n*16; b = 52; }
  if (inHoch(x,z)){ r = 52 + n*12; g = 84 + n*14; b = 44; }
  const h = groundH(x,z);
  if (h > 3){ const m = sm01(3, 18, h); r += (128-r)*m; g += (120-g)*m; b += (104-b)*m; const dk = vnoise(x, z, 9)*14; r -= dk*m; g -= dk*m; b -= dk*m; }
  if (h > 40){ const m = sm01(40, 52, h); r += (242-r)*m; g += (246-g)*m; b += (252-b)*m; }
  if (typeof redZone === 'function'){ const rz = redZone(x, z); if (rz > 0){ r += (124-r)*rz*0.5; g += (108-g)*rz*0.5; b += (142-b)*rz*0.5; } }
  return [r,g,b];
}
// Übersichtskarte (für Karte und Minimap)
const MAPPX = 2048, PXM = MAPPX/(HALF*2);
const mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = MAPPX;
const toPx = v => (v + HALF) * PXM;
function paintOverview(){
  const S = 512, small = document.createElement('canvas'); small.width = small.height = S;
  const sc = small.getContext('2d'), img = sc.createImageData(S,S);
  for (let j=0;j<S;j++) for (let i=0;i<S;i++){ const [r,g,b] = baseColor((i+0.5)/S*HALF*2 - HALF, (j+0.5)/S*HALF*2 - HALF), o = (j*S+i)*4; img.data[o] = r; img.data[o+1] = g; img.data[o+2] = b; img.data[o+3] = 255; }
  sc.putImageData(img,0,0);
  const c = mapCanvas.getContext('2d'); c.imageSmoothingEnabled = true; c.drawImage(small, 0, 0, MAPPX, MAPPX);
  paintOps(c, -HALF, -HALF, HALF*2, MAPPX, 1.2);
}
// Straßen, Seen, Berge als Vektoren
const roadIn = [];
for (let [x1,z1,x2,z2] of roadPath){ // Landstraßen nur außerhalb der Orte malen – innen gibt es eigene Gassen
  for (const t of TOWNS){ const clip = (ax, az, bx, bz) => { const d = Math.hypot(bx-ax, bz-az) || 1; return [t.x + (bx-ax)/d*(t.r + 1), t.z + (bz-az)/d*(t.r + 1)]; };
    if (Math.hypot(x1-t.x, z1-t.z) < 1) [x1, z1] = clip(t.x, t.z, x2, z2); if (Math.hypot(x2-t.x, z2-t.z) < 1) [x2, z2] = clip(t.x, t.z, x1, z1); }
  opLine(x1,z1,x2,z2,7,'#8a877e'); roadIn.push([x1,z1,x2,z2]); }
for (const s of roadIn) opLine(...s, 5, '#66656a');   // erst alle Ränder, dann alle Fahrbahnen: so liegt kein runder Rand mehr quer auf der Straße
const canopyMat = new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true, transparent:true, opacity:1});
const cloudSea = new THREE.Mesh(new THREE.RingGeometry(HALF-2, HALF+260, 4, 1, Math.PI/4), new THREE.MeshLambertMaterial({color:0x2c4630}));
cloudSea.rotation.x = -Math.PI/2; cloudSea.position.y = 0.6; cloudSea.scale.set(Math.SQRT2, Math.SQRT2, 1); world.add(cloudSea);
let borderPuffs = null;   // Wolkenbällchen am Kartenrand (in Zwischensequenzen ausgeblendet)
{
  const geo = new THREE.IcosahedronGeometry(1,0), m = new THREE.MeshLambertMaterial({color:0x2f5a34, flatShading:true}), pos = [];
  for (let t=-HALF-30;t<=HALF+30;t+=12) for (const row of [0,1]){
    const o = HALF + 8 + row*12 + srand(-3,3);
    pos.push([t+srand(-4,4), o], [t+srand(-4,4), -o], [o, t+srand(-4,4)], [-o, t+srand(-4,4)]);
  }
  const inst = new THREE.InstancedMesh(geo, m, pos.length), mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  pos.forEach(([x,z],i) => { const s = srand(5,10); q.setFromEuler(new THREE.Euler(srand(0,3),srand(0,3),0)); mx.compose(new THREE.Vector3(x, srand(2,5), z), q, new THREE.Vector3(s*0.8, s*1.1, s*0.8)); inst.setMatrixAt(i,mx); });
  inst.frustumCulled = false; world.add(inst); borderPuffs = inst;
}

// ============================================================ Stücke (werden rund um die Figur nachgeladen)
const CH = 80, NCH = (HALF*2)/CH;
const chunks = new Map();
const VEG = {
  trunk:cyl(0.18,0.28,1.4,5), cones:[0,1,2].map(l => new THREE.ConeGeometry(1.3-l*0.32,1.3,6)), rock:sph(0.8,5,3), flower:sph(0.09,4,2), bush:new THREE.IcosahedronGeometry(0.7,0), tuft:new THREE.ConeGeometry(0.12,0.45,3), tallTrunk:cyl(0.32,0.5,1,7), crown:new THREE.IcosahedronGeometry(1,0), log:cyl(0.28,0.3,1,7), stump:cyl(0.35,0.45,0.5,7), berry:sph(0.07,4,3), birchTrunk:cyl(0.16,0.22,1,6), stem:cyl(0.045,0.06,0.26,5), cap:new THREE.SphereGeometry(0.15,7,3,0,Math.PI*2,0,Math.PI/2), fern:new THREE.ConeGeometry(0.4,0.45,5), pebble:new THREE.DodecahedronGeometry(0.14,0), speck:new THREE.OctahedronGeometry(0.5,0), glow:new THREE.MeshLambertMaterial({color:0xffffff, emissive:0x222222, flatShading:true}),
  white:new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true}), trunkM:mat(0x735031),
};
const DARK = [0x2a5240,0x315b44,0x264838], LIGHT = [0x4c7d4c,0x5b8c55,0x6b9962,0x477549], FLOW = [0xe2cf7a,0xd8a08c,0x8fa9c4,0xf0ead8];
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildChunk(ci, cj){
  const x0 = -HALF + ci*CH, z0 = -HALF + cj*CH, cx = x0 + CH/2, cz = z0 + CH/2, R = (a,b) => a + rnd()*(b-a), rnd = mulberry(ci*7919 + cj*104729 + 13);
  const c = {ci, cj, cx, cz, group:new THREE.Group(), keys:[]};
  // Boden mit eigener Textur
  const hillyC = RANGES.some(R2 => Math.abs(cx-R2.x) < R2.rx + CH && Math.abs(cz-R2.z) < R2.rz + CH);
  const cv = document.createElement('canvas'); const CS2 = hillyC && opsIn(x0, z0, x0 + CH, z0 + CH).length ? 1024 : 256; cv.width = cv.height = CS2; const g = cv.getContext('2d'); g.scale(CS2/256, CS2/256);
  const N = 20, sm = document.createElement('canvas'); sm.width = sm.height = N; const sg = sm.getContext('2d'), img = sg.createImageData(N,N);
  for (let j=0;j<N;j++) for (let i=0;i<N;i++){ const [r,gg,b] = baseColor(x0 + (i+0.5)/N*CH, z0 + (j+0.5)/N*CH), o = (j*N+i)*4; img.data[o] = r; img.data[o+1] = gg; img.data[o+2] = b; img.data[o+3] = 255; }
  sg.putImageData(img,0,0); g.imageSmoothingEnabled = true; g.drawImage(sm, -256/N/2, -256/N/2, 256 + 256/N, 256 + 256/N);
  for (let k=0;k<70;k++){ const bx = rnd()*256, bz = rnd()*256; if (groundH(x0 + bx/256*CH, z0 + bz/256*CH) > 2) continue; const cl = `${rnd()<0.5?40:150},${rnd()<0.5?90:170},30,`, al = 0.04 + rnd()*0.05, cr = (4 + rnd()*14)*1.35, gd = g.createRadialGradient(bx, bz, 0, bx, bz, cr); gd.addColorStop(0, `rgba(${cl}${al*1.3})`); gd.addColorStop(0.5, `rgba(${cl}${al*0.8})`); gd.addColorStop(1, `rgba(${cl}0)`); g.fillStyle = gd; g.fillRect(bx - cr, bz - cr, cr*2, cr*2); }
  if (hillyC) for (let k=0;k<160;k++){ const bx = rnd()*256, bz = rnd()*256; g.fillStyle = `rgba(${rnd()<0.5?60:230},${rnd()<0.5?60:230},${rnd()<0.5?60:235},${0.05 + rnd()*0.07})`; g.fillRect(bx, bz, 2 + rnd()*6, 1 + rnd()*3); }
  if (hillyC) paintOps(g, x0, z0, CH, 256); else { const dm = groundDecals(x0, z0, CH); if (dm) c.group.add(dm); }
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  c.tex = tex;
  const hilly = RANGES.some(R2 => Math.abs(cx-R2.x) < R2.rx + CH && Math.abs(cz-R2.z) < R2.rz + CH);
  const pg = new THREE.PlaneGeometry(CH, CH, hilly ? 32 : 1, hilly ? 32 : 1); pg.rotateX(-Math.PI/2);
  if (hilly){ const pa = pg.attributes.position; for (let i=0;i<pa.count;i++) pa.setY(i, terrH(cx + pa.getX(i), cz + pa.getZ(i))); pg.computeVertexNormals(); }
  const gm = new THREE.Mesh(pg, grassShade(new THREE.MeshLambertMaterial({map:tex, color:0xb4b4b4})));
  if (typeof groundClutter === 'function') groundClutter(c, x0, z0);
  gm.position.set(cx, 0, cz); if (!hilly) gm.layers.set(1); gm.receiveShadow = true; gm.renderOrder = 1; c.group.add(gm);   // Boden zuletzt: was unter Bäumen und Häusern liegt, wird gar nicht erst berechnet
  // Lokale Listen für schnelle Prüfungen
  const near = (o, r) => Math.abs(o.x-cx) < CH/2 + r && Math.abs(o.z-cz) < CH/2 + r;
  const lt = TOWNS.filter(t => near(t, t.r + 14)), ll = LAKES.filter(l => near(l, l.r*1.4 + 6)), lm = [], lr = roadPath.filter(s => Math.min(s[0],s[2]) < x0+CH+6 && Math.max(s[0],s[2]) > x0-6 && Math.min(s[1],s[3]) < z0+CH+6 && Math.max(s[1],s[3]) > z0-6), lc = CAVES.filter(cv2 => near(cv2, 20));
  const blk = (x,z) => lt.some(t => Math.hypot(x-t.x,z-t.z) < t.r+12) || ll.some(l => lakeNear(l, x, z, 4)) || lm.some(m => Math.hypot(x-m.x,z-m.z) < m.r+3) || lr.some(s => segDist(x,z,s) < 5) || lc.some(v => Math.hypot(x-v.x,z-v.z) < 16);
  const inMt = (x,z,p) => lm.some(m => Math.hypot(x-m.x,z-m.z) < m.r+p), inTw = (x,z,p) => lt.some(t => Math.hypot(x-t.x,z-t.z) < t.r+p);
  const trees = [], rocks = [], flowers = [], bushes = [], tufts = [], mush = [], ferns = [], pebbles = [], tall = [], logs = [], stumps = [], berries = [], birches = [];
  const addT = (x, z, r, t, i, y, extra) => { const k = gkey(Math.floor(x/GRID), Math.floor(z/GRID)); let l = tgrid.get(k); if (!l){ tgrid.set(k, l = []); c.keys.push(k); } l.push({x,z,r,t,i,c,y,...extra}); };
  const dep = (x,z) => isDepl(x,z);
  const g0 = TOWNS[0];
  const ruinNear = RUINS.filter(q => q.x > x0 - 30 && q.x < x0 + CH + 30 && q.z > z0 - 30 && q.z < z0 + CH + 30);   // Platz für Ruinen der alten Welt
  for (let z=z0+1.85; z<z0+CH; z+=3.7) for (let x=x0+1.85; x<x0+CH; x+=3.7){
    const px = x + R(-1.4,1.4), pz = z + R(-1.4,1.4);
    if (ruinNear.length && ruinNear.some(q => Math.hypot(q.x - px, q.z - pz) < 15*q.size + 4)) continue;
    if (Math.abs(px) > HALF-2 || Math.abs(pz) > HALF-2) continue;
    const [f, p, TT, HW] = forest(px,pz), roll = rnd();
    if (blk(px,pz)) continue;
    { const ob = typeof oldBlockAt === 'function' ? oldBlockAt(px, pz) : 0; if (ob) continue; }
    const hh = hilly ? terrH(px,pz) : 0, hlo = hilly ? Math.min(hh, terrH(px+0.4,pz), terrH(px-0.4,pz), terrH(px,pz+0.4), terrH(px,pz-0.4)) : 0;
    if (hh > 36){ if (roll < 0.035 && !dep(px,pz)){ const s = R(0.9,1.8), ore = rnd() < 0.45; rocks.push([px,pz,s,hlo,ore]); addT(px,pz,0.85*s,ore ? 'ore' : 'rock',rocks.length-1,hlo,{h:hh,s}); } continue; }
    if (hh > 6 && roll < 0.05){ if (dep(px,pz)) continue; const s = R(0.8,2.2), ore = rnd() < 0.3; rocks.push([px,pz,s,hlo,ore]); addT(px,pz,0.9,ore ? 'ore' : 'rock',rocks.length-1,hlo,{h:hh,s}); continue; }
    if (Math.hypot(px-g0.x, pz-g0.z) < 60 && roll < 0.6) continue;
    if (HW && hh < 4){ // Hochwald: wenige, aber riesige Bäume; darunter Farne, Moos, umgestürzte Stämme
      if (roll < p){ const s = R(0.9,1.3), th = R(8,11)*s; tall.push([px,pz,s,th,hlo]); addT(px,pz,0.55*s,null,0,hlo); }
      else if (roll < p + 0.02){ const a = R(0,3.14), L = R(3,5.5); logs.push([px,pz,a,L,hlo]); for (let k2=-1;k2<=1;k2++) addT(px + Math.cos(a)*k2*L*0.33, pz - Math.sin(a)*k2*L*0.33, 0.35, null, 0, hlo); }
      else if (roll < p + 0.035) stumps.push([px,pz,R(0.8,1.3),hlo]);
      else if (roll < p + 0.09) bushes.push([px,pz,R(0.7,1.3),2,hlo]);
      if (rnd() < 0.5) ferns.push([px + R(-1.5,1.5), pz + R(-1.5,1.5), R(0.9,1.6), hlo]);
      if (rnd() < 0.12) mush.push([px + R(-1,1), pz + R(-1,1), R(0.7,1.5), hlo]);
      continue;
    }
    if (roll < (hh > 6 ? Math.max(p, 0.12) : p)){ if (dep(px,pz)) continue; const s = TT ? R(1.25,1.9) : f === 2 ? R(1.1,1.7) : R(0.8,1.3), ff = hh > 6 || TT ? 2 : f; trees.push([px,pz,s,ff, hlo]); addT(px,pz,0.45*s,'tree',trees.length-1,hlo,{s,f:ff}); }
    else if (roll < p + 0.016){ if (dep(px,pz)) continue; const s = R(0.5,1.3); rocks.push([px,pz,s,hlo,false]); addT(px,pz,0.85*s,'rock',rocks.length-1,hlo,{h:hh,s}); }
    else if (roll < p + 0.06){ const s = R(0.6,1.2); bushes.push([px,pz,s,f,hlo]); if (f < 2 && rnd() < 0.35) for (let k2=0;k2<6;k2++) berries.push([px + Math.cos(k2*1.05)*0.55*s, pz + Math.sin(k2*1.05)*0.45*s, hlo + 0.45*s + (k2%2)*0.2*s, k2 % 3 ? 0xc02a3a : 0x3a2a7a]); }
    else if (f >= 1 && roll > 0.975 && hh < 6){ if (rnd() < 0.5) logs.push([px,pz,R(0,3.14),R(2.5,4.5),hlo]); else stumps.push([px,pz,R(0.7,1.1),hlo]); }
    else if (f === 0 && hh < 3 && roll > 0.993){ const s = R(0.9,1.3); birches.push([px,pz,s,hlo]); addT(px,pz,0.25,null,0,hlo); }
    else if (f === 0 && roll > 0.87 && hh < 1) flowers.push([px,pz]);
    else if (f >= 1 && roll > 0.94 && hh < 6) mush.push([px + R(-1,1), pz + R(-1,1), R(0.7,1.5), hlo]);
    if (f >= 1 && hh < 6 && rnd() < 0.22) ferns.push([px + R(-1.5,1.5), pz + R(-1.5,1.5), R(0.7,1.3), hlo]);
    if (hh < 8 && rnd() < 0.05) pebbles.push([px + R(-1.5,1.5), pz + R(-1.5,1.5), R(0.6,1.6), hlo]);
    if (f !== 2 && hh < 4 && rnd() < 0.45) tufts.push([px+R(-1.5,1.5), pz+R(-1.5,1.5), R(0.6,1.1)]);
  }
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0,1,0), col = new THREE.Color();
  const inst = (geo, m, list, fn, shadow) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((e,i) => fn(im,e,i)); im.castShadow = !!shadow; im.receiveShadow = geo !== VEG.crown && geo !== VEG.bush; im.frustumCulled = false; if (geo === VEG.crown) im.userData.lod = NAT.puff; if (geo === VEG.bush) im.userData.lod = NAT.bush; c.group.add(im); return im; };
  c.im = {}; const nT = trees.length; c.treeRef = plantTrees(c, trees.concat(birches.map(([x, z, s, y]) => [x, z, s*1.35, 'b', y]))); c.rockRef = plantRocks(c, rocks);
  // Erzadern: farbige Brocken auf manchen Felsen
  const specks = []; rocks.forEach(([x,z,s,y=0,ore],i) => { if (!ore) return; for (let k=0;k<4;k++){ const a = k*1.7 + i, hh2 = terrH(x,z); specks.push([x + Math.cos(a)*s*0.7, z + Math.sin(a)*s*0.6, y + s*0.45 + (k%2)*0.15, s, i, hh2 > 30 ? (k === 0 && hh2 > 40 ? 0x8ad8ff : 0xdfe6f0) : 0xd07a3a]); } });
  c.im.speck = inst(VEG.speck, VEG.glow, specks, (im,[x,y0,y,s,ri,colr],i) => { q.setFromEuler(new THREE.Euler(i, i*2, 0)); mx.compose(new THREE.Vector3(x,y,y0), q, new THREE.Vector3(s*0.35,s*0.35,s*0.35)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(colr)); });
  c.specks = specks;
  inst(VEG.stem, VEG.white, mush, (im,[x,z,s,y=0],i) => { mx.compose(new THREE.Vector3(x,y+0.12*s,z), q.identity(), new THREE.Vector3(s,s,s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(0xf0e8d8)); });
  inst(VEG.cap, VEG.white, mush, (im,[x,z,s,y=0],i) => { mx.compose(new THREE.Vector3(x,y+0.24*s,z), q.identity(), new THREE.Vector3(s,s*0.8,s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex([0xd0302a,0xc88a3a,0xe8d8b0][i%3])); });
  inst(VEG.fern, CLUT.m, ferns, (im,[x,z,s,y=0],i) => { q.setFromEuler(new THREE.Euler(0, i*1.3, 0)); mx.compose(new THREE.Vector3(x,y,z), q, new THREE.Vector3(s,s,s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex([0x3a7a34,0x2f6a2c,0x4a8a3a][i%3])); });
  inst(VEG.pebble, NAT.rock, pebbles, (im,[x,z,s,y=0],i) => { q.setFromEuler(new THREE.Euler(i, i*2, 0)); mx.compose(new THREE.Vector3(x,y+0.05*s,z), q, new THREE.Vector3(s,s*0.6,s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(0x9a968c).multiplyScalar(0.8 + (i%4)*0.08)); });
  // Hochwald-Riesen: Stamm + Krone aus mehreren Kugeln (Kronen-Material kann durchsichtig werden)
  inst(VEG.tallTrunk, VEG.trunkM, tall, (im,[x,z,s,th,y=0],i) => { mx.compose(new THREE.Vector3(x,y+th/2,z), q.setFromAxisAngle(up, i), new THREE.Vector3(s*1.2,th,s*1.2)); im.setMatrixAt(i,mx); }, true);
  const crowns = []; tall.forEach(([x,z,s,th,y=0],i) => { for (let k2=0;k2<4;k2++){ const a = k2*1.7 + i; crowns.push([x + (k2 ? Math.cos(a)*2.2*s : 0), y + th + (k2 ? -0.6 : 0.8)*s, z + (k2 ? Math.sin(a)*2.2*s : 0), (k2 ? 2.4 : 3.2)*s, i + k2]); } });
  inst(VEG.crown, canopyMat, crowns, (im,[x,y,z,r,k],i) => { q.setFromEuler(new THREE.Euler(k, k*0.7, 0)); mx.compose(new THREE.Vector3(x,y,z), q, new THREE.Vector3(r,r*0.8,r)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex([0x3a7a3a,0x2f6a34,0x4a8a3e,0x356f30][k%4])); }, true);
  inst(VEG.log, VEG.trunkM, logs, (im,[x,z,a,L,y=0],i) => { q.setFromEuler(new THREE.Euler(0, a, Math.PI/2)); mx.compose(new THREE.Vector3(x,y+0.28,z), q, new THREE.Vector3(1,L,1)); im.setMatrixAt(i,mx); });
  inst(VEG.stump, VEG.trunkM, stumps, (im,[x,z,s,y=0],i) => { mx.compose(new THREE.Vector3(x,y+0.25*s,z), q.identity(), new THREE.Vector3(s,s,s)); im.setMatrixAt(i,mx); });
  inst(VEG.berry, VEG.white, berries, (im,[x,z,y,c],i) => { mx.makeTranslation(x,y,z); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(c)); });
  inst(VEG.flower, VEG.white, flowers, (im,[x,z],i) => { mx.makeTranslation(x,0.12,z); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(FLOW[i%4])); });
  inst(VEG.bush, NAT.leaf, bushes, (im,[x,z,s,f,y=0],i) => { q.setFromAxisAngle(up, i*2.1); mx.compose(new THREE.Vector3(x,y+0.35*s,z), q, new THREE.Vector3(s*1.2, s*0.8, s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex(f === 2 ? 0x2a5e34 : [0x4f9a45,0x5aa84e,0x467f3c][i%3])); }, true);
  inst(VEG.tuft, VEG.white, tufts, (im,[x,z,s],i) => { q.setFromEuler(new THREE.Euler((i%5-2)*0.12, i, (i%3-1)*0.15)); mx.compose(new THREE.Vector3(x,0.2*s,z), q, new THREE.Vector3(s,s,s)); im.setMatrixAt(i,mx); im.setColorAt(i, col.setHex([0x5f9e3f,0x6eaf48,0x528c38][i%3])); });
  if (typeof oldChunk === 'function') oldChunk(c, x0, z0);
  for (const o of c.group.children){ o.updateMatrix(); o.matrixAutoUpdate = false; } world.add(c.group); return c;
}
function disposeChunk(c){
  world.remove(c.group);
  c.group.traverse(o => { if (o.isMesh){ if (o.isInstancedMesh) o.dispose(); if (o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.userData.own)) o.geometry.dispose(); if (o.material && o.material.map){ o.material.map.dispose(); o.material.dispose(); } } });
  for (const k of c.keys) tgrid.delete(k);
}
let chunkT = 0;   // ferne Stücke mit Pause bauen, damit nicht mehrere Ruckler aufeinanderfolgen
function streamChunks(budget){
  if (mode !== 'over') return;
  // zwei Stücke in jede Richtung (mind. 160 m) reichen, der Nebel ist nach 96 m dicht. Nur Zwischensequenzen sehen weiter
  const at = CUT.at || player.pos, pci = Math.floor((at.x + HALF)/CH), pcj = Math.floor((at.z + HALF)/CH), R = window.__camOv || budget > 60 ? 3 : 2, now = performance.now();
  let built = 0;
  const want = [];
  for (let j=pcj-R;j<=pcj+R;j++) for (let i=pci-R;i<=pci+R;i++){ if (i < 0 || j < 0 || i >= NCH || j >= NCH) continue; const k = i*1000 + j; if (!chunks.has(k)) want.push([Math.hypot(i-pci, j-pcj), i, j, k]); }
  want.sort((a,b) => a[0]-b[0]);
  for (const [, i, j, k] of want){ if (built >= budget || budget === 1 && started && now < chunkT && Math.max(Math.abs(i - pci), Math.abs(j - pcj)) > 1) break; chunkT = now + 150; chunks.set(k, buildChunk(i, j)); built++; }
  for (const [k, c] of chunks) if (Math.abs(c.ci - pci) > R + 1 || Math.abs(c.cj - pcj) > R + 1){ disposeChunk(c); chunks.delete(k); }
}

// ============================================================ Seen, Berge, Höhlen
const waterMat = waterFx(new THREE.MeshLambertMaterial({color:0x4d8fcc, transparent:true, opacity:0.86}), 0.95), shallowMat = waterFx(new THREE.MeshLambertMaterial({color:0x7ab8d8, transparent:true, opacity:0.55}), 0.15), lakeMat = waterFx(new THREE.MeshLambertMaterial({color:0x4d8fcc, side:THREE.DoubleSide}), -1);
const opPoly = (pts, c) => { let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9; for (const [x,z] of pts){ x0=Math.min(x0,x); z0=Math.min(z0,z); x1=Math.max(x1,x); z1=Math.max(z1,z); } GOPS.push({k:'p', pts, c, bb:[x0,z0,x1,z1]}); };
// Seen werden erst gebaut, wenn die alte Welt steht (dort werden Seen aus den Städten genommen und Teiche an Flussquellen ergänzt)
function buildLakes(){
for (const l of LAKES){
  const N = 48, ring = k => Array.from({length:N}, (_,i) => { const a = i/N*Math.PI*2, r = lakeR(l, a) + k; return [l.x + Math.cos(a)*r, l.z + Math.sin(a)*r]; });
  opPoly(ring(3), '#c9b98a'); opPoly(ring(0.8), '#6aa0c0'); opPoly(ring(0), '#3f7fb8');
  const shape = (k) => { const sh = new THREE.Shape(); ring(k).forEach(([x,z],i) => i ? sh.lineTo(x-l.x, -(z-l.z)) : sh.moveTo(x-l.x, -(z-l.z))); return new THREE.ShapeGeometry(sh); };
  if (GFX > 1){ const P = [], D = [], I = [], n = 72, R = [[0.7, 0], [-0.4, 0.1], [-1.6, 0.28], [-3.4, 0.6], [-6, 0.95], [null, 1]]; R.forEach(([o, dp], k) => { for (let i = 0; i < n; i++){ const a = i/n*Math.PI*2, r0 = lakeR(l, a), r = o === null ? 0 : Math.max(r0*0.1*(R.length - k), r0 + o); P.push(Math.cos(a)*r, 0, Math.sin(a)*r); D.push(dp); if (k){ const A = (k - 1)*n + i, B = (k - 1)*n + (i + 1) % n, C = k*n + i, E = k*n + (i + 1) % n; I.push(A, C, B, B, C, E); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const w = new THREE.Mesh(g, lakeMat); w.layers.set(1); w.position.set(l.x, 0.06, l.z); world.add(w); }
  else {
  const sw = new THREE.Mesh(shape(0.8), shallowMat); sw.rotation.x = -Math.PI/2; sw.layers.set(1); sw.position.set(l.x, 0.04, l.z); world.add(sw);
  const w = new THREE.Mesh(shape(-1.2), waterMat); w.rotation.x = -Math.PI/2; w.layers.set(1); w.position.set(l.x, 0.06, l.z); world.add(w); }
  // Ufer als Kette kleiner Hindernisse + Schilf und Seerosen
  let per = 0; for (let i=0;i<N;i++){ const a = i/N*Math.PI*2, b = (i+1)/N*Math.PI*2; per += Math.hypot(Math.cos(a)*lakeR(l,a) - Math.cos(b)*lakeR(l,b), Math.sin(a)*lakeR(l,a) - Math.sin(b)*lakeR(l,b)); }
  const n = Math.ceil(per/2.2);
  for (let i=0;i<Math.round(l.r*0.4);i++){ const a = srand(0,6.28), r = lakeR(l,a) + srand(-0.5,0.8); const reed = mesh(new THREE.ConeGeometry(0.06, srand(0.8,1.4), 3), 0x5a8a3a); reed.position.set(l.x + Math.cos(a)*r, 0.5, l.z + Math.sin(a)*r); reed.rotation.z = srand(-0.2,0.2); world.add(reed); }
  for (let i=0;i<Math.round(l.r*0.15);i++){ const a = srand(0,6.28), r = lakeR(l,a)*srand(0.3,0.8); const pad = mesh(new THREE.CylinderGeometry(0.45,0.45,0.04,7), 0x3a8a3a); pad.position.set(l.x + Math.cos(a)*r, 0.09, l.z + Math.sin(a)*r); world.add(pad); if (i%2 === 0){ const fl = mesh(sph(0.12,5,3), 0xf8c8e0); fl.position.set(pad.position.x, 0.16, pad.position.z); world.add(fl); } }
}
}
const mountMeshes = [];
const caveFx = [];
const crysMat = new THREE.MeshLambertMaterial({color:0xb266ff, emissive:0x5a1aa0, flatShading:true});
for (const cv of CAVES){
  const {x, z} = cv;
  // ---- Höhleneingang in 3D: Felshügel, Steinbogen mit Rune, Tunnel mit Stufen in die Tiefe
  const gy = terrH(x, z), rockM = Object.assign(new THREE.MeshLambertMaterial({color:0x6e675e, flatShading:true}), {defines:{STEIN:1}}), rockD = Object.assign(new THREE.MeshLambertMaterial({color:0x6a635a, flatShading:true}), {defines:{STEIN:1}});
  { // Hügel (unregelmäßig)
    const g = new THREE.SphereGeometry(6.6, 14, 9, 0, Math.PI*2, 0, Math.PI/2), p = g.attributes.position;
    for (let i=0;i<p.count;i++){ const yy = p.getY(i), k = 1 + (Math.sin(p.getX(i)*1.7) + Math.cos(p.getZ(i)*1.3))*0.07 + (Math.random()-0.5)*0.12; p.setX(i, p.getX(i)*k); p.setZ(i, p.getZ(i)*k); p.setY(i, yy*(0.95 + Math.random()*0.1)); }
    g.computeVertexNormals(); const hill = new THREE.Mesh(g, rockM); hill.scale.set(1.15, 0.78, 1); hill.position.set(x, gy - 0.4, z - 5.7); hill.castShadow = hill.receiveShadow = true; world.add(hill);
    for (const [dx,dz,sc] of [[-5.8,-1.5,1.6],[5.9,-1.8,1.8],[-3.8,-8.5,2.2],[4.2,-8.2,2],[0,-9.8,2.4],[-6.8,-5.5,1.4],[7,-5,1.5]]){ const r = new THREE.Mesh(rockGeo(Math.floor(Math.random()*90), 2).scale(sc, sc, sc), rockD); r.position.set(x+dx, gy + sc*0.45, z+dz); r.rotation.set(Math.random()*3, Math.random()*3, 0); r.castShadow = true; world.add(r); }
    // Moos und Gras auf dem Hügel
    for (let i=0;i<9;i++){ const a = Math.random()*Math.PI*2, r0 = 2 + Math.random()*4, m = new THREE.Mesh(rockGeo(Math.floor(Math.random()*90), 2).scale(0.8, 0.7, 0.8), new THREE.MeshLambertMaterial({color:0x5f8a3e, flatShading:true})); m.scale.y = 0.35; m.position.set(x + Math.cos(a)*r0*1.1, gy + 3.6 - r0*0.45, z - 5.7 + Math.sin(a)*r0); world.add(m); }
  }
  { // Tunnel: dunkle Röhre in den Hügel, Stufen nach unten, violettes Leuchten in der Tiefe
    const tg = new THREE.CylinderGeometry(2.35, 2.35, 7.5, 14, 1, true, -Math.PI/2, Math.PI); tg.rotateX(Math.PI/2); tg.rotateZ(Math.PI/2);
    const tube = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({color:0x140c1c, side:THREE.BackSide})); tube.position.set(x, gy, z - 2.2); tube.rotation.z = 0; world.add(tube);
    const tubeIn = new THREE.Mesh(tg.clone(), new THREE.MeshLambertMaterial({color:0x3a3036, side:THREE.BackSide})); tubeIn.scale.set(0.985, 0.985, 1); tubeIn.position.copy(tube.position); world.add(tubeIn);
    for (let k=0;k<4;k++){ const st = new THREE.Mesh(new THREE.BoxGeometry(3.7 - k*0.15, 0.3, 0.7), rockD); st.position.set(x, gy + 0.1 - k*0.07, z + 3.0 - k*0.55); world.add(st); }
    { // dunkler Schlund mit Tiefenverlauf direkt im Bogen
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g2 = c.getContext('2d'), gr = g2.createRadialGradient(32, 64, 4, 32, 64, 64); gr.addColorStop(0, '#2a0f45'); gr.addColorStop(0.35, '#0c0614'); gr.addColorStop(1, '#030205'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.3, 20, 0, Math.PI), new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)})); mouth.position.set(x, gy + 0.02, z + 1.2); world.add(mouth);
      const mg = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16, 0, Math.PI), new THREE.MeshBasicMaterial({color:0x8a3aff, transparent:true, opacity:0.35, blending:THREE.AdditiveBlending, depthWrite:false})); mg.position.set(x, gy + 0.02, z + 1.22); world.add(mg); caveFx.push(mg);
    }
    const back = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16, 0, Math.PI), new THREE.MeshBasicMaterial({color:0x07040c})); back.position.set(x, gy - 1.6, z - 5.9); world.add(back);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.8, 16, 0, Math.PI), new THREE.MeshBasicMaterial({color:0x8a3aff, transparent:true, opacity:0.55, blending:THREE.AdditiveBlending, depthWrite:false})); glow.position.set(x, gy - 1.55, z - 5.85); world.add(glow); caveFx.push(glow);
  }
  { // Steinbogen aus Quadern, Schlussstein mit leuchtender Rune
    for (let i=0;i<=10;i++){ const a = i/10*Math.PI, bx = Math.cos(a)*2.75, by = Math.sin(a)*2.9; const blk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 1.3), i % 2 ? rockM : rockD); blk.position.set(x + bx, gy + by + 0.05, z + 1.55); blk.rotation.z = a - Math.PI/2; blk.castShadow = true; world.add(blk); }
    for (const sx of [-1, 1]){ const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 1.4), rockD); pil.position.set(x + sx*2.85, gy + 0.2, z + 1.55); world.add(pil); }
    const key = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 1.45), new THREE.MeshLambertMaterial({color:0x4a4250, emissive:0x2a0a50, flatShading:true})); key.position.set(x, gy + 3.05, z + 1.6); world.add(key);
    const rune = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.36, 6), new THREE.MeshBasicMaterial({color:0xd8a0ff, transparent:true, opacity:0.9, side:THREE.DoubleSide, forceSinglePass:true})); rune.position.set(x, gy + 3.05, z + 2.34); world.add(rune); caveFx.push(rune);
  }
  addOb(x, z - 5.6, 5.8); addOb(x - 3.1, z + 1.5, 0.95); addOb(x + 3.1, z + 1.5, 0.95);
  addOb(x - 5.8, z - 1.5, 1.6); addOb(x + 5.9, z - 1.8, 1.8);
  for (const [dx,dz,h,rot] of [[-3.9,2.6,1.3,0.3],[-4.6,3.1,0.8,-0.4],[4.0,2.8,1.5,-0.25],[4.7,2.3,0.9,0.5],[-4.3,0.6,0.7,0.1]]){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, h, 5), crysMat); c.position.set(x+dx, gy + h/2, z+dz); c.rotation.z = rot; c.castShadow = true; world.add(c); }
  for (const dx of [-2.2, 2.2]){
    const post = mesh(cyl(0.08,0.1,1.6,5), 0x4d2e1a); post.position.set(x+dx*1.75, gy + 0.8, z+2.8); world.add(post);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18,0.45,5), new THREE.MeshBasicMaterial({color:0xffa040})); flame.position.set(x+dx*1.75, gy + 1.8, z+2.8); world.add(flame); caveFx.push(flame);
  }
  cv.label = label(`${cv.name}\nab Level ${cv.lvl}`, '#e3ccff', x, 5.5, z, 4.5); cv.label.visible = false;
}
