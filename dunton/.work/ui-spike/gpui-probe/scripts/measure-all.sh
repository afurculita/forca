#!/bin/zsh
# Spike harness: checks 1 and 5 with the shared ui-spike scripts, release build.
D=${0:a:h:h}; S=$D/../scripts; APP=$D/GPUIProbe.app; E=$D/evidence
ANIM=file://$APP/Contents/Resources/anim.html
for route in composition child; do
  PROBE_ROUTE=$route python3 $S/frames.py --app $APP --binary gpui-probe --settle 5 --window 15 \
    --url $ANIM --url-switch --out $E/frames-$route-anim.json --label "gpui-probe $route anim control" > /dev/null 2>&1
  echo "frames anim $route rc=$?"
  PROBE_ROUTE=$route python3 $S/frames.py --app $APP --binary gpui-probe --settle 30 --window 60 \
    --url about:blank --url-switch --out $E/frames-$route-blank.json --label "gpui-probe $route about:blank" > /dev/null 2>&1
  echo "frames blank $route rc=$?"
done
PROBE_ROUTE=composition python3 $S/measure.py --app $APP --binary gpui-probe --settle 60 --window 300 \
  --url about:blank --url-switch --out $E/measure-composition-blank.json --label "gpui-probe composition about:blank" > /dev/null 2>&1
echo "measure composition rc=$?"
PROBE_ROUTE=composition PROBE_PUMP_MAX_MS=1000 python3 $S/measure.py --app $APP --binary gpui-probe --settle 60 --window 300 \
  --url about:blank --url-switch --out $E/measure-composition-pump1000-blank.json --label "gpui-probe composition about:blank, pump cap 1000 ms" > /dev/null 2>&1
echo "measure composition pump1000 rc=$?"
PROBE_ROUTE=child python3 $S/measure.py --app $APP --binary gpui-probe --settle 60 --window 300 \
  --url about:blank --url-switch --out $E/measure-child-blank.json --label "gpui-probe child about:blank" > /dev/null 2>&1
echo "measure child rc=$?"
echo ALLDONE
