#!/bin/bash
# Starts the final measure once the machine is quiet: 1-minute load under 80 and no other measure or verify running.
# Gives up after 3 hours, so it never starts on a day-old state.
for i in $(seq 1 180); do
  load=$(sysctl -n vm.loadavg | awk '{print int($2)}')
  if [ "$load" -lt 80 ] && ! pgrep -f 'scripts/ux/measure.cjs' >/dev/null && ! pgrep -f 'one/verify.cjs' >/dev/null; then
    echo "starting at load $load, $(date +%H:%M)"
    exec "$(dirname "$0")/final-measure-all.sh"
  fi
  sleep 60
done
echo "gave up: machine never quiet for 3 hours"
exit 1
