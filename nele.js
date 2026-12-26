// ============================================================ Nele und du: kleine Momente am Brunnen von Windherz, höchstens einer am Tag
// Alles ist freiwillig. G.nele = {h: warme Antworten, s: gesehene Momente, tag: letzter Tag, zone: Sekunden in der Schlafzone seit dem letzten Gespräch, paar, freund}
const neleSt = () => G.nele = G.nele || {h:0, s:{}, tag:-1, zone:0};
const neleAbend = () => { const h = hourOf(G.clock); return h >= 17.5 || h < 1; };
const NELE_NAH = 3;   // so viele warme Antworten braucht der letzte Moment
// Wahl: [Knopf, Antwort von Nele (Seiten), Herz]. Die zweite Antwort bleibt immer freundlich
const NELE_MOMENTE = [
  {id:'sorge', wann:A => A.n > 1 && !(A.n === 2 && A.nele) && neleSt().zone > 240,
    s:['Da bist du. Setz dich, du bist ganz grau im Gesicht. Wie lange warst du da drin?', 'Ich wollte nicht zählen. Das habe ich mir abgewöhnt. Und dann stand ich am Tor und habe doch gezählt, die Stunden, bis jemand auf der Straße auftaucht.'],
    w:[['„Ich komme immer zurück.“', ['Das sagen alle. Aber bei dir warte ich auch gern darauf.'], 1], ['„Mir passiert schon nichts.“', ['Mach mir das nicht zu leicht. Iss was, dann schimpfe ich weiter.'], 0]]},
  {id:'brunnen', wann:A => neleAbend() && (A.n > 1 || A.schritt > 4),
    s:['Du bist ja noch wach. Ich auch. Um diese Zeit gehört der Brunnen mir. Die Steine sind noch warm von der Sonne.', 'Dreiundzwanzig bin ich im Frühling geworden. Ohne das Gen ist das schon eine ganze Menge. Und du?', ['Du', 'Du sagst, dass du kaum älter bist, und setzt dich auf den Rand. Eine Weile redet keiner. Es stört nicht.']],
    w:[['„Darf ich öfter kommen?“', ['Der Brunnen ist für alle da. … Ja. Darfst du.'], 1], ['„Ich muss früh los.“', ['Dann schlaf. Einer von uns beiden sollte das können, ohne nachzudenken.'], 0]]},
  {id:'brot', wann:A => !(A.n === 2 && A.nele) && neleSt().s.brunnen,
    s:['Halt still. Du hast ein Blatt im Haar. … Nein, zwei. Bist du durch den Wald gegangen oder der Wald durch dich?', 'Hier, das ist vom Morgen. Die Kruste ist zu dunkel, also ist es ein Geschenk und kein Handel.', ['Du', 'Du beißt hinein. Es ist hart wie ein Dachziegel. Nele beobachtet dich sehr genau.']], gibt:'brotzeit',
    w:[['„Das beste Brot meines Lebens.“', ['Du lügst furchtbar schlecht. Das gefällt mir an dir.'], 1], ['„Damit kann man Wölfe vertreiben.“', ['Raus! Und nimm den Rest mit, für die Wölfe.'], 0]]},
  {id:'traum', wann:A => A.n > 2 && !neleWacht(),
    s:['Ich habe es niemandem erzählt, aber in dem Feld war ich nicht ganz allein. Da war eine Stimme. Weit weg, wie durch eine Wand.', 'Sie hat von Straßen erzählt und von einem Bunker. Langweiliges Zeug eigentlich. Aber ich bin ihr nachgegangen.', 'Adda sagt, du hast an meinem Bett gesessen. Hast du da geredet?'],
    w:[['„Ich hatte Angst um dich.“', ['… Gut, dass ich sitze. Sag so etwas nächstes Mal, wenn ich Mehl an den Händen habe. Dann weiß ich, wohin damit.'], 1], ['„Irgendwer musste ja reden.“', ['Dann danke, Irgendwer. Es hat geholfen.'], 0]]},
  {id:'zaehlen', wann:A => neleAbend() && (A.n > 3 && !neleWacht() || A.n === 3 && ((G.schutz || {}).birkenfeld || (A.schutz || {}).birkenfeld)),
    s:['Weißt du, was ich gestern gemacht habe? Ich habe mich hingelegt und die Augen zugemacht. Ohne vorher allen Gute Nacht zu sagen, für den Fall.', 'Ich könnte jetzt Pläne machen. Richtige. Für nächstes Jahr. Ich weiß gar nicht, wie das geht.', ['Du', 'Ihre Hand liegt neben deiner auf dem Brunnenrand.']],
    w:[['Ihre Hand nehmen', [['Du', 'Sie sagt nichts. Sie zieht die Hand auch nicht weg. Erst als die Laterne ausgeht, steht ihr auf.']], 1], ['„Fang mit morgen an.“', ['Morgen. Gut. Morgen backe ich etwas, das man essen kann.'], 0]]},
  {id:'du', wann:A => A.n > 4 && neleAbend() && !neleSt().freund && neleSt().h >= NELE_NAH,
    s:['Jona schläft. Einfach so, mit offenem Mund. Ich habe trotzdem kurz zugehört, ob sie atmet. Das gewöhne ich mir noch ab.', 'Sie hat mich heute gefragt, warum ich immer zur Straße schaue, wenn es dunkel wird. Da ist mir nichts Kluges eingefallen.', 'Du hast mich geweckt. Dafür habe ich mich bedankt. Das hier ist etwas anderes. Ich will nicht, dass du morgen früh gehst und ich wieder zähle, bis du kommst.'],
    w:[['Nele küssen', [['Du', 'Sie schmeckt nach Salz und ein bisschen nach verbrannter Kruste. Als ihr euch loslasst, ist die Sonne längst hinter dem Dach der Mühle.'], 'Na endlich. Ich dachte schon, ich muss erst wieder einschlafen.', 'Geh ruhig los, wenn du musst. Aber jetzt weißt du, wo du hingehörst. Falls du willst.'], 9], ['„Du bist mir eine liebe Freundin.“', ['… Dann bin ich das. Und zwar eine gute. Freunde bekommen übrigens das dunkle Brot.'], -9]]},
];
function neleMoment(){ const A = G.akt; if (!A || !A.n || akt1(4) || akt3(0) || A.n === 1 && A.schritt < 5) return null; const N = neleSt(); if (N.tag === G.day) return null; return NELE_MOMENTE.find(m => !N.s[m.id] && m.wann(A)) || null; }
// Nach dem letzten Satz: zwei Antworten statt „Weiter“
function neleWahl(ort, m){
  const [wer, text] = [].concat(m.s[m.s.length - 1]).length > 1 ? m.s[m.s.length - 1] : ['Nele', m.s[m.s.length - 1]]; openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">${esc(wer)} <span class="dim">· ${esc(ort)}</span></div><p>${text}</p><div class="menu row" style="flex-wrap:wrap">${m.w.map((w, i) => `<button class="btn" data-akt data-nele="${i}">${w[0]}</button>`).join('')}</div>`;
  talkEl.querySelectorAll('[data-nele]').forEach(b => b.onclick = e => { e.stopPropagation(); const [, antw, herz] = m.w[+b.dataset.nele], N = neleSt(); if (N.s[m.id]) return; N.s[m.id] = 1; N.tag = G.day; N.zone = 0; if (herz === 9) N.paar = 1; else if (herz < 0) N.freund = 1; else N.h += herz;
    if (m.gibt) addItem(m.gibt, 1); updateMarks(); saveGame(false); aktRede('Nele', ort, antw, null, herz === 9 ? 'Ich bleibe noch' : 'Bis bald'); });
}
function neleReden(ort){ const m = neleMoment(); if (!m) return false; if (m.s.length < 2){ neleWahl(ort, m); return true; } aktRede('Nele', ort, m.s.slice(0, -1), () => neleWahl(ort, m), 'Weiter'); return true; }
// Was sie sonst sagt, wenn ihr ein Paar seid (nach dem Ende der Geschichte)
const NELE_PAAR = [['Du bist früh. Oder ich bin spät. Egal, komm her.', 'Ich habe Pläne gemacht. Für nächstes Jahr. Du kommst in fast allen vor.'], ['Jona sagt, du grinst neuerdings beim Kämpfen. Lass das, sonst trifft dich noch ein Wildschwein.', 'Und komm zum Essen. Diesmal ist es nicht verbrannt. Kaum.'], ['Ein Haus in Lunavelle, hat Wenke gesagt. Mit Platz für einen Ofen. Ich habe nur gesagt, ich frage dich.', 'Du musst nicht gleich antworten. Ich warte. Das kann ich inzwischen, ganz ohne zu zählen.']];
const nelePaar = () => !!(G.nele && G.nele.paar);
// Zweimal je Sekunde: Zeit in der Schlafzone merken, Zeichen über Nele an und aus
let neleM = null;
function neleTick(dt){ const N = neleSt(); if (mode === 'over' && redZone(player.pos.x, player.pos.z) > 0.3) N.zone += dt; const m = !!neleMoment(); if (m !== neleM){ neleM = m; updateMarks(); } }
