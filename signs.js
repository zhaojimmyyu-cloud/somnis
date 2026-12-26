// ============================================================ Wegweiser an den Ortsausgängen (Entfernung in Ruf)
{
  const boardGeo = new THREE.BoxGeometry(2.3, 0.42, 0.07), tipGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(0,-0.3); sh.lineTo(0.42,0); sh.lineTo(0,0.3); sh.lineTo(0,-0.3); const g = new THREE.ExtrudeGeometry(sh, {depth:0.07, bevelEnabled:false}); g.translate(0,0,-0.035); return g; })();
  const boardMat = mat(0xf2c400), postMat = mat(0x8a8e94);
  const textMat = (txt) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const c = cv.getContext('2d');
    c.fillStyle = '#f2c400'; c.fillRect(0,0,256,48); c.strokeStyle = '#1a1a1a'; c.lineWidth = 4; c.strokeRect(2,2,252,44);
    c.fillStyle = '#1a1a1a'; c.font = '700 22px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 22; while (c.measureText(txt).width > 236 && fs > 12){ fs--; c.font = `700 ${fs}px Arial, sans-serif`; }
    c.fillText(txt, 128, 25);
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4; return new THREE.MeshBasicMaterial({map:tx});
  };
  const pathLen = s => Math.hypot(s[2]-s[0], s[3]-s[1]);
  const posts = new Map();
  const add = (T, gx, gz, dir, text, prio) => {
    const k = T.id + ':' + Math.round(gx) + ',' + Math.round(gz);
    if (!posts.has(k)) posts.set(k, {T, gx, gz, out:Math.atan2(gz - T.z, gx - T.x), boards:[]});
    posts.get(k).boards.push({dir, text, prio});
  };
  for (let i=0; i+2<roadSegs.length; i+=3){
    const s0 = roadSegs[i], s1 = roadSegs[i+1], s2 = roadSegs[i+2];
    const T1 = TOWNS.find(t => Math.abs(t.x - s0[0]) < 0.5 && Math.abs(t.z - s0[1]) < 0.5), T2 = TOWNS.find(t => Math.abs(t.x - s2[2]) < 0.5 && Math.abs(t.z - s2[3]) < 0.5);
    if (!T1 || !T2) continue;
    const L = pathLen(s0) + pathLen(s1) + pathLen(s2);
    add(T1, s0[2], s0[3], Math.atan2(s1[3]-s1[1], s1[2]-s1[0]), `${T2.name}  ${ruf(L)} Ruf`, 0);
    add(T2, s2[0], s2[1], Math.atan2(s1[1]-s1[3], s1[0]-s1[2]), `${T1.name}  ${ruf(L)} Ruf`, 0);
  }
  { const [x, z] = PFAD.haupt[1], b = PFAD.haupt[5]; posts.set('pfad', {T:TOWNS[0], gx:x, gz:z, out:Math.atan2(b[1] - z, b[0] - x), fest:true, boards:[{dir:Math.atan2(b[1] - z, b[0] - x), text:`${CAVES[0].name}  ${ruf(PFAD.len)} Ruf`, prio:0}]}); }
  // Sehenswertes in der Nähe: Höhlen, Hochwälder, Titanenwälder, Seen
  const pois = [...CAVES.map(c => ({x:c.x, z:c.z, n:c.name})), ...HOCH.map(h => ({x:h.x, z:h.z, n:h.name})), ...TITAN.map(h => ({x:h.x, z:h.z, n:h.name})), ...LAKES.filter(l => l.r > 25).map(l => ({x:l.x, z:l.z, n:'Zum See'}))];
  for (const P of posts.values()){
    if (P.fest) continue;
    const near = pois.map(o => ({o, d:Math.hypot(o.x - P.gx, o.z - P.gz), a:Math.atan2(o.z - P.gz, o.x - P.gx)})).filter(q => q.d < 1400 && angDiff(q.a, P.out) < 0.9).sort((a,b) => a.d - b.d);
    for (const q of near.slice(0, 2)) P.boards.push({dir:q.a, text:`${q.o.n}  ${ruf(q.d)} Ruf`, prio:1});
  }
  for (const P of posts.values()){
    const g = new THREE.Group(), side = P.out + Math.PI/2, px = P.gx + Math.cos(side)*3.6, pz = P.gz + Math.sin(side)*3.6;
    g.position.set(px, terrH(px, pz), pz); world.add(g); addOb(px, pz, 0.3);
    const post = new THREE.Mesh(cyl(0.1, 0.13, 3.2, 6), postMat); post.position.y = 1.6; post.castShadow = true; g.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.25, 4), mat(0x3a2414)); cap.position.y = 3.3; g.add(cap);
    P.boards.slice(0, 4).forEach((B, i) => {
      const b = new THREE.Group(); b.position.y = 2.75 - i*0.5; b.rotation.y = -B.dir; g.add(b);
      const pl = new THREE.Mesh(boardGeo, boardMat); pl.position.x = 1.2; pl.castShadow = true; b.add(pl);
      const tip = new THREE.Mesh(tipGeo, boardMat); tip.position.x = 2.35; b.add(tip);
      const tm = textMat(B.text);
      for (const s of [1,-1]){ const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.4), tm); f.position.set(1.2, 0, s*0.04); if (s < 0) f.rotation.y = Math.PI; b.add(f); }
    });
  }
}
