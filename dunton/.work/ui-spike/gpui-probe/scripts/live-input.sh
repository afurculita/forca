#!/bin/zsh
# Part 2 of the GPUI accessibility + real-input probe. Run it while nobody
# touches the keyboard or mouse. It takes over both for about 3-4 minutes.
#
#   scripts/live-input.sh            live run
#   scripts/live-input.sh --dry-run  print every action, change nothing
#
# What it does (route 1 = GPUI Fast composition, both focus fixes on):
#   1. launch the probe and bring it to the front
#   2. real clicks and keys through the window server (CGEventPost at the HID
#      tap): page "abc", GPUI field "xyz", page "123"
#   3. Japanese (Kotoeri Romaji, Hiragana): "nihongo" + space + return, in the
#      GPUI field and then in the page input; screenshots while composing
#   4. VoiceOver on, 10 x VO+Right, record what it says (caption panel text read
#      through AX, plus screenshots); a second pass with Chromium's
#      --force-renderer-accessibility
#   5. quit the probe, restore the input source, VoiceOver off
# Everything is put back by the EXIT trap, also when a step fails or the
# 9.5-minute watchdog fires. It kills only PIDs it started.
set -u
D=${0:a:h:h}
T=$D/scripts/bin/probetool
APP=$D/GPUIProbe.app
DRY=0; VO_ONLY=0
for arg in "$@"; do
  case $arg in
    --dry-run) DRY=1 ;;
    --vo-only) VO_ONLY=1 ;;  # skip the typing and Japanese steps; run VoiceOver only
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done
STAMP=$(date +%Y%m%d-%H%M%S)
OUT=$D/evidence/live-$STAMP; (( DRY )) && OUT=$D/logs/live-dry-$STAMP
mkdir -p $OUT
LOG=$OUT/live.log
PLOG=$OUT/probe.log
JA_MODE=com.apple.inputmethod.Kotoeri.RomajiTyping.Japanese
JA_IM=com.apple.inputmethod.Kotoeri.RomajiTyping
START_S=$SECONDS

say() { print -r -- "[$(printf '%5.1f' $((SECONDS - START_S)))s] $*" | tee -a $LOG; }
# act: a step that changes something. In dry-run it is only printed.
act() { if (( DRY )); then say "DRY would run: $*"; else "$@" >> $LOG 2>&1; fi; }
pause() { (( DRY )) || sleep $1; }

PROBE_PID=""; VO_PID=""; WD_PID=""; CAF_PID=""; CLEANED=0; VO_WAS_ON=0

