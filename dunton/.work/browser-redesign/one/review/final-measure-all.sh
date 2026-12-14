#!/bin/bash
# Final measure over every port and cluster build on one stable core: reach, gone, measure (+ looks), verify, status.
# Run only when every build and checker is done and `uptime` load is under ~80.
cd /Users/afurculita/Developer/dunton || exit 1
export NODE_PATH=/Users/afurculita/Developer/workspace/node_modules
OUT=.work/browser-redesign/one/review/final
mkdir -p "$OUT"
uptime > "$OUT/load.log"
step() { local name="$1"; shift; timeout 7200 "$@" > "$OUT/$name.log" 2>&1; echo "$name exit $?"; uptime >> "$OUT/load.log"; }
step reach   node scripts/ux/reach.cjs
step gone    node scripts/ux/gone.cjs
step measure node scripts/ux/measure.cjs --looks
step verify  node .work/browser-redesign/one/verify.cjs
step status  node scripts/ux/ledger.cjs status
echo "--- reach tail";   tail -15 "$OUT/reach.log"
echo "--- gone tail";    tail -5 "$OUT/gone.log"
echo "--- measure tail"; tail -20 "$OUT/measure.log"
echo "--- verify tail";  tail -12 "$OUT/verify.log"
echo "--- status";       grep -E "blocked|needs review|accepted|^[0-9]+ " "$OUT/status.log" | tail -80
