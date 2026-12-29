#!/bin/bash
# Regression: bash tests/alles.sh [Ausgabeordner]   (rund 20 bis 25 Minuten, zwei Ketten gleichzeitig)
# Ordner mit index.html: SPIEL=<Ordner>. Gut ist: 23 x "ENDE 0" und keine Zeile mit FEHLER.
# Braucht Node, Playwright mit Chromium und three.js r149 (wird bei Bedarf geladen, oder Pfad in THREE_JS).
T=$(cd "$(dirname "$0")" && pwd); export AUS=${1:-$(mktemp -d)}; mkdir -p "$AUS"; AUS=$(cd "$AUS" && pwd)
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
if [ -z "$THREE_JS" ]; then
  (cd "$AUS" && npm pack three@0.149.0 >/dev/null 2>&1 && tar xzf three-0.149.0.tgz package/build/three.min.js) || { echo "three.js fehlt"; exit 1; }
  export THREE_JS=$AUS/package/build/three.min.js
fi
cd "${SPIEL:-$T/..}"; : > "$AUS/ende.txt"
# run <Ergebnisname> <Test> <Argumente>
run(){ timeout 280 node "$T/$2.cjs" "${@:3}" > "$AUS/$1.txt" 2>&1; echo "$1 ENDE $?" >> "$AUS/ende.txt"; }
a(){ run ton1 ton . 0 x 480x300 somniden; run ton2 ton . 0 x 481x300 ankunft,schlafhalle,atemzug; run drin drin . 0 x 900x520; run gl1 gl1 .; run akt82 akt82 . 1 x
  run akt86a akt86a . 1 x 960x600; run akt89_2 akt89_2 .; run akt91_2 akt91_2 .; run dev88 dev88_run .; run arch arch .; run fehler fehler .; }
b(){ run ton3 tonb . 0 x 480x300 schlafzone,erwachen,funker; run ton4 tonb . 0 x 480x300 funkspruch,morgen; run mob93 mob93 .; run neu92 neu92 . skip; run akt86b akt86b . 1 x 960x600
  run akt89_1 akt89_1 .; run akt91_1 akt91_1 .; run akt91_3 akt91_3 .; run akt91_4 akt91_4 .; run dev91 dev91 .; run alt82 alt82 . 1 x 960x600 x 12; run smoke smoke .; }
a & b & wait
echo "Ergebnisse: $AUS"; echo "ENDE 0: $(grep -c 'ENDE 0' "$AUS/ende.txt") von 23"
if grep -nE 'FEHLER|!!' "$AUS"/*.txt || grep -v 'ENDE 0' "$AUS/ende.txt"; then exit 1; fi