# ---------- restore everything (EXIT / INT / TERM / HUP) ----------
cleanup() {
  (( CLEANED )) && return; CLEANED=1
  say "cleanup: start"
  # VoiceOver off (only if we turned it on).
  if [[ -n $VO_PID ]]; then
    timeout 5 osascript -e 'tell application "VoiceOver" to quit' >> $LOG 2>&1
    for i in {1..10}; do kill -0 $VO_PID 2>/dev/null || break; sleep 0.5; done
    if kill -0 $VO_PID 2>/dev/null; then say "cleanup: VoiceOver still up; kill $VO_PID"; kill $VO_PID; sleep 2; fi
    kill -0 $VO_PID 2>/dev/null && kill -9 $VO_PID
  fi
  # The probe.
  if [[ -n $PROBE_PID ]]; then
    kill $PROBE_PID 2>/dev/null; sleep 1
    kill -0 $PROBE_PID 2>/dev/null && kill -9 $PROBE_PID
  fi
  # Input source: select the original, disable what we enabled.
  if [[ -n ${ORIG_SRC:-} ]]; then
    [[ $($T tis-current) != $ORIG_SRC ]] && act $T tis-select $ORIG_SRC
    if (( ! DRY )); then
      $T tis-list all > $OUT/tis-after-raw.txt
      for id in $(comm -13 <(grep 'enabled=true' $OUT/tis-before.txt | cut -d' ' -f1 | sort) \
                           <(grep 'enabled=true' $OUT/tis-after-raw.txt | cut -d' ' -f1 | sort)); do
        say "cleanup: disable $id (was not enabled before)"; $T tis-disable $id >> $LOG 2>&1
      done
      $T tis-list all > $OUT/tis-after.txt
      defaults read com.apple.HIToolbox > $OUT/hitoolbox-after.txt 2>&1
      if diff -q <(grep enabled= $OUT/tis-before.txt) <(grep enabled= $OUT/tis-after.txt) >/dev/null; then
        say "cleanup: input sources RESTORED (enabled set identical)"
      else
        say "cleanup: WARNING input sources differ:"; diff <(grep enabled= $OUT/tis-before.txt) <(grep enabled= $OUT/tis-after.txt) | tee -a $LOG
      fi
      diff $OUT/hitoolbox-before.txt $OUT/hitoolbox-after.txt > $OUT/hitoolbox.diff && say "cleanup: HIToolbox prefs identical" || say "cleanup: HIToolbox prefs changed, see hitoolbox.diff"
    fi
    say "cleanup: input source now $($T tis-current) (original $ORIG_SRC)"
  fi
  local vo_now=$(pgrep -x VoiceOver)
  if [[ -n $vo_now && $VO_WAS_ON == 0 ]]; then say "cleanup: WARNING VoiceOver still running pid=$vo_now"; else say "cleanup: VoiceOver state back to start (was_on=$VO_WAS_ON, now=${vo_now:-off})"; fi
  [[ -n $CAF_PID ]] && kill $CAF_PID 2>/dev/null
  [[ -n $WD_PID ]] && { pkill -P $WD_PID 2>/dev/null; kill $WD_PID 2>/dev/null; }
  say "cleanup: done; total $((SECONDS - START_S)) s; evidence in $OUT"
}
trap cleanup EXIT
trap 'say "signal: stopping"; exit 130' INT TERM HUP

