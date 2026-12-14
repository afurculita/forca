#!/bin/zsh
# Spike helper: start the probe through LaunchServices (so macOS lets it come
# to the front); prints its PID (read from the app's own log line).
# usage: start.sh <route> <focusfix 0|1> <logname> [extra args...]
D=${0:a:h:h}
route=$1; fix=$2; name=$3; shift 3
LOG=$D/logs/$name.log; : > $LOG
open -n --stdout $LOG --stderr $LOG --env PROBE_ROUTE=$route --env PROBE_FOCUS_FIX=$fix --env PROBE_SCRIPT="$PROBE_SCRIPT" $D/GPUIProbe.app --args "$@"
for i in {1..50}; do
  pid=$(grep -m1 -o 'pid=[0-9]*' $LOG | cut -d= -f2)
  [[ -n $pid ]] && break; sleep 0.2
done
echo $pid > $D/logs/$name.pid
echo $pid
