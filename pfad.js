// ============================================================ Trampelpfad von Morgenrot zum U-Bahnhof Waldrand (CAVES[0]). Er zweigt vom Waldweg zur Hütte ab, umgeht den Sonnengrat im Süden und hat ein paar Abzweigungen
const PFAD = {haupt:[], neben:[], seg:[], len:0};
{
  const C = CAVES[0], S = HOME.path[0], a0 = Math.atan2(C.z - S[1], C.x - S[0]);
  // Stützpunkte: Anteil der Strecke, seitlicher Versatz. Weiche Kurve hindurch, dazu kleine Schlenker wie bei einem Weg, den niemand geplant hat
  const kurve = (P, unruhe, saat) => { const out = []; for (let i = 0; i < P.length - 1; i++){ const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])/3.5));
      for (let k = 0; k < n; k++){ const t = k/n, q = d => 0.5*(2*p1[d] + (p2[d] - p0[d])*t + (2*p0[d] - 5*p1[d] + 4*p2[d] - p3[d])*t*t + (3*p1[d] - p0[d] - 3*p2[d] + p3[d])*t*t*t); out.push([q(0), q(1)]); } } out.push(P[P.length - 1].slice());
    const N = out.length - 1; return out.map(([x, z], i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rand = Math.min(1, i/7, (N - i)/7), o = (vnoise(i*3.5 + saat*91, saat*37, 46) - 0.5)*2*unruhe*rand + (vnoise(i*3.5 + saat*17, saat*53, 15) - 0.5)*2*unruhe*0.22*rand; return [x - (b[1] - a[1])/l*o, z + (b[0] - a[0])/l*o]; }); };
  const H = [[S[0] - 5, S[1] + 6], [S[0] + 52, S[1] + 62], [S[0] + 178, S[1] + 104], [S[0] + 262, S[1] + 214], [S[0] + 388, S[1] + 262], [S[0] + 452, S[1] + 396], [S[0] + 556, S[1] + 506], [S[0] + 640, S[1] + 584], [C.x - 6, C.z + 24], [C.x, C.z + 5]];
  PFAD.haupt = kurve(H, 13, 3); const an = f => PFAD.haupt[Math.round(f*(PFAD.haupt.length - 1))];
  const ab = (f, dx, dz, saat, ziel) => { const s = an(f), e = ziel || [s[0] + dx, s[1] + dz]; PFAD.neben.push(kurve([s, [s[0] + (e[0] - s[0])*0.45 + (e[1] - s[1])*0.16, s[1] + (e[1] - s[1])*0.45 - (e[0] - s[0])*0.16], e], 6, saat)); };
  ab(0.17, -34, 58, 5); ab(0.36, 74, -46, 6); ab(0.66, -66, 40, 7); { const s = an(0.47), e = an(0.58); PFAD.neben.push(kurve([s, [(s[0] + e[0])/2 + 34, (s[1] + e[1])/2 - 26], e], 5, 8)); }   // kleine Lichtungen, dazu eine Schleife, die wieder auf den Weg führt
  const male = (L, w, saat) => { for (let i = 0; i < L.length - 1; i++){ const b = w*(0.82 + 0.4*vnoise(i*5 + saat*70, saat*11, 19)); opLine(...L[i], ...L[i + 1], b, '#b89a68'); PFAD.seg.push([...L[i], ...L[i + 1]]);
    for (const s of [-1, 1]){ const h = vnoise(i*31 + saat, s*57, 1), q = vnoise(i*13 + saat, s*29, 1), l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) || 1, o = s*b*(0.36 + 0.2*q); opCircle(L[i][0] + (L[i + 1][0] - L[i][0])*h - (L[i + 1][1] - L[i][1])/l*o, L[i][1] + (L[i + 1][1] - L[i][1])*h + (L[i + 1][0] - L[i][0])/l*o, 0.22 + 0.4*h, '#b89a68'); } } };   // ausgetretene Ränder
  PFAD.neben.forEach((L, i) => { male(L, 1.25, 20 + i); if (i < 3) opCircle(...L[L.length - 1], 3.4, '#a8c070'); }); male(PFAD.haupt, 2.1, 1);
  for (let i = 0; i < PFAD.haupt.length - 1; i++) PFAD.len += Math.hypot(PFAD.haupt[i + 1][0] - PFAD.haupt[i][0], PFAD.haupt[i + 1][1] - PFAD.haupt[i][1]);
}
const amPfad = (x, z, d) => PFAD.seg.some(s => Math.abs(s[0] - x) < 12 && Math.abs(s[1] - z) < 12 && segDist(x, z, s) < d);