# ---------- helpers ----------
shot() {  # shot <name>: the probe window + every display (VoiceOver caption panel)
  (( DRY )) && { say "DRY would screenshot $1"; return; }
  local wid=$(osascript -l JavaScript $D/scripts/win.js $PROBE_PID 2>/dev/null | awk '{split($2,a,","); if (a[3]*a[4]>m) {m=a[3]*a[4]; w=$1}} END {print w}')
  [[ -n $wid ]] && screencapture -x -o -l $wid $OUT/$1-win.png
  screencapture -x $OUT/$1-d1.png $OUT/$1-d2.png $OUT/$1-d3.png
  say "shot $1"
}
mark() { PL0=$(wc -l < $PLOG 2>/dev/null || echo 0); }
since() {  # probe log lines since the last mark (page console, GPUI input, focus)
  (( DRY )) && return
  sed -n "$((PL0 + 1)),\$p" $PLOG | grep -E 'PAGE|GPUI_|FOCUS' | sed 's/^/    probe: /' | tee -a $LOG
}
gpui_value() { (( DRY )) || say "AX GPUI field: $($T windows $PROBE_PID 4 40 | grep -m1 'AXTextField' | cut -c1-160)"; }
front() {
  (( DRY )) && { say "DRY would bring probe to front"; return 0; }
  for i in {1..10}; do
    $T frontmost $PROBE_PID >> $LOG 2>&1
    [[ $(lsappinfo info -only pid "$(lsappinfo front)" | grep -o '[0-9]*') == $PROBE_PID ]] && { say "probe is frontmost"; return 0; }
    sleep 0.5
  done
  say "FAIL: probe would not come to the front"; return 1
}
launch() {  # launch [extra CEF args]
  : > $PLOG
  if (( DRY )); then say "DRY would launch $APP $*"; PROBE_PID=""; return 0; fi
  # --use-mock-keychain: without it CEF asks for the login keychain password
  # ("GPUIProbe wants to use your confidential information"), and that dialog
  # takes secure keyboard input. Part 1 hit this once.
  open -n --stdout $PLOG --stderr $PLOG --env PROBE_ROUTE=composition --env PROBE_FOCUS_FIX=1 $APP --args --use-mock-keychain "$@"
  for i in {1..50}; do PROBE_PID=$(grep -m1 -o 'pid=[0-9]*' $PLOG | cut -d= -f2); [[ -n $PROBE_PID ]] && break; sleep 0.2; done
  for i in {1..60}; do grep -q 'browser created' $PLOG && break; sleep 0.25; done
  sleep 1.5
  say "probe pid=$PROBE_PID ($(grep -m1 -o 'route=[a-z]* focus_fix=[a-z]*' $PLOG))"
}
coords() {  # sets GX GY (GPUI field) and PX PY (page input)
  if (( DRY )); then GX=479; GY=144; PX=467; PY=210; say "DRY coords GPUI=$GX,$GY page=$PX,$PY"; return; fi
  read GX GY <<< "$($T find $PROBE_PID AXTextField 'GPUI text field')"
  # The page is not in GPUI's AX tree; place it from the GPUI root group.
  # Offset measured in part 1: page <input> centre = root origin + (347, 98).
  local root=$($T windows $PROBE_PID 1 5 | grep -m1 'AXGroup' | grep -o 'frame=[0-9,-]*' | cut -d= -f2)
  PX=$(( ${root%%,*} + 347 )); PY=$(( $(echo $root | cut -d, -f2) + 98 ))
  say "coords GPUI field=$GX,$GY page input=$PX,$PY (root $root)"
}
type_step() {  # type_step <name> <x> <y> <text>
  say "== $1: click $2,$3 then type '$4'"
  mark; act $T click $2 $3; pause 0.4; act $T type $4; pause 0.8
  since; gpui_value; shot $1
}
vo_caption() {  # what VoiceOver shows in its caption panel (AX of the VoiceOver process)
  (( DRY )) && return
  local txt=$($T windows $VO_PID 8 80 2>/dev/null | grep -oE '(value|title)="[^"]*"' | grep -v '=""' | tr '\n' ' ')
  say "  VO caption: ${txt:-<none read>}"
  local ph=$(timeout 3 osascript -e 'tell application "VoiceOver" to get content of last phrase' 2>&1)
  say "  VO last phrase (AppleScript): $ph"
}
vo_pass() {  # vo_pass <name>
  say "== $1: VoiceOver on, VO+Right x10"
  if (( DRY )); then say "DRY would start VoiceOver, press ctrl+opt+right x10, screenshot each"; return; fi
  front || return 1
  if [[ -z $VO_PID ]]; then
    timeout 10 osascript -e 'tell application "VoiceOver" to activate' >> $LOG 2>&1
    for i in {1..12}; do VO_PID=$(pgrep -x VoiceOver); [[ -n $VO_PID ]] && break; sleep 0.5; done
    if [[ -z $VO_PID ]]; then  # VoiceOver was off at start, so Cmd+F5 turns it on
      say "osascript did not start VoiceOver; trying Cmd+F5"; $T key cmd+f5
      for i in {1..12}; do VO_PID=$(pgrep -x VoiceOver); [[ -n $VO_PID ]] && break; sleep 0.5; done
    fi
    [[ -z $VO_PID ]] && { say "FAIL: VoiceOver did not start"; return 1; }
    say "VoiceOver pid=$VO_PID"; sleep 4
    $T windows $VO_PID 8 120 > $OUT/$1-vo-windows.txt 2>&1
    # First-run welcome dialog: dismiss it with its own button if present.
    for b in "Use VoiceOver" "Continue" "OK"; do $T press $VO_PID AXButton "$b" >> $LOG 2>&1 && { say "pressed VoiceOver dialog button '$b'"; sleep 2; break; }; done
  fi
  front
  shot $1-00-start; vo_caption
  for n in {01..10}; do
    $T key ctrl+opt+right; sleep 1.6
    say "  step $n"; vo_caption; shot $1-$n
  done
  # One "interact" into the focused group, then 3 more steps.
  $T key ctrl+opt+shift+down; sleep 1.6; say "  interact (VO+Shift+Down)"; vo_caption; shot $1-11-interact
  for n in {12..14}; do $T key ctrl+opt+right; sleep 1.6; say "  step $n"; vo_caption; shot $1-$n; done
  say "  app AX focus now: $($T focused $PROBE_PID | cut -c1-160)"
}

