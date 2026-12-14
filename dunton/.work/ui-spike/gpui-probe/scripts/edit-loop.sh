#!/bin/zsh
# Spike harness: check 6. Three incremental debug builds, each after a
# one-line change to the GPUI top bar's label. Edits the line, then edits it back.
D=${0:a:h:h}; F=$D/src/main.rs; LOG=$D/logs/edit-loop.log; : > $LOG
ORIG='const TOP_BAR_LABEL: &str = "Dunton GPUI probe";'
grep -qF "$ORIG" $F || { echo "label line not found"; exit 1; }
nice -n 10 cargo build --manifest-path $D/Cargo.toml >> $LOG 2>&1   # warm: start from an up-to-date build
for i in 1 2 3; do
  sed -i '' "s/^const TOP_BAR_LABEL: &str = .*/const TOP_BAR_LABEL: \&str = \"Dunton GPUI probe v$i\";/" $F
  t0=$(python3 -c 'import time;print(time.time())')
  nice -n 10 cargo build --manifest-path $D/Cargo.toml >> $LOG 2>&1; rc=$?
  t1=$(python3 -c 'import time;print(time.time())')
  \cp -f $D/target/debug/gpui-probe $D/GPUIProbe.app/Contents/MacOS/gpui-probe
  t2=$(python3 -c 'import time;print(time.time())')
  printf "run %d: cargo build %.2f s, plus copy into bundle %.2f s, rc=%d\n" $i $((t1-t0)) $((t2-t0)) $rc
done
sed -i '' 's/^const TOP_BAR_LABEL: .*/const TOP_BAR_LABEL: \&str = "Dunton GPUI probe";/' $F
grep -qF "$ORIG" $F && echo "label restored"
