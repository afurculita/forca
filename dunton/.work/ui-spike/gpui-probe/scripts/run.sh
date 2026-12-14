#!/bin/zsh
# Spike harness: start the probe with an in-app input script, capture every
# window of the probe for each "SHOT name" line, stop the probe at "DRIVE done".
# usage: PROBE_SCRIPT="..." run.sh <route> <focusfix> <name>
D=${0:a:h:h}
route=$1; fix=$2; name=$3
pid=$($D/scripts/start.sh $route $fix $name)
LOG=$D/logs/$name.log
echo "pid=$pid"
n=0
for i in {1..600}; do
  lines=$(wc -l < $LOG | tr -d ' ')
  if (( lines > n )); then
    sed -n "$((n+1)),${lines}p" $LOG > $D/logs/.chunk-$name; n=$lines
    while IFS= read -r line; do
      case "$line" in
        *"SHOT "*)
          shot=${${line#*SHOT }%% *}
          # Every window of ours, front to back (CGWindowList order).
          osascript -l JavaScript $D/scripts/win.js $pid | grep -v ",33 \|,30 " > $D/evidence/$shot.windows.txt
          k=0
          while read -r wid rect rest; do
            screencapture -x -o -l $wid $D/evidence/$shot-w$k.png; k=$((k+1))
          done < $D/evidence/$shot.windows.txt
          # Plus the screen region of the main (largest) window: shows stacking.
          r=$(awk '{split($2,a,","); if (a[3]*a[4]>m) {m=a[3]*a[4]; r=$2}} END {print r}' $D/evidence/$shot.windows.txt)
          screencapture -x -R $r $D/evidence/$shot-screen.png
          echo "  shot $shot: $k window(s), screen region $r";;
        *"DRIVE done"*) done=1;;
      esac
    done < $D/logs/.chunk-$name
  fi
  [[ -n $done ]] && break
  sleep 0.2
done
rm -f $D/logs/.chunk-$name
kill $pid 2>/dev/null; sleep 1; ps -p $pid >/dev/null && kill -9 $pid
grep -E "DRIVE|FOCUS|PAGE|GPUI_" $LOG > $D/evidence/$name.events.txt
echo "events: evidence/$name.events.txt"