# ---------- 0. preflight (read only) ----------
say "live-input start dry=$DRY out=$OUT"
[[ -x $T ]] || { say "FAIL: build scripts/bin/probetool first"; exit 1; }
[[ $($T trusted) == trusted ]] || { say "FAIL: this terminal has no Accessibility permission; stopping"; exit 1; }
ORIG_SRC=$($T tis-current)
VO_WAS_ON=0; [[ -n $(pgrep -x VoiceOver) ]] && VO_WAS_ON=1
$T tis-list all > $OUT/tis-before.txt
defaults read com.apple.HIToolbox > $OUT/hitoolbox-before.txt 2>&1
say "original input source: $ORIG_SRC; VoiceOver already on: $VO_WAS_ON"
SI=$(ioreg -l -w 0 | grep -o '"kCGSSessionSecureInputPID"=[0-9]*' | head -1)
say "secure input (blocks synthetic keys) held by: ${SI:-nobody}"
for sa in $(pgrep -x SecurityAgent); do
  [[ -n $(osascript -l JavaScript $D/scripts/win.js $sa 2>/dev/null | awk '$3 > 0') ]] && {
    say "STOP: a password dialog (SecurityAgent pid $sa) is open. Answer or close it, then run again."; exit 1; }
done
(( VO_WAS_ON )) && { say "VoiceOver is already on; not touching it. Stopping."; exit 1; }
JA_ENABLED=$(grep "^$JA_IM " $OUT/tis-before.txt | grep -o 'enabled=[a-z]*')
say "Japanese input method $JA_IM: $JA_ENABLED (mode: $(grep "^$JA_MODE " $OUT/tis-before.txt | grep -o 'enabled=[a-z]*'))"
if (( DRY )); then
  [[ $JA_ENABLED != enabled=true ]] && say "DRY plan: enable $JA_IM now; cleanup then disables it (it is not enabled before the run)" \
    || say "DRY plan: $JA_IM already enabled; cleanup leaves it enabled"
  say "DRY plan: select $JA_MODE, later select $ORIG_SRC again"
else
  ( sleep 570; kill -TERM $$ ) & WD_PID=$!
  caffeinate -d -i -w $$ & CAF_PID=$!
fi

# ---------- 1. launch ----------
launch
front || exit 1
coords
shot 01-launched

if (( ! VO_ONLY )); then
# ---------- 2. real input: page, GPUI, page ----------
type_step 02-page-abc $PX $PY abc
type_step 03-gpui-xyz $GX $GY xyz
type_step 04-page-123 $PX $PY 123

# ---------- 3. Japanese ----------
say "== Japanese: enable if needed, select Hiragana"
[[ $JA_ENABLED != enabled=true ]] && act $T tis-enable $JA_IM
act $T tis-enable $JA_MODE
front
act $T tis-select $JA_MODE
pause 0.5
say "input source now: $($T tis-current)"
for target in gpui page; do
  if [[ $target == gpui ]]; then X=$GX; Y=$GY; else X=$PX; Y=$PY; fi
  say "== 05-ja-$target: click $X,$Y, type nihongo, space, return"
  mark; act $T click $X $Y; pause 0.4
  act $T type niho; pause 0.6; shot 05-ja-$target-a-composing-niho
  act $T type ngo; pause 0.6; shot 05-ja-$target-b-composing-nihongo; gpui_value
  act $T key space; pause 0.8; shot 05-ja-$target-c-converted; gpui_value
  act $T key return; pause 0.8; shot 05-ja-$target-d-committed
  since; gpui_value
done
act $T tis-select $ORIG_SRC
say "input source back to: $($T tis-current)"
fi  # end of the steps --vo-only skips

# ---------- 4. VoiceOver ----------
vo_pass 06-vo-stock
# Second pass: Chromium told to build its accessibility tree.
say "== relaunch with --force-renderer-accessibility"
if (( ! DRY )); then kill $PROBE_PID; sleep 1; kill -0 $PROBE_PID 2>/dev/null && kill -9 $PROBE_PID; PROBE_PID=""; fi
launch --force-renderer-accessibility
vo_pass 07-vo-forced

# ---------- 5. done: the EXIT trap restores everything ----------
say "all steps ran"
