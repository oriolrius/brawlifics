#!/usr/bin/env bash
# Take the screenshots of the manual for one language with agent-browser.
#
#   scripts/screenshots.sh <base-url> <ca|es|en> <out-dir>
#   scripts/screenshots.sh https://brawlifics.riusbarbera.family es docs/es/img
#
# It creates two rooms, registers two bot players (Anna, Pau), plays a race in
# the browser as "Marc" and deletes the rooms at the end. Other rooms stay as
# they are, but they can show in the backoffice screenshots.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="${1:?base url}"; LANG_="${2:?ca|es|en}"; OUT="${3:?out dir}"
mkdir -p "$OUT"
case "$LANG_" in
  ca) ROOM=classe4t; NEW=classe1r ;;
  es) ROOM=clase4b;  NEW=clase1a ;;
  en) ROOM=class4b;  NEW=class1a ;;
  *) echo "language must be ca, es or en" >&2; exit 2 ;;
esac
P() { agent-browser --session "shots-$LANG_-p" "$@"; }   # player browser
T() { agent-browser --session "shots-$LANG_-t" "$@"; }   # teacher browser
SHOT() { "$1" screenshot "$OUT/$2" >/dev/null; echo "  $2"; }
EVAL() { "$1" eval "$2" >/dev/null; }

cleanup() {
  for g in "$ROOM" "$NEW"; do curl -s -o /dev/null -X DELETE "$BASE/api/game/$g" || true; done
  P close >/dev/null 2>&1 || true
  T close >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

echo "[$LANG_] rooms and bot players"
curl -sf -o /dev/null -X POST "$BASE/api/game" -H 'content-type: application/json' \
  -d "{\"game_id\":\"$ROOM\",\"profile\":\"3r-4t\"}"
uv run -q python - "$BASE" "$ROOM" <<'EOF'
import logging, sys
logging.disable(logging.INFO)
import httpx
sys.path.insert(0, ".")
from brawlifics.lib.human import solve
base, room = sys.argv[1], sys.argv[2]
h = httpx.Client(base_url=base, timeout=15)
for name, img in (("Anna", "images/bs_run02.gif"), ("Pau", "images/bs_run03.gif")):
    payload = solve(h.get("/api/human-check").json())
    r = h.post("/api/players", json={"name": name, "game_id": room, "image_path": img, "altcha": payload})
    r.raise_for_status()
EOF

echo "[$LANG_] player pages"
P set viewport 1280 800 >/dev/null
P open "$BASE/?lang=$LANG_" >/dev/null; sleep 2
EVAL P "(() => { localStorage.clear(); localStorage.setItem('lang','$LANG_'); document.getElementById('room').value='$ROOM'; return 1; })()"
SHOT P 01-inici.png
P open "$BASE/gallery?back=/game/$ROOM" >/dev/null; sleep 3
EVAL P "(() => { const it=[...document.querySelectorAll('.gallery-item')].find(d => d.querySelector('img').src.includes('bs_run01')); it.click(); return 1; })()"
SHOT P 02-galeria.png
P open "$BASE/game/$ROOM" >/dev/null; sleep 4
EVAL P "(() => { document.getElementById('name').value='Marc'; return 1; })()"
SHOT P 03-nom.png
EVAL P "(() => { document.querySelector('#name-modal .button.ok, .ldcv .button.ok').click(); return 1; })()"
sleep 4
SHOT P 04-esperant.png

echo "[$LANG_] teacher pages"
T set viewport 1280 1080 >/dev/null
T open "$BASE/backoffice/?lang=$LANG_#nova" >/dev/null; sleep 3
EVAL T "(() => { document.querySelector('.age-chip[data-age=\"9\"]').click(); return 1; })()"
sleep 2
SHOT T 05-backoffice.png
EVAL T "(() => { document.querySelector('.age-chip[data-age=\"6\"]').click(); return 1; })()"
sleep 1.5
EVAL T "(() => { document.querySelector('#add-room-form .name').value='$NEW'; document.querySelector('.bo-create').click(); return 1; })()"
sleep 3
SHOT T 06b-qr.png
EVAL T "(() => { document.getElementById('qr-close').click(); window.scrollTo(0, 0); return 1; })()"

echo "[$LANG_] race"
curl -sf -o /dev/null -X POST "$BASE/api/game/$ROOM"
sleep 3
ANSWER="(() => { const b = document.getElementById('challenge_submit_button'); if (b.disabled) return 0; const c = localStorage.getItem('challenge'); document.getElementById('answer').value = String(Brawlifics.solveChallenge(c, document.challengeUnits)); b.click(); return 1; })()"
POSITION="(() => { try { return JSON.parse(localStorage.getItem('game')).players.Marc.position; } catch (e) { return 0; } })()"
# Answer until Marc reaches a position (the answer box is off while the runner moves).
answer_until() {
  for _ in $(seq 1 40); do
    [ "$(P eval "$POSITION" | tr -dc '0-9.' | cut -d. -f1)" -ge "$1" ] 2>/dev/null && return 0
    EVAL P "$ANSWER"; sleep 1.5
  done
  echo "Marc did not reach position $1" >&2; return 1
}
answer_until 5; sleep 3
SHOT P 07-carrera.png
T set viewport 1280 900 >/dev/null; sleep 1.5
SHOT T 06-sales.png
answer_until 10; sleep 3
SHOT P 08-guanyador.png
echo "[$LANG_] done -> $OUT"
