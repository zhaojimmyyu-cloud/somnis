// ============================================================ Texturen (Fachwerk, Ziegel, Holzboden)
function canvasTex(w, h, draw, rep){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t;
}
function noiseFill(x, w, h, base, amt){ x.fillStyle = base; x.fillRect(0,0,w,h); for (let i=0;i<w*h/18;i++){ x.fillStyle = `rgba(${Math.random()<0.5?0:255},${Math.random()<0.5?0:255},${Math.random()<0.5?0:255},${amt*Math.random()})`; x.fillRect(Math.random()*w, Math.random()*h, 2, 2); } }
// Fassade: Putz + Fachwerk + Fenster mit Läden und Blumenkästen
function facadeTex(plaster, timber, shutter, floors, stoneBase){
  return canvasTex(256, 256, (x, W, H) => {
    noiseFill(x, W, H, plaster, 0.05);
    const fh = H/floors, beam = 9;
    if (stoneBase){ x.fillStyle = '#9a948a'; x.fillRect(0, H-fh, W, fh); x.strokeStyle = '#6e6a62'; x.lineWidth = 2; for (let r=0;r<5;r++){ const y = H-fh + r*fh/5; x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke(); for (let c=0;c<8;c++){ const xx = c*32 + (r%2)*16; x.beginPath(); x.moveTo(xx,y); x.lineTo(xx,y+fh/5); x.stroke(); } } }
    x.fillStyle = timber; x.strokeStyle = timber; x.lineCap = 'square';
    for (let f=0; f<floors; f++){
      if (stoneBase && f === floors-1) continue;
      const y0 = f*fh;
      x.fillRect(0, y0, W, beam); x.fillRect(0, y0+fh-beam, W, beam);
      for (const px of [0, W/2-beam/2, W-beam]) x.fillRect(px, y0, beam, fh);
      x.lineWidth = 7;
      // Andreaskreuz unter den Fenstern / Streben
      for (const cx of [W/4, 3*W/4]){ x.beginPath(); x.moveTo(cx-40, y0+fh-beam); x.lineTo(cx-8, y0+fh*0.62); x.moveTo(cx+40, y0+fh-beam); x.lineTo(cx+8, y0+fh*0.62); x.stroke(); }
      x.beginPath(); x.moveTo(beam, y0+beam); x.lineTo(W/2-30, y0+fh*0.5); x.moveTo(W-beam, y0+beam); x.lineTo(W/2+30, y0+fh*0.5); x.stroke();
    }
    for (let f=0; f<floors; f++){
      const y0 = f*fh, wy = y0 + fh*0.2, wh = fh*0.38;
      for (const cx of [W/4, 3*W/4]){
        const ww = 34;
        x.fillStyle = timber; x.fillRect(cx-ww/2-4, wy-4, ww+8, wh+8);
        const g = x.createLinearGradient(0, wy, 0, wy+wh); g.addColorStop(0,'#8ab0d8'); g.addColorStop(1,'#2a3a55'); x.fillStyle = g; x.fillRect(cx-ww/2, wy, ww, wh);
        x.fillStyle = timber; x.fillRect(cx-1.5, wy, 3, wh); x.fillRect(cx-ww/2, wy+wh/2-1.5, ww, 3);
        x.fillStyle = shutter; for (const s of [-1,1]){ x.fillRect(cx + s*(ww/2+5) - (s<0?16:0), wy-2, 16, wh+4); x.fillStyle = 'rgba(0,0,0,.25)'; for (let k=1;k<4;k++) x.fillRect(cx + s*(ww/2+5) - (s<0?16:0), wy-2 + k*(wh+4)/4, 16, 1.5); x.fillStyle = shutter; }
        if (f < floors-1 || floors === 1){ x.fillStyle = '#6a4426'; x.fillRect(cx-ww/2-2, wy+wh+3, ww+4, 7); for (let k=0;k<7;k++){ x.fillStyle = ['#d83a4a','#f06a9a','#f0c040','#e84a3a'][k%4]; x.beginPath(); x.arc(cx-ww/2+3+k*5.3, wy+wh+2, 3.2, 0, 7); x.fill(); } x.fillStyle = '#3a8a3a'; x.fillRect(cx-ww/2, wy+wh+5, ww, 2); }
      }
    }
  });
}
function roofTex(col, dark){
  return canvasTex(128, 128, (x, W, H) => {
    x.fillStyle = col; x.fillRect(0,0,W,H);
    for (let r=0;r<8;r++){ const y = r*16; for (let c=0;c<9;c++){ const xx = c*16 + (r%2)*8; x.fillStyle = `rgba(0,0,0,${0.05 + Math.random()*0.18})`; x.fillRect(xx, y, 15, 15); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(xx, y, 15, 3); } x.fillStyle = dark; x.fillRect(0, y+14, W, 2.5); }
  }, true);
}
const plankTex = canvasTex(256, 256, (x, W, H) => { for (let r=0;r<8;r++){ x.fillStyle = ['#8a5a33','#7a4e2a','#94623a','#835530'][r%4]; x.fillRect(0, r*32, W, 32); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, r*32+30, W, 2); const off = (r*73)%256; x.fillRect(off, r*32, 2, 32); x.fillStyle = 'rgba(0,0,0,.08)'; for (let k=0;k<6;k++) x.fillRect(Math.random()*W, r*32 + 6 + Math.random()*20, 40, 1); } }, true);
const stoneFloorTex = canvasTex(256, 256, (x, W, H) => { noiseFill(x, W, H, '#8a847a', 0.08); x.strokeStyle = '#5a564e'; x.lineWidth = 3; for (let r=0;r<4;r++) for (let c=0;c<4;c++) x.strokeRect(c*64 + (r%2)*32, r*64, 64, 64); }, true);
// Neue Zeit: Siedlungen aus Wellblech, Containern und Altteilen
function scrapFacade(base, frame, floors, seed){ const ec = document.createElement('canvas'); ec.width = ec.height = 128; const ex = ec.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, 128, 128); ex.scale(0.5, 0.5); let wi = 0;
  const T = canvasTex(256, 256, (x, W, H) => {
    let s = seed; const r = () => (s = s*16807 % 2147483647)/2147483647;
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let px = 0; px < W; px += 8){ x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(px, 0, 3, H); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(px + 4, 0, 3, H); }   // Wellblech
    for (let k = 0; k < 7; k++){ const px = r()*W, w = 4 + r()*10, h = 20 + r()*90, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,60,30,0.45)'); g.addColorStop(1, 'rgba(120,60,30,0)'); x.fillStyle = g; x.fillRect(px, r()*H*0.6, w, h); }   // Rost
    if (r() < 0.6){ x.fillStyle = 'rgba(0,0,0,0.12)'; const pw = 50 + r()*60; x.fillRect(r()*(W - pw), r()*H*0.5, pw, 40 + r()*60); }   // Flicken
    const fh = H/floors;
    for (let f = 0; f < floors; f++){ const y0 = f*fh, wy = y0 + fh*0.22, wh = fh*0.36;
      x.fillStyle = frame; x.fillRect(0, y0 + fh - 6, W, 6);
      for (const cx of [W/4, 3*W/4]){ const ww = 40;
        x.fillStyle = frame; x.fillRect(cx - ww/2 - 5, wy - 5, ww + 10, wh + 10);
        if (r() < 0.22){ x.fillStyle = '#8a6a44'; x.fillRect(cx - ww/2, wy, ww, wh); x.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 1; k < 4; k++) x.fillRect(cx - ww/2, wy + k*wh/4, ww, 2); }   // vernagelt
        else { const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#f6d890'); g.addColorStop(1, '#c08a40'); x.fillStyle = g; x.fillRect(cx - ww/2, wy, ww, wh); x.fillStyle = frame; x.fillRect(cx - 1.5, wy, 3, wh); if ((seed + wi++*5) % 4){ const e2 = ex.createRadialGradient(cx, wy + wh*0.6, 2, cx, wy + wh*0.6, wh*0.9); e2.addColorStop(0, '#ffc468'); e2.addColorStop(1, '#b8622a'); ex.fillStyle = e2; ex.fillRect(cx - ww/2, wy, ww, wh); ex.fillStyle = '#000'; ex.fillRect(cx - 1.5, wy, 3, wh); } }
      } }
    x.fillStyle = 'rgba(40,60,30,0.35)'; for (let k = 0; k < 30; k++) x.fillRect(r()*W, H - 6 - r()*26, 3 + r()*6, 6 + r()*20);   // Moos unten
  }); T.glow = new THREE.CanvasTexture(ec); return T;
}
function tinRoof(col){
  return canvasTex(128, 128, (x, W, H) => { x.fillStyle = col; x.fillRect(0, 0, W, H);
    for (let px = 0; px < W; px += 8){ x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(px, 0, 3, H); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(px + 4, 0, 3, H); }
    for (let k = 0; k < 10; k++){ x.fillStyle = `rgba(130,70,35,${0.2 + Math.random()*0.3})`; x.beginPath(); x.arc(Math.random()*W, Math.random()*H, 4 + Math.random()*12, 0, 7); x.fill(); }
  }, true);
}
const FACADES = [];
{
  const P = [['#9a4a32','#3a3430'],['#3a6a8a','#2a2e34'],['#5a7a4a','#2e3428'],['#c8a040','#3a3226'],['#8a8a84','#3a3a3a'],['#d8d0c0','#4a4640']];
  const mk = t => { const m = new THREE.MeshLambertMaterial({map:t, emissive:0xffffff, emissiveMap:t.glow, emissiveIntensity:0}); m.defines = {METALL:1}; return m; }; P.forEach((p,i) => { FACADES.push(mk(scrapFacade(p[0], p[1], 1, 11 + i*7))); FACADES.push(mk(scrapFacade(p[0], p[1], 2, 91 + i*13))); });
}
const ROOFS = ['#7a7e84','#8a5a3a','#5a6068','#9a8a70'].map(c => Object.assign(new THREE.MeshLambertMaterial({map:tinRoof(c), side:THREE.DoubleSide}), {defines:{METALL:1}}));
// Satteldach mit UVs (Ziegel laufen sauber)
const roofGeoUV = (() => {
  const g = new THREE.BufferGeometry(), P = [], U = [];
  const A = [-0.5,0,-0.5], B = [0.5,0,-0.5], C = [0,1,-0.5], D = [-0.5,0,0.5], E = [0.5,0,0.5], F = [0,1,0.5];
  const quad = (a,b,c,d) => { P.push(...a,...b,...c, ...a,...c,...d); U.push(0,0, 3,0, 3,2, 0,0, 3,2, 0,2); };
  quad(A, D, F, C); quad(E, B, C, F);
  for (const t of [[A,C,B],[D,E,F]]){ for (const p of t) P.push(...p); U.push(0,0, 0.5,1, 1,0); }
  P.push(...A,...B,...E, ...A,...E,...D); U.push(0,0,1,0,1,1, 0,0,1,1,0,1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2)); g.computeVertexNormals(); return g;
})();
