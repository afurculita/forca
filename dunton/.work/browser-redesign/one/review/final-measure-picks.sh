#!/bin/bash
# Final measure over the 46 chosen designs only (SYNTHESIS § 1 and § 6): reach, gone, measure (+ looks), full verify
# (+ the Settings page), buttons, status.
# Run when every fix is done and `uptime` load is under ~80. Picks: review/final/picks.txt (one comma list).
cd /Users/afurculita/Developer/dunton || exit 1
export NODE_PATH=/Users/afurculita/Developer/workspace/node_modules
OUT=.work/browser-redesign/one/review/final
PICKS=$(cat "$OUT/picks.txt")
uptime > "$OUT/load.log"
step() { local name="$1"; shift; timeout 7200 "$@" > "$OUT/$name.log" 2>&1; echo "$name exit $?"; uptime >> "$OUT/load.log"; }
step reach   node scripts/ux/reach.cjs --variants "$PICKS"
step gone    node scripts/ux/gone.cjs --variants "$PICKS"
step measure node scripts/ux/measure.cjs --variants "$PICKS" --looks --fresh
step verify  node .work/browser-redesign/one/verify.cjs --variants "$PICKS,settings.core"
step buttons node scripts/ux/buttons.cjs --variants "$PICKS"
step status  node scripts/ux/ledger.cjs status
echo "--- reach tail";   tail -6 "$OUT/reach.log"
echo "--- gone tail";    tail -3 "$OUT/gone.log"
echo "--- measure tail"; tail -12 "$OUT/measure.log"
echo "--- verify tail";  tail -4 "$OUT/verify.log"
# Status lists blocked rows for every letter, runner-ups too. Show only the picks (picks.txt writes `06-threads.d`, status `06-threads/d`).
echo "--- blocked picks"
tr ',' '\n' < "$OUT/picks.txt" | sed -E 's/\.([a-i])$/\/\1/' \
  | awk 'NR==FNR { pick[$1] = 1; next } $1 == "blocked" && pick[$2] { print; n++ } END { print (n ? n : "no") " blocked picks" }' - "$OUT/status.log"
