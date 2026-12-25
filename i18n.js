// ============================================================ Sprachen (Deutsch / English)
// Übersetzt Menüs, Knöpfe und Anzeigen automatisch im ganzen Dokument. Texte der Figuren folgen später.
const LANGS = {de:'Deutsch', en:'English'};
const LANG = (settings.lang && LANGS[settings.lang]) ? settings.lang : 'de';
const TR_EN = {
  // Start & Menüs
  'Weiterspielen':'Continue','Neues Abenteuer':'New Adventure','Optionen':'Options','Steuerung':'Controls','Zurück':'Back','Abbrechen':'Cancel','Ja, neu beginnen':'Yes, start over','Neues Abenteuer beginnen?':'Start a new adventure?','Neues Spiel?':'New game?',
  'Musik':'Music','Effekte':'Effects','Erzähler':'Narrator','Schatten':'Shadows','Touch-Steuerung':'Touch controls','Spielstand':'Save game','löschen':'delete','wiederherstellen':'restore','Sprache':'Language',
  'Menü':'Menu','Karte':'Map','Status':'Stats','Inventar':'Inventory','Touch aus':'Touch off','Touch an':'Touch on','Touch':'Touch','Spiel speichern':'Save game','Zum Hauptmenü':'Main menu','Pausiert':'Paused','Du bist gefallen':'You have fallen','Weltkarte':'World map',
  'Welt wird geladen …':'Loading world …','Lade 3D-Engine …':'Loading 3D engine …','Dein Spielstand wird in diesem Browser gespeichert.':'Your progress is saved in this browser.','☁ Dein Spielstand wird im Browser und in deinem Claude-Konto gespeichert.':'☁ Your progress is saved in this browser and your Claude account.',
  '🎬 Filmarchiv':'🎬 Film archive','Tippen oder Leertaste: überspringen':'Tap or Space: skip',
  // Hilfe
  'Laufen':'Move','Links ziehen':'Drag left side','Aktion':'Action','Rollen':'Roll','Waffe wechseln':'Switch weapon','System':'System','Hinweise ausblenden':'Hide hints',
  'Tastatur & Maus':'Keyboard & mouse','Laufen (auch Pfeiltasten)':'Move (arrow keys too)','Linksklick':'Left click','Rechtsklick':'Right click','Leertaste':'Space','Maus':'Mouse','Zielen':'Aim','Tipps':'Tips','Diese Hilfe':'This help','Menü / Fenster schließen':'Menu / close window','Schwerer Schlag':'Heavy strike','Wirbelschlag (rundherum)':'Whirlwind (all around)','Schildstoß (betäubt)':'Shield bash (stuns)','Ausweichrolle':'Dodge roll','Heiltrank trinken':'Drink healing potion','Waffe wechseln (z. B. Bogen ↔ Schwert)':'Switch weapon (e.g. bow ↔ sword)','Aufs Pferd / absteigen':'Mount / dismount','Kombo-Angriff (halten = weiter schlagen)':'Combo attack (hold to keep striking)','Laufen (linke Bildschirmhälfte)':'Move (left half of screen)','Kombo, zielt automatisch':'Combo, auto-aims','Schwer, Wirbel, Schild':'Heavy, whirl, shield','Ausweichen':'Dodge','Heil-, Ausdauer-, Krafttrank':'Healing, stamina, strength potion','Antippen öffnet die Karte':'Tap to open the map','Blendet Joystick & Knöpfe aus/ein':'Shows/hides joystick & buttons','Skills':'Skills',
  // Leiste
  'Schwert':'Sword','Schwer':'Heavy','Wirbel':'Whirl','Schild':'Shield','Rolle':'Roll','Heilung':'Heal','Wechseln':'Switch','Bogen':'Bow','Stab':'Staff','Sterne':'Stars','Dolche':'Daggers','Sporen':'Spur','Trank':'Potion','Angriff':'Attack','Pferd':'Horse','Axt':'Axe','Hammer':'Hammer','Speer':'Spear',
  // Inventar & Status
  'Quests':'Quests','Katalog':'Catalog','Kopf':'Head','Brust':'Chest','Beine':'Legs','Füße':'Feet','Rücken':'Back','Hüfte':'Belt','Waffe':'Weapon','Zweitwaffe (X)':'Off-hand (X)','Ring':'Ring','Amulett':'Amulet','Anlegen':'Equip','Ablegen':'Unequip','Angelegt':'Equipped','Als Zweitwaffe':'As off-hand','Als Hauptwaffe':'As main weapon','Aus Zweitslot nehmen':'Remove from off-hand','Wegwerfen':'Discard','Benutzen':'Use','Dein Rucksack':'Your backpack','leer':'empty',
  'Leben':'Health','Ausdauer':'Stamina','Schaden':'Damage','Rüstung':'Armor','Krit':'Crit','Tempo':'Speed','Gold':'Gold','Name':'Name','Titel':'Title','Aussehen':'Appearance','Zufällig':'Random','Fertig':'Done','Besiegte Gegner':'Defeated enemies','Geschichte':'Story',
  'Stärke':'Strength','Geschick':'Dexterity','Intelligenz':'Intelligence','Vitalität':'Vitality','Glück':'Luck',
  'Erschaffe deinen Charakter':'Create your character','Abenteuer beginnen':'Begin adventure',
  // Händler & Dialoge
  'Kaufen':'Buy','Verkaufen':'Sell','Herstellen':'Craft','Annehmen':'Accept','Später':'Later','Danke':'Thanks','Danke!':'Thanks!','Schließen':'Close','Auf Wiedersehen':'Goodbye','Nein danke':'No thanks','Bin dran!':'On it!','Belohnung nehmen':'Take reward','Belohnungen abholen':'Collect rewards','Registrieren':'Register','Aushängebrett':'Notice board','Dein Gold:':'Your gold:','Verkauft':'Sold','Nichts zu verkaufen.':'Nothing to sell.','Meisterstücke':'Masterworks','Raritäten':'Rarities','Selbst herstellen lassen':'Have it crafted','Verzaubern':'Enchant','✦ Verzaubern':'✦ Enchant','✦ Verzauberungstisch':'✦ Enchanting table','Bücher zu kaufen':'Books for sale','noch keine Verzauberung':'no enchantment yet','Somniden-Lexikon':'Somnid lexicon','Lager':'Storage','Kopfgeld kassieren':'Collect bounty','Heilen lassen (kostenlos)':'Get healed (free)','Dein Pferd':'Your horse','Karte öffnen':'Open map',"Los geht's!":"Let's go!",'Eingang · Ebene 1':'Entrance · Floor 1',
  'Körper':'Body','Statur':'Build','Größe':'Height','Haut':'Skin','Frisur':'Hair','Haarfarbe':'Hair color','Bart':'Beard','Ohren':'Ears','Augen':'Eyes','Augenfarbe':'Eye color','Oberteil':'Top','Hose':'Trousers','Männlich':'Male','Weiblich':'Female','Schlank':'Slim','Normal':'Normal','Kräftig':'Sturdy','Klein':'Small','Mittel':'Medium','Groß':'Tall','Kurz':'Short','Lang':'Long','Zopf':'Braid','Dutt':'Bun','Wild':'Wild','Seitenscheitel':'Side part','Glatze':'Bald','Kein Bart':'No beard','Stoppeln':'Stubble','Kinnbart':'Goatee','Vollbart':'Full beard','Rund':'Round','Kleine Spitzen':'Small points','Spitz':'Pointed','Dein Name':'Your name',
  '🔊 Tippe irgendwo, um die Musik zu starten':'🔊 Tap anywhere to start the music',
  'Heute Nacht: Blutmond':'Tonight: Blood Moon','Blutmond!':'Blood Moon!','Z z z …':'Z z z …',
};
const TR_RX = [
  [/^(.+) · sicherer Ort$/, '$1 · safe place'], [/^Wildnis$/, 'Wilderness'], [/^(.+) · Ebene (\d+)$/, '$1 · Floor $2'], [/^Ebene (\d+)$/, 'Floor $1'],
  [/^Ausdauer (\d+)$/, 'Stamina $1'], [/^Müdigkeit (\d+) %$/, 'Drowsiness $1 %'], [/^Tag (\d+)$/, 'Day $1'], [/^· (\d+:\d+) Uhr$/, '· $1'], [/^(\d+:\d+) Uhr$/, '$1'], [/^Tag (\d+) · (\d+:\d+) Uhr$/, 'Day $1 · $2'], [/^Vollmond in (\d+) Tag(en)?$/, 'Full moon in $1 day(s)'],
  [/^Zunehmender Mond$/, 'Waxing moon'], [/^Abnehmender Mond$/, 'Waning moon'], [/^Vollmond$/, 'Full moon'], [/^Neumond$/, 'New moon'],
  [/^⇄ (.+)$/, m => '⇄ ' + (TR_EN[m.slice(2)] || m.slice(2))], [/^Dein Gold: (\d+)$/, 'Your gold: $1'],
];
function trText(s){
  const t = s.trim(); if (!t) return null;
  if (TR_EN[t]) return s.replace(t, TR_EN[t]);
  for (const [rx, rep] of TR_RX) if (rx.test(t)) return s.replace(t, typeof rep === 'function' ? rep(t) : t.replace(rx, rep));
  // zusammengesetzte Texte wie „Zunehmender Mond · Vollmond in 1 Tag“
  if (t.includes(' · ')){ const parts = t.split(' · '), out = parts.map(p => { const r = trText(p); return r ? r.trim() : p; }); if (out.some((p, i) => p !== parts[i])) return s.replace(t, out.join(' · ')); }
  return null;
}
function trNode(root){
  if (LANG === 'de' || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = root; n; n = w.nextNode()){
    if (n.nodeType === 3){ const r = trText(n.nodeValue); if (r && r !== n.nodeValue) n.nodeValue = r; }
    else if (n.nodeType === 1){ if (n.title){ const r = trText(n.title); if (r) n.title = r; } if (n.placeholder){ const r = trText(n.placeholder); if (r) n.placeholder = r; } }
  }
}
if (LANG !== 'de'){
  document.documentElement.lang = LANG;
  trNode(document.body);
  new MutationObserver(ms => { for (const m of ms){ if (m.type === 'characterData'){ const r = trText(m.target.nodeValue); if (r && r !== m.target.nodeValue) m.target.nodeValue = r; } else for (const n of m.addedNodes) trNode(n); } }).observe(document.body, {childList:true, subtree:true, characterData:true});
}
