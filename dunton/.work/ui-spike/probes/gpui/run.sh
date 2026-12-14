#!/bin/zsh
# Harness: launches GpuiProbe.app through LaunchServices (so it may activate),
# takes the screenshots the app asks for, and samples ps at idle start/end.
D=${0:a:h}; LOG=$D/run.log; IDLE=${1:-60}
: > $LOG; rm -f $D/shots/*.png(N) $D/shots/*.done(N); mkdir -p $D/shots
cp -f $D/target/release/gpui_probe $D/GpuiProbe.app/Contents/MacOS/gpui_probe
open -n --stdout $LOG --stderr $LOG --env PROBE_IDLE_SECS=$IDLE $D/GpuiProbe.app
n=0; pid=""
for i in {1..1500}; do
  lines=$(wc -l < $LOG | tr -d ' ')
  if (( lines > n )); then
    sed -n "$((n+1)),${lines}p" $LOG > $D/.chunk; n=$lines
    while IFS= read -r line; do
      print -r -- "$line"
      case "$line" in
        *"] pid="*) pid=${line##*pid=} ;;
        *"SHOT "*" -W "*) a=${line#*SHOT }; f=${a%% *}; wn=${a##* }; r=$(osascript -l JavaScript $D/wb.js $wn); screencapture -x -R $r $D/shots/$f; print -r -- "  harness: screencapture -R $r (window $wn) -> shots/$f rc=$?"; touch $D/shots/$f.done ;;
        *"SHOT "*) a=${line#*SHOT }; f=${a%% *}; rest=(${=a#* }); screencapture -x $rest $D/shots/$f; print -r -- "  harness: screencapture $rest -> shots/$f rc=$?"; touch $D/shots/$f.done ;;
        *IDLE_T5*) print -r -- "  harness: idle t+5s ps time,rss(kb) = $(ps -o time=,rss= -p $pid)"; sleep 60; print -r -- "  harness: idle t+65s ps time,rss(kb) = $(ps -o time=,rss= -p $pid)"; [[ -n $PROBE_SAMPLE ]] && { sample $pid 10 -file $D/idle-sample.txt >/dev/null 2>&1; print -r -- "  harness: wrote idle-sample.txt (10 s stack sample)"; } ;;
        *IDLE_START*|*IDLE_END*) print -r -- "  harness: ps time,rss(kb),%cpu = $(ps -o time=,rss=,%cpu= -p $pid)" ;;
      esac
    done < $D/.chunk
  fi
  grep -q 'DONE quitting' $LOG && break
  sleep 0.2
done
rm -f $D/.chunk
sleep 1; ps -p $pid >/dev/null 2>&1 && print "harness: app $pid still running" || print "harness: app $pid exited"
