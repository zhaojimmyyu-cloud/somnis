// Gilde: Witz beginnt, Spieler nimmt die Treppe, danach muss das Spiel weiterlaufen. Dazu: Leben nie über dem Höchstwert, wenn eine Waffe mit Leben abgelegt wird
(teil => { const B = BOT, e = B.ev, P = e('player'), G = e('G'); B.bereit(); e('devLevel')(12); B.ruesten();
  const tuer = e('interact').find(d => d.type === 'enter' && d.kind === 'guild'); e('devHin')(tuer.x, tuer.z + 3); B.schritt(5); e('enterBuilding')(tuer); B.schritt(5); let witze = 0, leer = 0;
  const R = Math.random; Math.random = () => 0.3;   // dann wird nach jedem Witz gelacht
  for (let k = 0; k < 3; k++){ e('buildInteriorFloor')(1); B.schritt(3); e('jokeT = 0, guildJokes(0.01)'); witze++; B.schritt(150); e('buildInteriorFloor')(2); if (!e('inside').patrons.length) leer++; B.schritt(500); }
  Math.random = R; e('say')(undefined, 'Hallo'); B.schritt(3); e('leaveBuilding')(); B.schritt(5); e('enterDungeon')(e('CAVES')[1], 2); B.schritt(5);   // im Dorf heilt es und begrenzt ohnehin
  const uid = 987654; G.gear.push({uid, t:G.gear.find(g => g.uid === G.equip.weapon).t, r:0, b:{hp:200}}); const alt = G.equip.weapon; G.equip.weapon = uid; P.hp = e('maxHp')(); const vor = P.hp; G.altW = alt; P.atk = 0; e('swapWeapon')(); B.schritt(3);
  if (P.hp > e('maxHp')() + 1) B.fund('Kaputter Wert', `Leben ${P.hp} von ${e('maxHp')()} nach Waffenwechsel`, ''); if (vor <= e('maxHp')()) B.fund('Prüfung taugt nichts', 'Leben war vorher nicht höher', '');
  return {witze, leer, vor, nach:P.hp, hoechst:e('maxHp')()}; })
