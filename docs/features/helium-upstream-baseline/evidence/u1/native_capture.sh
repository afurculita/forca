#!/bin/bash
set -euo pipefail
umask 077
PATH='/usr/bin:/bin:/usr/sbin:/sbin'
export PATH
IFS=$'\n\t'

# Sourceable process controller. Sourcing returns before ceremony argument parsing;
# tests inject only these absolute tool/path variables and exercise this exact code.
u1_monotonic() { /usr/bin/python3 -c 'import time; print(time.clock_gettime(time.CLOCK_MONOTONIC))'; }
u1_deadline_after() { /usr/bin/perl -e 'print $ARGV[0]+$ARGV[1],qq(\n)' "$(u1_monotonic)" "$1"; }
u1_remaining() { /usr/bin/perl -e '$v=$ARGV[0]-$ARGV[1]; exit 124 if $v<=0; print $v,qq(\n)' "$1" "$(u1_monotonic)"; }
u1pc_deadline_after() { u1_deadline_after "$1"; }
u1pc_remaining() { u1_remaining "$1"; }
u1pc_inspect() {
  "$u1pc_python" - "$u1pc_ps" "$staged_app" "$u1pc_open" "$@" <<'PY'
import ctypes,os,struct,subprocess,sys
ps,app,open_tool,mode,*expected=sys.argv[1:]
app=os.path.realpath(app)
if not os.path.isabs(app) or not os.path.isdir(app): raise SystemExit(70)

def executable_path(pid):
 if sys.platform=="darwin":
  libproc=ctypes.CDLL("/usr/lib/libproc.dylib",use_errno=True)
  libproc.proc_pidpath.argtypes=(ctypes.c_int,ctypes.c_void_p,ctypes.c_uint32)
  libproc.proc_pidpath.restype=ctypes.c_int
  buffer=ctypes.create_string_buffer(4096)
  length=libproc.proc_pidpath(pid,buffer,len(buffer))
  if length<=0: raise ProcessLookupError(pid)
  raw=os.fsdecode(buffer.raw[:length])
 else:
  raw=os.readlink("/proc/%d/exe"%pid)
 if not os.path.isabs(raw): raise RuntimeError("non-absolute executable image")
 return os.path.realpath(raw)

def process_argv(pid):
 if sys.platform!="darwin":
  with open("/proc/%d/cmdline"%pid,"rb") as stream: raw=stream.read(1048577)
  if len(raw)>1048576 or not raw.endswith(b"\0"): raise RuntimeError("invalid argv")
  return [os.fsdecode(value) for value in raw[:-1].split(b"\0")]
 libc=ctypes.CDLL(None,use_errno=True)
 libc.sysctl.argtypes=(ctypes.POINTER(ctypes.c_int),ctypes.c_uint,ctypes.c_void_p,
                       ctypes.POINTER(ctypes.c_size_t),ctypes.c_void_p,ctypes.c_size_t)
 # CTL_KERN, KERN_PROCARGS2, pid
 mib=(ctypes.c_int*3)(1,49,pid); size=ctypes.c_size_t()
 if libc.sysctl(mib,3,None,ctypes.byref(size),None,0)!=0 or not 0<size.value<=1048576:
  raise ProcessLookupError(pid)
 buffer=ctypes.create_string_buffer(size.value)
 if libc.sysctl(mib,3,buffer,ctypes.byref(size),None,0)!=0: raise ProcessLookupError(pid)
 raw=buffer.raw[:size.value]
 if len(raw)<4: raise RuntimeError("invalid argv")
 argc=struct.unpack_from("i",raw)[0]
 if not 0<argc<=4096: raise RuntimeError("invalid argc")
 offset=4; end=raw.find(b"\0",offset)
 if end<0: raise RuntimeError("missing exec path")
 offset=end+1
 while offset<len(raw) and raw[offset]==0: offset+=1
 argv=[]
 for _ in range(argc):
  end=raw.find(b"\0",offset)
  if end<0: raise RuntimeError("truncated argv")
  argv.append(os.fsdecode(raw[offset:end])); offset=end+1
 return argv

def inspect(pid,need_argv):
 group=os.getpgid(pid); image=executable_path(pid); argv=process_argv(pid) if need_argv else None
 if os.getpgid(pid)!=group or executable_path(pid)!=image: raise RuntimeError("process changed")
 return group,image,argv

def contained(image):
 try: return image!=app and os.path.commonpath((app,image))==app
 except ValueError: return False

def process_class(image,argv):
 if image==open_tool and argv==[open_tool,"-W","-n",app]: return "open"
 if contained(image): return "app"
 return "other"

if mode=="snapshot":
 rows=subprocess.run([ps,"-axo","pid=,stat="],check=True,capture_output=True,text=True,timeout=5).stdout.splitlines()
 for row in rows:
  fields=row.strip().split(None,1)
  if len(fields)!=2 or not fields[0].isdigit() or fields[1].startswith("Z"): continue
  pid=int(fields[0])
  try: group,image,argv=inspect(pid,False)
  except (OSError,ProcessLookupError): continue
  except RuntimeError:
   try: possible=contained(executable_path(pid))
   except (OSError,ProcessLookupError): possible=False
   if possible: raise SystemExit(70)
   continue
  if process_class(image,argv)=="app":
   print("%d:%d:%s"%(pid,group,os.fsencode(image).hex()))
elif mode=="identity":
 if len(expected)!=4: raise SystemExit(70)
 pid_text,wanted_group,wanted_image,wanted_class=expected
 if not pid_text.isdigit() or not wanted_group.isdigit(): raise SystemExit(1)
 try: group,image,argv=inspect(int(pid_text),wanted_class=="open")
 except (OSError,ProcessLookupError,RuntimeError): raise SystemExit(1)
 if group!=int(wanted_group) or process_class(image,argv)!=wanted_class: raise SystemExit(1)
 if wanted_class=="app" and os.fsencode(image).hex()!=wanted_image: raise SystemExit(1)
else: raise SystemExit(70)
PY
}
u1pc_snapshot() { u1pc_inspect snapshot; }
u1pc_track_candidates() {
  local snapshot row pid group image known value
  snapshot=$(u1pc_snapshot) || return 1
  while IFS= read -r row; do
    [[ -n $row ]] || continue
    pid=${row%%:*}; row=${row#*:}; group=${row%%:*}; image=${row#*:}; known=0
    for value in "${u1pc_pids[@]-}"; do [[ $value == "$pid" ]] && known=1; done
    if [[ $known -eq 0 ]]; then
      u1pc_pids+=("$pid"); u1pc_groups+=("$group"); u1pc_images+=("$image"); u1pc_kinds+=("app")
    fi
  done <<< "$snapshot"
}
u1pc_identity() {
  local pid=$1 expected_group=$2 expected_image=$3 kind=$4
  u1pc_inspect identity "$pid" "$expected_group" "$expected_image" "$kind"
}
u1pc_absent() {
  local snapshot
  u1pc_track_candidates || return 1
  snapshot=$(u1pc_snapshot) || return 1
  [[ -z $snapshot ]] || return 1
  local pid state
  for pid in "${u1pc_pids[@]-}"; do
    state=$("$u1pc_ps" -p "$pid" -o stat= 2>/dev/null) || continue
    [[ -z $state || $state == Z* ]] || return 1
  done
}
u1pc_leader_running() {
  local state
  state=$("$u1pc_ps" -p "$u1pc_launch_pid" -o stat= 2>/dev/null) || return 1
  [[ -n $state && $state != Z* ]]
}
u1pc_pid_running() {
  local state
  state=$("$u1pc_ps" -p "$1" -o stat= 2>/dev/null) || return 1
  [[ -n $state && $state != Z* ]]
}
u1pc_signal() {
  local signal_name=$1 index pid group
  for ((index=0; index<${#u1pc_pids[@]}; index++)); do
    pid=${u1pc_pids[$index]}; group=${u1pc_groups[$index]}
    u1pc_pid_running "$pid" || continue
    u1pc_identity "$pid" "$group" "${u1pc_images[$index]}" "${u1pc_kinds[$index]}" || return 1
    if [[ $pid == "$group" ]]; then "$u1pc_kill" "-$signal_name" -- "-$group" 2>/dev/null || true
    else "$u1pc_kill" "-$signal_name" "$pid" 2>/dev/null || true; fi
  done
}
u1pc_terminate() {
  u1pc_forced=1; u1pc_track_candidates || return 1; u1pc_signal TERM || return 1
  local deadline
  deadline=$(u1pc_deadline_after "$u1pc_term_grace")
  while ! u1pc_absent; do u1pc_remaining "$deadline" >/dev/null || break; "$u1pc_sleep" 0.05; done
  if ! u1pc_absent; then u1pc_signal KILL || return 1; fi
  if ! u1pc_leader_running; then
    local restore_errexit=0
    [[ $- == *e* ]] && restore_errexit=1
    set +e; wait "$u1pc_launch_pid" 2>/dev/null
    [[ $restore_errexit -eq 1 ]] && set -e
  fi
  deadline=$(u1pc_deadline_after "$u1pc_kill_grace")
  while ! u1pc_absent; do u1pc_remaining "$deadline" >/dev/null || return 1; "$u1pc_sleep" 0.05; done
}
# Production command (the source-only test harness replaces the tool path):
# /usr/bin/open -W -n "$staged_app"
u1pc_start() {
  local snapshot
  snapshot=$(u1pc_snapshot) || return 70
  [[ -z $snapshot ]] || return 70
  u1pc_launch_deadline=$(u1pc_deadline_after "$launch_timeout_seconds")
  "$u1pc_open" -W -n "$staged_app" >/dev/null 2>&1 &
  u1pc_launch_pid=$!
  u1pc_launch_group=$("$u1pc_python" -c 'import os,sys; print(os.getpgid(int(sys.argv[1])))' "$u1pc_launch_pid") || return 70
  u1pc_pids+=("$u1pc_launch_pid"); u1pc_groups+=("$u1pc_launch_group")
  u1pc_images+=(""); u1pc_kinds+=("open")
  u1pc_identity "$u1pc_launch_pid" "$u1pc_launch_group" "" open || return 70
}
u1pc_wait() {
  local result restore_errexit=0
  while u1pc_leader_running; do
    u1pc_track_candidates || return 70
    u1pc_remaining "$u1pc_launch_deadline" >/dev/null || { u1pc_terminate || return 70; return 124; }
    "$u1pc_sleep" 0.05
  done
  [[ $- == *e* ]] && restore_errexit=1
  set +e; wait "$u1pc_launch_pid"; result=$?
  [[ $restore_errexit -eq 1 ]] && set -e
  [[ $u1pc_forced -eq 0 ]] || return 124
  u1pc_absent || return 70
  return "$result"
}
u1pc_remove_stage() {
  [[ $stage_root == "$shared_root"/* && $stage_root != "$shared_root" && -d $stage_root && ! -L $stage_root ]] || return 1
  u1pc_absent || return 1
  u1_require_identity "$shared_root" "$shared_identity" directory || return 1
  u1_require_identity "$stage_root" "$stage_identity" directory || return 1
  u1_require_identity "$staged_app" "$app_identity" directory || return 1
  /bin/rm -R -- "$stage_root" || return 1
  [[ ! -e $stage_root && ! -L $stage_root ]] && u1_require_identity "$shared_root" "$shared_identity" directory
}

# Exact production commands (the source-only test substitutes one absolute binary):
# /usr/bin/security find-generic-password -s 'Helium Storage Key' -a Helium
# /usr/bin/security delete-generic-password -s 'Helium Storage Key' -a Helium
u1q12_find_item() { "${u1_security:-/usr/bin/security}" find-generic-password -s 'Helium Storage Key' -a Helium >/dev/null 2>&1; }
u1q12_delete_item() { "${u1_security:-/usr/bin/security}" delete-generic-password -s 'Helium Storage Key' -a Helium >/dev/null 2>&1; }
u1q12_cleanup_exact() {
  local preserved_status=$1 evidence_path=$2 delete_rc=0 final_find_rc=0
  u1q12_delete_item || delete_rc=$?
  u1q12_find_item || final_find_rc=$?
  /usr/bin/python3 - "$evidence_path" "$preserved_status" "$delete_rc" "$final_find_rc" <<'PY' || return 70
import json,os,sys
p,status,delete_rc,find_rc=sys.argv[1:]
value={"schema":"dunton-helium-u1-keychain-abnormal-cleanup/v1","preserved_status":int(status),"delete_rc":int(delete_rc),"final_find_rc":int(find_rc),"absence_proven":int(find_rc)==44}
fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_CLOEXEC|getattr(os,"O_NOFOLLOW",0),0o600)
with os.fdopen(fd,"w") as f: json.dump(value,f,sort_keys=True,separators=(",",":")); f.write("\n"); f.flush(); os.fsync(f.fileno())
PY
  [[ $delete_rc -eq 0 || $delete_rc -eq 44 ]] || return 70
  [[ $final_find_rc -eq 44 ]] || return 70
  return "$preserved_status"
}

u1_identity() {
  /usr/bin/python3 - "$1" "$2" <<'PY'
import os,stat,sys
p,kind=sys.argv[1:]; s=os.lstat(p)
if stat.S_ISLNK(s.st_mode) or s.st_uid!=os.getuid() or s.st_nlink<1: raise SystemExit(70)
if kind=="directory" and not stat.S_ISDIR(s.st_mode): raise SystemExit(70)
if kind=="file" and (not stat.S_ISREG(s.st_mode) or s.st_nlink!=1): raise SystemExit(70)
print(f"{s.st_dev}:{s.st_ino}:{s.st_uid}:{stat.S_IMODE(s.st_mode)}")
PY
}
u1_require_identity() { [[ $(u1_identity "$1" "$3") == "$2" ]]; }

if [[ ${BASH_SOURCE[0]} != "$0" ]]; then return 0; fi

usage() {
  /bin/echo "Usage: native_capture.sh --archive ABS --archive-sha256 HEX --candidate-app-sha256 HEX --candidate-executable-sha256 HEX --reference-manifest ABS --run-nonce TOKEN --output-root ABS [--prompt-timeout-seconds 1..900] [--launch-timeout-seconds 1..1800]"
  /bin/echo "Runs Q11/Q12 in the fresh account. A human must witness each window, HTTPS title, quit, and natural exit."
}

if [[ ${1-} == "--help" ]]; then usage; exit 0; fi
archive=''; expected_archive_sha256=''; candidate_app_sha256=''; candidate_executable_sha256=''; reference_manifest=''; run_nonce=''; output_root=''
prompt_timeout_seconds=300; launch_timeout_seconds=900
while [[ $# -gt 0 ]]; do
  [[ $# -ge 2 ]] || { usage >&2; exit 64; }
  case "$1" in
    --archive) archive=$2 ;;
    --archive-sha256) expected_archive_sha256=$2 ;;
    --candidate-app-sha256) candidate_app_sha256=$2 ;;
    --candidate-executable-sha256) candidate_executable_sha256=$2 ;;
    --reference-manifest) reference_manifest=$2 ;;
    --run-nonce) run_nonce=$2 ;;
    --output-root) output_root=$2 ;;
    --prompt-timeout-seconds) prompt_timeout_seconds=$2 ;;
    --launch-timeout-seconds) launch_timeout_seconds=$2 ;;
    *) usage >&2; exit 64 ;;
  esac
  shift 2
done

/usr/bin/python3 - "$prompt_timeout_seconds" "$launch_timeout_seconds" <<'PY'
import re,sys
p,l=sys.argv[1:]
if re.fullmatch(r"[0-9]+",p) is None or re.fullmatch(r"[0-9]+",l) is None: raise SystemExit(64)
if not 1 <= int(p) <= 900 or not 1 <= int(l) <= 1800: raise SystemExit(64)
PY

[[ $archive == /* && $reference_manifest == /* && $output_root == /* ]]
[[ $expected_archive_sha256 =~ ^[0-9a-f]{64}$ ]]
[[ $candidate_app_sha256 =~ ^[0-9a-f]{64}$ && $candidate_executable_sha256 =~ ^[0-9a-f]{64}$ ]]
[[ $run_nonce =~ ^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$ ]]
[[ ! -L $archive && -f $archive && ! -L $reference_manifest && -f $reference_manifest ]]
[[ ! -e $output_root && ! -L $output_root ]]

shared_root='/Users/Shared/Helium-U1'
stage_root="${shared_root}/${run_nonce}"
staged_app="${stage_root}/Helium.app"
[[ $stage_root == /Users/Shared/Helium-U1/* && $stage_root != "$shared_root" ]]
[[ ! -e $stage_root && ! -L $stage_root ]]
[[ $output_root != "$stage_root" && $output_root != "$stage_root"/* ]]

cleanup_stage=1
q12_cleanup_armed=0
u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_open=/usr/bin/open
u1pc_kill=/bin/kill; u1pc_sleep=/bin/sleep; u1pc_term_grace=5; u1pc_kill_grace=5
u1pc_pids=(); u1pc_groups=(); u1pc_images=(); u1pc_kinds=(); u1pc_forced=0
monotonic() { u1_monotonic; }
deadline_after() { u1_deadline_after "$1"; }
remaining() { u1_remaining "$1"; }
prompt_until() {
  local deadline=$1 message=$2
  /bin/echo "$message"
  local wait
  wait=$(u1_remaining "$deadline") || return 124
  REPLY=$(/usr/bin/perl -MIO::Select -e '$s=IO::Select->new(\*STDIN); exit 124 unless $s->can_read($ARGV[0]); $v=<STDIN>; exit 124 unless defined $v; chomp $v; print $v' "$wait") || return 124
}
prompt_for_launch() {
  local prompt_deadline effective
  prompt_deadline=$(deadline_after "$prompt_timeout_seconds")
  effective=$(/usr/bin/perl -e 'print(($ARGV[0]<$ARGV[1]?$ARGV[0]:$ARGV[1]),qq(\n))' "$prompt_deadline" "$launch_deadline")
  prompt_until "$effective" "$1"
}
tracked_absent() { u1pc_absent; }
terminate_tracked() { u1pc_terminate; }
start_launch() { u1pc_start; launch_pid=$u1pc_launch_pid; launch_deadline=$u1pc_launch_deadline; }
wait_launch() { u1pc_wait; }
cleanup() {
  local status=$?; trap - EXIT HUP INT TERM
  terminate_tracked || status=70
  if [[ ${q12_cleanup_armed-0} -eq 1 ]]; then
    set +e; u1q12_cleanup_exact "$status" "${output_root}/raw/q12/abnormal-cleanup.json"; status=$?; set -e
  fi
  if [[ $cleanup_stage -eq 1 && -d ${stage_root-} && ! -L $stage_root ]]; then
    u1pc_remove_stage || status=70
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

/bin/mkdir -m 700 "$output_root"
/bin/mkdir -m 700 "$output_root/raw" "$output_root/raw/q08" "$output_root/raw/q11" "$output_root/raw/q12" "$output_root/receipts"

# Open cross-account inputs once without following links, copy from those stable
# descriptors to fresh-account-owned 0600 files, and prove the path identities did
# not change while copying. Only private copies are parsed or extracted.
/usr/bin/python3 - "$archive" "$expected_archive_sha256" "$reference_manifest" "$output_root" <<'PY'
import hashlib,os,stat,sys
source,expected,reference,root=sys.argv[1:]
def copy_stable(path,dest,expected_hash=None):
 flags=os.O_RDONLY|os.O_CLOEXEC|getattr(os,"O_NOFOLLOW",0)
 fd=os.open(path,flags); before=os.fstat(fd); named=os.lstat(path)
 try:
  if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1 or (before.st_dev,before.st_ino)!=(named.st_dev,named.st_ino): raise SystemExit(70)
  out=os.open(dest,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_CLOEXEC|getattr(os,"O_NOFOLLOW",0),0o600); h=hashlib.sha256()
  try:
   while True:
    chunk=os.read(fd,1024*1024)
    if not chunk: break
    h.update(chunk); os.write(out,chunk)
   os.fsync(out)
  finally: os.close(out)
  after=os.fstat(fd); current=os.lstat(path)
  identity=lambda s:(s.st_dev,s.st_ino,s.st_uid,stat.S_IMODE(s.st_mode),s.st_nlink,s.st_size)
  if identity(before)!=identity(after) or identity(before)!=identity(current): raise SystemExit(70)
  if expected_hash is not None and h.hexdigest()!=expected_hash: raise SystemExit(70)
  copied=os.lstat(dest)
  if copied.st_uid!=os.getuid() or copied.st_nlink!=1 or stat.S_IMODE(copied.st_mode)!=0o600: raise SystemExit(70)
  return h.hexdigest()
 finally: os.close(fd)
archive_hash=copy_stable(source,os.path.join(root,"raw/q11/transfer.zip"),expected)
copy_stable(source,os.path.join(root,"raw/q12/transfer.zip"),expected)
copy_stable(reference,os.path.join(root,"raw/q11/reference-manifest.json"))
copy_stable(reference,os.path.join(root,"raw/q12/reference-manifest.json"))
print(archive_hash)
PY
actual_archive_sha256=$(/usr/bin/shasum -a 256 -- "$output_root/raw/q11/transfer.zip" | /usr/bin/awk '{print $1}')
[[ $actual_archive_sha256 == "$expected_archive_sha256" ]]
archive="$output_root/raw/q11/transfer.zip"
reference_manifest="$output_root/raw/q11/reference-manifest.json"

# Reject unsafe ZIP members before invoking the metadata-preserving extractor.
/usr/bin/python3 - "$archive" "$reference_manifest" <<'PY'
import hashlib, json, stat, sys, zipfile
from pathlib import PurePosixPath
p, reference_path = sys.argv[1:]
with open(reference_path,"rb") as f:
    content=f.read(16*1024*1024+1)
if len(content)>16*1024*1024: raise SystemExit("reference too large")
reference = json.loads(content)
rows = reference.get("entries")
if reference.get("schema") != "dunton-helium-u1-app-manifest/v1" or not isinstance(rows, list) or not rows: raise SystemExit("invalid reference")
expected = {"Helium.app/" + row["path"]: row for row in rows}
with zipfile.ZipFile(p) as z:
    infos = z.infolist(); names = [i.filename for i in infos]
    if not infos or len(infos) > 50000 or len(names) != len(set(names)): raise SystemExit("duplicate/empty/oversized archive")
    if sum(i.file_size for i in infos) > 1024 * 1024 * 1024: raise SystemExit("archive expansion limit")
    for i in infos:
        n = PurePosixPath(i.filename)
        if n.is_absolute() or not n.parts or any(x in ("", ".", "..") for x in n.parts): raise SystemExit("unsafe archive path")
        mode = (i.external_attr >> 16) & 0xffff
        kind = stat.S_IFMT(mode)
        if i.flag_bits & 1 or i.file_size > 512 * 1024 * 1024 or kind not in (0, stat.S_IFREG, stat.S_IFDIR, stat.S_IFLNK): raise SystemExit("unsafe archive type")
        if kind == stat.S_IFLNK:
            target = z.read(i).decode("utf-8")
            q = PurePosixPath(target)
            if q.is_absolute() or any(x in ("", ".", "..") for x in q.parts): raise SystemExit("unsafe symlink")
    logical = {name.rstrip("/") for name in names if not name.startswith("__MACOSX/") and "/._" not in name and not name.startswith("._")}
    wanted = {"Helium.app", "u1-archive-manifest.json"} | set(expected)
    for name in expected:
        parent = PurePosixPath(name).parent
        while str(parent) not in (".", ""):
            wanted.add(str(parent)); parent = parent.parent
    if logical != wanted: raise SystemExit("archive/reference member mismatch")
    manifest_info=z.getinfo("u1-archive-manifest.json")
    if manifest_info.file_size>16*1024*1024: raise SystemExit("archive manifest too large")
    embedded = json.loads(z.read(manifest_info))
    projection = [{k: row.get(k) for k in ("path","type","mode","bytes","sha256","target")} for row in rows]
    if embedded != {"schema":"dunton-helium-u1-archive-manifest/v1","u0_app_tree_sha256":reference["u0_app_tree_sha256"],"entries":projection}: raise SystemExit("archive manifest mismatch")
    for name,row in expected.items():
        info=z.getinfo(name + "/" if row["type"] == "directory" and name + "/" in names else name)
        if row["type"] == "file":
            h=hashlib.sha256()
            with z.open(info) as f:
                for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
            if info.file_size != row["bytes"] or h.hexdigest() != row["sha256"]: raise SystemExit("archive file mismatch")
PY

[[ -d $shared_root && ! -L $shared_root && $(/usr/bin/stat -f '%u' "$shared_root") -eq $(/usr/bin/id -u) && $(/usr/bin/stat -f '%Lp' "$shared_root") == 1733 ]]
shared_identity=$(u1_identity "$shared_root" directory)
/bin/mkdir -m 700 "$stage_root"
stage_identity=$(u1_identity "$stage_root" directory)

for case_dir in "$output_root/raw/q11" "$output_root/raw/q12"; do
  /bin/cp -p "$0" "$case_dir/capture.sh"
done
/bin/cp -p "$0" "$output_root/raw/q08/capture.sh"

extract_started=$(/bin/date -u +%Y-%m-%dT%H:%M:%SZ)
/usr/bin/ditto -x -k "$output_root/raw/q11/transfer.zip" "$stage_root"
extract_finished=$(/bin/date -u +%Y-%m-%dT%H:%M:%SZ)
[[ -d $staged_app && ! -L $staged_app ]]
[[ $(/usr/bin/stat -f '%u' "$staged_app") -eq $(/usr/bin/id -u) ]]
[[ $(/usr/bin/stat -f '%Lp' "$staged_app") == 700 ]]
app_identity=$(u1_identity "$staged_app" directory)
u1_require_identity "$shared_root" "$shared_identity" directory
u1_require_identity "$stage_root" "$stage_identity" directory

manifest() {
  u1_require_identity "$shared_root" "$shared_identity" directory
  u1_require_identity "$stage_root" "$stage_identity" directory
  u1_require_identity "$staged_app" "$app_identity" directory
  /usr/bin/python3 - "$staged_app" "$reference_manifest" "$1" <<'PY'
import hashlib, json, os, re, resource, stat, subprocess, sys, tempfile
root, reference_path, output = sys.argv[1:]
reference = json.load(open(reference_path, encoding="utf-8"))
if set(reference) != {"schema", "u0_app_tree_sha256", "entries"}: raise SystemExit("bad reference manifest")
expected = reference["entries"]
seen = []
def xattrs(path):
    def output(argv,limit):
        with tempfile.TemporaryFile() as stream:
            def bounded(): resource.setrlimit(resource.RLIMIT_FSIZE,(limit,limit))
            subprocess.run(argv,check=True,stdin=subprocess.DEVNULL,stdout=stream,stderr=subprocess.DEVNULL,timeout=10,preexec_fn=bounded)
            if stream.tell()>limit: raise SystemExit("tool output too large")
            stream.seek(0); return stream.read(limit+1).decode("utf-8")
    names=output(["/usr/bin/xattr","-s",path],64*1024).splitlines()
    if len(names)>128 or names != sorted(set(names)) or any(re.fullmatch(r"[-A-Za-z0-9._]+",n) is None for n in names): raise SystemExit("unsafe xattrs")
    values=[]
    for name in names:
        value=output(["/usr/bin/xattr","-s","-px",name,path],2*1024*1024)
        raw=bytes.fromhex("".join(value.split()))
        if len(raw)>1024*1024: raise SystemExit("xattr too large")
        values.append((name,hashlib.sha256(raw).hexdigest()))
    return values
for row in expected:
    p = os.path.join(root, *row["path"].split("/")); s = os.lstat(p)
    if s.st_uid != os.getuid(): raise SystemExit("wrong extracted owner")
    kind = "symlink" if stat.S_ISLNK(s.st_mode) else "directory" if stat.S_ISDIR(s.st_mode) else "file" if stat.S_ISREG(s.st_mode) else None
    if kind is None: raise SystemExit("unsafe extracted type")
    mode = format(stat.S_IMODE(s.st_mode), "04o")
    attrs = xattrs(p)
    xhash = hashlib.sha256(json.dumps(attrs, separators=(",", ":")).encode()).hexdigest()
    def file_hash(path):
        h=hashlib.sha256()
        with open(path,"rb") as f:
            for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
        return h.hexdigest()
    actual = {"path": row["path"], "type": kind, "mode": mode,
              "bytes": s.st_size if kind == "file" else 0 if kind == "directory" else None,
              "sha256": file_hash(p) if kind == "file" else None,
              "target": os.readlink(p) if kind == "symlink" else None, "xattrs_sha256": xhash}
    if any(actual[k] != row[k] for k in ("path","type","mode","bytes","sha256","target","xattrs_sha256")): raise SystemExit("manifest mismatch")
    seen.append(actual)
walked=[]
for base, dirs, files in os.walk(root, followlinks=False):
    for name in dirs + files:
        walked.append(os.path.relpath(os.path.join(base,name), root).replace(os.sep,"/"))
if sorted(walked) != [r["path"] for r in expected]: raise SystemExit("unexpected extracted member")
value={"schema":"dunton-helium-u1-app-manifest/v1","u0_app_tree_sha256":reference["u0_app_tree_sha256"],"entries":seen}
with open(output,"x",encoding="utf-8") as f: json.dump(value,f,sort_keys=True,separators=(",",":")); f.write("\n")
PY
  u1_require_identity "$stage_root" "$stage_identity" directory
  u1_require_identity "$staged_app" "$app_identity" directory
}

manifest "$output_root/raw/q11/pre-manifest.json"
/bin/cp -p "$output_root/raw/q11/pre-manifest.json" "$output_root/raw/q12/pre-manifest.json"

timestamp() { /usr/bin/python3 -c 'from datetime import datetime,timezone; print(datetime.now(timezone.utc).isoformat(timespec="microseconds").replace("+00:00","Z"))'; }
q11_started=$(timestamp)
u1_require_identity "$shared_root" "$shared_identity" directory; u1_require_identity "$stage_root" "$stage_identity" directory; u1_require_identity "$staged_app" "$app_identity" directory
start_launch; q11_pid=$launch_pid
prompt_for_launch "Q11: press Return only after witnessing the Helium window."
q11_window=$(timestamp)
prompt_for_launch "Q11: navigate to https://example.com/ and press Return after HTTPS loads."
q11_https=$(timestamp)
prompt_for_launch "Q11: press Return after witnessing title Example Domain."
q11_title=$(timestamp)
q8_started=$(timestamp); q8_times=()
q8_controls=('tab strip' 'omnibox' 'profile control' 'extension UI' 'download UI')
q8_roles=('AXTab' 'AXTextField|AXComboBox' 'AXButton' 'AXButton' 'AXButton')
q8_operations=('Control-Tab' 'Command-L' 'VoiceOver-Control-Option-Space' 'VoiceOver-Control-Option-Space' 'VoiceOver-Control-Option-Space')
q8_ax_script="$output_root/raw/q08/ax-capture.applescript"
/usr/bin/python3 - "$q8_ax_script" <<'PY'
import os,sys
script=r'''property nodesSeen : 0
property matchesFound : {}
on safeText(elementRef, attributeName)
 try
  if attributeName is "title" then return title of elementRef as text
  if attributeName is "description" then return description of elementRef as text
  if attributeName is "value" then return value of elementRef as text
 on error
  return ""
 end try
end safeText
on descend(elementRef, wantedRole, keyword, selectedOnly, depth)
 if depth > 6 or nodesSeen > 256 then return
 set nodesSeen to nodesSeen + 1
 try
  set actualRole to role of elementRef as text
  set labelText to (my safeText(elementRef, "title")) & " " & (my safeText(elementRef, "description"))
  set roleMatches to actualRole is wantedRole
  if wantedRole is "AXTextField|AXComboBox" then set roleMatches to actualRole is "AXTextField" or actualRole is "AXComboBox"
  set selectedMatches to true
  if selectedOnly then
   set selectedMatches to false
   try
    tell application "System Events" to set selectedMatches to value of attribute "AXSelected" of elementRef
   end try
  end if
  if roleMatches and selectedMatches and (keyword is "" or labelText contains keyword) then set end of matchesFound to elementRef
  if (count of matchesFound) > 1 then return
  tell application "System Events" to set childElements to every UI element of elementRef
  repeat with childRef in childElements
   my descend(childRef, wantedRole, keyword, selectedOnly, depth + 1)
   if nodesSeen > 256 or (count of matchesFound) > 1 then return
  end repeat
 end try
end descend
on stateFields(elementRef)
 set focusedValue to false
 set visibleValue to false
 try
  tell application "System Events" to set focusedValue to value of attribute "AXFocused" of elementRef
 end try
 try
  tell application "System Events" to set visibleValue to visible of elementRef
 end try
 tell application "System Events" to set roleText to role of elementRef as text
 set valueText to my safeText(elementRef, "value")
 if roleText is "AXTab" then
  set selectedValue to false
  try
   tell application "System Events" to set selectedValue to value of attribute "AXSelected" of elementRef
  end try
  if selectedValue then
   set valueText to "selected"
  else
   set valueText to "unselected"
  end if
 end if
 return {roleText, my safeText(elementRef, "title"), my safeText(elementRef, "description"), valueText, focusedValue as text, visibleValue as text}
end stateFields
on uniqueControl(processRef, wantedRole, keyword, selectedOnly)
 set nodesSeen to 0
 set matchesFound to {}
 my descend(processRef, wantedRole, keyword, selectedOnly, 0)
 if (count of matchesFound) is not 1 then error "ambiguous or missing AX control"
 return item 1 of matchesFound
end uniqueControl
on identityOf(elementRef)
 tell application "System Events" to set roleText to role of elementRef as text
 set labelText to my safeText(elementRef, "title")
 if labelText is "" then set labelText to my safeText(elementRef, "description")
 if labelText is "" then error "unlabelled AX identity"
 return roleText & ":" & labelText
end identityOf
on findSurfaces(processRef, keyword)
 set surfaceResults to {}
 repeat with surfaceRole in {"AXMenu", "AXPopover", "AXDialog", "AXSheet", "AXWindow"}
  set nodesSeen to 0
  set matchesFound to {}
  my descend(processRef, surfaceRole as text, keyword, false, 0)
  repeat with matchRef in matchesFound
   set end of surfaceResults to matchRef
  end repeat
 end repeat
 return surfaceResults
end findSurfaces
on run argv
 if (count of argv) is not 3 then error "closed argv"
 set controlName to item 1 of argv
 set wantedRole to item 2 of argv
 set operationName to item 3 of argv
 set keyword to ""
 if controlName is "profile control" then set keyword to "Profile"
 if controlName is "extension UI" then set keyword to "Extension"
 if controlName is "download UI" then set keyword to "Download"
 tell application "System Events"
  set accessibilityEnabled to UI elements enabled
  set voiceOverRunning to exists process "VoiceOver"
  if accessibilityEnabled is not true then error "Accessibility unavailable"
  if voiceOverRunning is not true then error "VoiceOver is not running"
  tell process "Helium"
   set frontmost to true
   if controlName is "tab strip" then
    set targetControl to my uniqueControl(it, wantedRole, "", true)
    set beforeState to my stateFields(targetControl)
    set priorIdentity to my identityOf(targetControl)
    key code 48 using control down
    delay 0.5
    set targetControl to my uniqueControl(it, wantedRole, "", true)
    set afterState to my stateFields(targetControl)
    set resultIdentity to my identityOf(targetControl)
    set postFields to {"selected-tab-change", priorIdentity, resultIdentity}
   else if operationName is "Command-L" then
    set targetControl to my uniqueControl(it, wantedRole, "", false)
    set beforeState to my stateFields(targetControl)
    set priorControl to value of attribute "AXFocusedUIElement"
    set priorIdentity to my identityOf(priorControl)
    key code 37 using command down
    delay 0.5
    set targetControl to my uniqueControl(it, wantedRole, "", false)
    set afterState to my stateFields(targetControl)
    if item 5 of afterState is not "true" then error "omnibox did not receive focus"
    set postFields to {"focus-transition", priorIdentity, my identityOf(targetControl)}
   else
    set targetControl to my uniqueControl(it, wantedRole, keyword, false)
    set beforeState to my stateFields(targetControl)
    set beforeSurfaces to my findSurfaces(it, keyword)
    if (count of beforeSurfaces) is not 0 then error "surface already visible"
    set value of attribute "AXFocused" of targetControl to true
    key code 49 using {control down, option down}
    delay 0.5
    set afterState to my stateFields(targetControl)
    set afterSurfaces to my findSurfaces(it, keyword)
    if (count of afterSurfaces) is not 1 then error "ambiguous or missing resulting surface"
    set surfaceRef to item 1 of afterSurfaces
    set surfaceLabel to my safeText(surfaceRef, "title")
    if surfaceLabel is "" then set surfaceLabel to my safeText(surfaceRef, "description")
    if surfaceLabel is "" then error "unlabelled resulting surface"
    set surfaceRole to role of surfaceRef as text
    set postFields to {"surface-appeared", surfaceRole, surfaceLabel, my identityOf(surfaceRef), "false", "true"}
   end if
  end tell
 end tell
 set separator to ASCII character 30
 return (voiceOverRunning as text) & separator & (voiceOverRunning as text) & separator & my joinFields(beforeState, separator) & separator & my joinFields(afterState, separator) & separator & my joinFields(postFields, separator)
end run
on joinFields(valuesList, separator)
 set oldDelimiters to AppleScript's text item delimiters
 set AppleScript's text item delimiters to separator
 set joined to valuesList as text
 set AppleScript's text item delimiters to oldDelimiters
 return joined
end joinFields
'''
fd=os.open(sys.argv[1],os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_CLOEXEC|getattr(os,"O_NOFOLLOW",0),0o600)
with os.fdopen(fd,"w") as f: f.write(script); f.flush(); os.fsync(f.fileno())
PY
q8_transcript="$output_root/raw/q08/transcript.jsonl"
for index in 1 2 3 4 5; do
  control=${q8_controls[$((index - 1))]}
  role=${q8_roles[$((index - 1))]}; operation=${q8_operations[$((index - 1))]}
  /usr/sbin/screencapture -x "$output_root/raw/q08/control-0${index}-before.png"
  u1_require_identity "$stage_root" "$stage_identity" directory; u1_require_identity "$staged_app" "$app_identity" directory
  /usr/bin/python3 - "$q8_ax_script" "$q8_transcript" "$index" "$control" "$role" "$operation" <<'PY'
import datetime,hashlib,json,os,subprocess,sys
script_path,transcript,sequence,control,role,operation=sys.argv[1:]
descriptor=os.open(script_path,os.O_RDONLY|os.O_CLOEXEC|getattr(os,"O_NOFOLLOW",0)); metadata=os.fstat(descriptor)
with os.fdopen(descriptor,encoding="utf-8") as stream: script=stream.read()
if metadata.st_nlink!=1 or metadata.st_uid!=os.getuid() or metadata.st_mode&0o777!=0o600: raise SystemExit(70)
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="microseconds").replace("+00:00","Z")
started=now()
try: completed=subprocess.run(["/usr/bin/osascript",script_path,control,role,operation],stdin=subprocess.DEVNULL,capture_output=True,text=True,timeout=20)
except subprocess.TimeoutExpired: raise SystemExit(70)
finished=now(); fields=completed.stdout.rstrip("\n").split(chr(30))
expected_fields=17 if control in {"tab strip","omnibox"} else 20
if completed.returncode!=0 or len(fields)!=expected_fields or any("\n" in field or "\r" in field for field in fields): raise SystemExit(70)
boolean=lambda value: True if value=="true" else False if value=="false" else (_ for _ in ()).throw(ValueError())
def state(offset): return {"role":fields[offset],"title":fields[offset+1],"description":fields[offset+2],"value":fields[offset+3],"focused":boolean(fields[offset+4]),"visible":boolean(fields[offset+5])}
if control=="tab strip": post={"kind":fields[14],"prior_identity":fields[15],"result_identity":fields[16]}
elif control=="omnibox": post={"kind":fields[14],"prior_identity":fields[15],"result_identity":fields[16]}
else: post={"kind":fields[14],"surface_role":fields[15],"surface_label":fields[16],"surface_window":fields[17],"before_visible":boolean(fields[18]),"after_visible":boolean(fields[19])}
row={"sequence":int(sequence),"control":control,"focus_position":int(sequence),"keyboard_operation":operation,
 "osascript_path":"/usr/bin/osascript","script_ref":script_path,"script":script,"script_bytes":len(script.encode()),"script_sha256":hashlib.sha256(script.encode()).hexdigest(),
 "started_at":started,"finished_at":finished,"rc":completed.returncode,"stdout":completed.stdout,
 "voiceover_process_running":boolean(fields[0]),"voiceover_enabled":boolean(fields[1]),
 "before":state(2),"after":state(8),"postcondition":post}
with open(transcript,"a",encoding="utf-8") as f: f.write(json.dumps(row,sort_keys=True,separators=(",",":"))+"\n"); f.flush()
PY
  q8_times+=("$(timestamp)")
  /usr/sbin/screencapture -x "$output_root/raw/q08/control-0${index}-after.png"
done
q8_finished=$(timestamp)
prompt_for_launch "Q11: quit Helium normally, then press Return."
q11_quit=$(timestamp)
set +e; wait_launch; q11_rc=$?; set -e
u1_require_identity "$shared_root" "$shared_identity" directory; u1_require_identity "$stage_root" "$stage_identity" directory; u1_require_identity "$staged_app" "$app_identity" directory
q11_finished=$(timestamp)
[[ $q11_rc -eq 0 ]]

find_item() { u1q12_find_item; }
delete_item() { u1q12_delete_item; }
q12_codes=(); q12_times=(); q12_spans=(); last_find_rc=0
run_find() { q12_times+=("$(timestamp)"); set +e; find_item; last_find_rc=$?; set -e; q12_codes+=("$last_find_rc"); }
run_find; [[ ${q12_codes[0]} -eq 44 ]]
q12_cleanup_armed=1
for launch_number in 1 2; do
  launch_started=$(timestamp); q12_times+=("$launch_started")
  u1_require_identity "$shared_root" "$shared_identity" directory; u1_require_identity "$stage_root" "$stage_identity" directory; u1_require_identity "$staged_app" "$app_identity" directory
  start_launch
  prompt_for_launch "Q12 launch ${launch_number}: navigate to HTTPS, witness the window/title, quit normally, then press Return."
  set +e; wait_launch; launch_rc=$?; set -e
  u1_require_identity "$shared_root" "$shared_identity" directory; u1_require_identity "$stage_root" "$stage_identity" directory; u1_require_identity "$staged_app" "$app_identity" directory
  launch_exited=$(timestamp); [[ $launch_rc -eq 0 ]]; q12_codes+=("0"); q12_spans+=("${launch_started},${launch_exited}")
  run_find; [[ $last_find_rc -eq 0 ]]
done
q12_times+=("$(timestamp)"); delete_item; q12_codes+=("0")
run_find; [[ $last_find_rc -eq 44 ]]
q12_cleanup_armed=0
[[ $(IFS=,; /bin/echo "${q12_codes[*]}") == '44,0,0,0,0,0,44' ]]

manifest "$output_root/raw/q11/post-manifest.json"
/bin/cp -p "$output_root/raw/q11/post-manifest.json" "$output_root/raw/q12/post-manifest.json"
/usr/bin/cmp "$reference_manifest" "$output_root/raw/q11/pre-manifest.json"
/usr/bin/cmp "$reference_manifest" "$output_root/raw/q11/post-manifest.json"
tracked_absent
u1_require_identity "$stage_root" "$stage_identity" directory
u1_require_identity "$staged_app" "$app_identity" directory

# Machine facts are intentionally unsigned. Founder review/signing creates canonical q11.json/q12.json later.
/usr/bin/python3 - "$output_root" "$run_nonce" "$staged_app" "$actual_archive_sha256" "$extract_started" "$extract_finished" \
  "$q11_started" "$q11_window" "$q11_https" "$q11_title" "$q11_quit" "$q11_finished" "$q11_rc" \
  "$(IFS='|'; /bin/echo "${q12_times[*]}")" "$(IFS='|'; /bin/echo "${q12_codes[*]}")" "$(IFS='|'; /bin/echo "${q12_spans[*]}")" \
  "$q8_started" "$q8_finished" "$(IFS='|'; /bin/echo "${q8_times[*]}")" "$candidate_app_sha256" "$candidate_executable_sha256" <<'PY'
import hashlib,json,os,sys,zipfile
root,nonce,app,archive_sha,exs,exf,ls,lw,lh,lt,lq,lf,lrc,times,codes,spans,q8_started,q8_finished,q8_times,candidate_app_sha,candidate_executable_sha=sys.argv[1:]
def digest(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
 return h.hexdigest()
facts={"schema":"dunton-helium-u1-native-capture-facts/v1","fresh_account_attestation":True,"run_nonce":nonce,
 "staged_app_path":app,"archive_sha256":archive_sha,"extraction_started_at":exs,"extraction_finished_at":exf,
 "q11":{"launch_started_at":ls,"window_opened_at":lw,"https_navigation_at":lh,"title_observed_at":lt,"quit_at":lq,"launch_finished_at":lf,"launch_rc":int(lrc)},
 "q12":{"command_timestamps":times.split('|'),"command_return_codes":[int(x) for x in codes.split('|')],"open_spans":[{"started_at":x.split(',')[0],"exited_at":x.split(',')[1],"natural_exit":True} for x in spans.split('|')]}}
with open(os.path.join(root,"native-capture-facts.json"),"x",encoding="utf-8") as f: json.dump(facts,f,sort_keys=True,separators=(",",":")); f.write("\n")

def command_digest(command): return hashlib.sha256(json.dumps(command,separators=(",",":")).encode()).hexdigest()
def stat_fields(path): return os.stat(path).st_size,digest(path)
def raw(case,name): return os.path.join(root,"raw",case,name)
with zipfile.ZipFile(raw("q11","transfer.zip")) as z:
 info=z.getinfo("u1-archive-manifest.json")
 if info.file_size>16*1024*1024: raise SystemExit("archive manifest too large")
 entry_manifest_sha=hashlib.sha256(z.read(info)).hexdigest()
launch=["open","-W","-n",app]
find=["security","find-generic-password","-s","Helium Storage Key","-a","Helium"]
delete=["security","delete-generic-password","-s","Helium Storage Key","-a","Helium"]
commands=[find,launch,find,launch,find,delete,find]
times_list=times.split('|'); codes_list=[int(x) for x in codes.split('|')]
span_list=[x.split(',') for x in spans.split('|')]
q8_transcript=raw("q08","transcript.jsonl")
with open(q8_transcript,encoding="utf-8") as f: q8_rows=[json.loads(line) for line in f]
expected=(("tab strip",("AXTab",),"Control-Tab"),("omnibox",("AXTextField","AXComboBox"),"Command-L"),("profile control",("AXButton",),"VoiceOver-Control-Option-Space"),("extension UI",("AXButton",),"VoiceOver-Control-Option-Space"),("download UI",("AXButton",),"VoiceOver-Control-Option-Space"))
q8_observed_times=q8_times.split('|')
if len(q8_rows)!=5 or len(expected)!=5 or len(q8_observed_times)!=5: raise SystemExit(70)
q8_machine_controls=[]
ax_script=raw("q08","ax-capture.applescript"); ax_bytes=open(ax_script,"rb").read(); ax_digest=hashlib.sha256(ax_bytes).hexdigest()
for index,(row,(control,roles,operation),observed_at) in enumerate(zip(q8_rows,expected,q8_observed_times),1):
 before=raw("q08",f"control-{index:02d}-before.png"); after=raw("q08",f"control-{index:02d}-after.png")
 if row.get("sequence")!=index or row.get("control")!=control or row.get("focus_position")!=index or row.get("keyboard_operation")!=operation or row.get("rc")!=0 or row.get("voiceover_process_running") is not True or row.get("voiceover_enabled") is not True: raise SystemExit(70)
 if row.get("script_ref")!=ax_script or row.get("script_bytes")!=len(ax_bytes) or row.get("script","").encode()!=ax_bytes or row.get("script_sha256")!=ax_digest or row.get("osascript_path")!="/usr/bin/osascript": raise SystemExit(70)
 before_state=row.get("before",{}); after_state=row.get("after",{})
 if before_state.get("role") not in roles or after_state.get("role") not in roles or before_state.get("visible") is not True or after_state.get("visible") is not True: raise SystemExit(70)
 post=row.get("postcondition",{})
 fields=row.get("stdout","")[:-1].split(chr(30)) if row.get("stdout","").endswith("\n") else []
 def boolean(value):
  if value=="true": return True
  if value=="false": return False
  raise SystemExit(70)
 def raw_state(offset):
  if len(fields)<offset+6: raise SystemExit(70)
  return {"role":fields[offset],"title":fields[offset+1],"description":fields[offset+2],"value":fields[offset+3],"focused":boolean(fields[offset+4]),"visible":boolean(fields[offset+5])}
 if before_state!=raw_state(2) or after_state!=raw_state(8) or boolean(fields[0]) is not True or boolean(fields[1]) is not True: raise SystemExit(70)
 if control=="tab strip":
  raw_post={"kind":fields[14],"prior_identity":fields[15],"result_identity":fields[16]} if len(fields)==17 else {}
  post_ok=post==raw_post and set(post)=={"kind","prior_identity","result_identity"} and post.get("kind")=="selected-tab-change" and post.get("prior_identity")!=post.get("result_identity") and before_state.get("title")!=after_state.get("title") and before_state.get("value")==after_state.get("value")=="selected"
 elif control=="omnibox":
  raw_post={"kind":fields[14],"prior_identity":fields[15],"result_identity":fields[16]} if len(fields)==17 else {}
  result_identity=f'{after_state.get("role")}:{after_state.get("title") or after_state.get("description")}'
  post_ok=post==raw_post and set(post)=={"kind","prior_identity","result_identity"} and post.get("kind")=="focus-transition" and post.get("prior_identity")!=post.get("result_identity")==result_identity and before_state.get("focused") is False and after_state.get("focused") is True
 else:
  raw_post={"kind":fields[14],"surface_role":fields[15],"surface_label":fields[16],"surface_window":fields[17],"before_visible":boolean(fields[18]),"after_visible":boolean(fields[19])} if len(fields)==20 else {}
  keyword={"profile control":"profile","extension UI":"extension","download UI":"download"}[control]
  post_ok=post==raw_post and set(post)=={"kind","surface_role","surface_label","surface_window","before_visible","after_visible"} and post.get("kind")=="surface-appeared" and post.get("surface_role") in {"AXMenu","AXPopover","AXDialog","AXSheet","AXWindow"} and keyword in post.get("surface_label","").lower() and bool(post.get("surface_window")) and post.get("before_visible") is False and post.get("after_visible") is True and after_state.get("focused") is True
 if not post_ok: raise SystemExit(70)
 name=after_state.get("title") or after_state.get("description")
 if not isinstance(name,str) or not name: raise SystemExit(70)
 signed={"control":control,"name":name,"focus_position":index,"keyboard_operation":operation,"result":"success"}
 q8_machine_controls.append({**signed,"script_sha256":row["script_sha256"],"observed_at":observed_at,
  "before_capture_ref":before,"before_capture_sha256":digest(before),"after_capture_ref":after,"after_capture_sha256":digest(after)})
q8_capture=raw("q08","capture.sh"); executable=os.path.join(app,"Contents","MacOS","Helium")
q8_machine={"schema":"dunton-helium-u1-accessibility-evidence/v2","fresh_account_attestation":True,"run_nonce":nonce,
 "candidate_app_sha256":candidate_app_sha,"candidate_executable_sha256":candidate_executable_sha,
 "launch_argv":["/usr/bin/open","-W","-n",app],"capture_script_ref":q8_capture,"capture_script_sha256":digest(q8_capture),
 "transcript_ref":q8_transcript,"transcript_sha256":digest(q8_transcript),"voiceover_enabled":True,"controls":q8_machine_controls,
 "witness_role":"founder","started_at":q8_started,"finished_at":q8_finished}
q8_evidence=raw("q08","accessibility.json")
with open(q8_evidence,"x",encoding="utf-8") as f: json.dump(q8_machine,f,sort_keys=True,separators=(",",":")); f.write("\n")
q8_receipt_ref=os.path.join(root,"receipts","q08.json")
q8_receipt={"schema":"dunton-helium-u1-accessibility/v1","case_id":"Q8",
 "claim":"named-browser-controls-are-keyboard-and-voiceover-operable","verdict":"PASS","observed_at":q8_finished,
 "accessibility_receipt_ref":q8_evidence,"accessibility_receipt_sha256":digest(q8_evidence),"voiceover_enabled":True,
 "controls":[{k:row[k] for k in ("control","name","focus_position","keyboard_operation","result")} for row in q8_machine_controls],
 "witness_role":"founder","started_at":q8_started,"finished_at":q8_finished,
 "receipt_ref":q8_receipt_ref,"signature_ref":q8_receipt_ref+".sig"}
with open(os.path.join(root,"receipts","q08.unsigned.json"),"x",encoding="utf-8") as f:
 json.dump(q8_receipt,f,sort_keys=True,separators=(",",":")); f.write("\n")
for case in ("q11","q12"):
 archive=raw(case,"transfer.zip"); reference=raw(case,"reference-manifest.json")
 pre=raw(case,"pre-manifest.json"); post=raw(case,"post-manifest.json"); capture=raw(case,"capture.sh")
 extraction=raw(case,"extraction.json")
 extraction_command=["/usr/bin/ditto","-x","-k",archive,os.path.dirname(app)]
 transcript={"schema":"dunton-helium-u1-extraction/v1","archive_sha256":digest(archive),
  "archive_entry_manifest_sha256":entry_manifest_sha,"extraction_command_digest":command_digest(extraction_command),
  "reference_manifest_sha256":digest(reference),"extracted_manifest_sha256":digest(pre),
  "staged_app_path":app,"result":"success"}
 with open(extraction,"x",encoding="utf-8") as f: json.dump(transcript,f,sort_keys=True,separators=(",",":")); f.write("\n")
 common={"fresh_account_attestation":True,"run_nonce":nonce,"transfer_archive_ref":archive,
  "transfer_archive_bytes":os.stat(archive).st_size,"transfer_archive_sha256":digest(archive),
  "archive_entry_manifest_sha256":entry_manifest_sha,"capture_script_ref":capture,
  "capture_script_bytes":os.stat(capture).st_size,"capture_script_sha256":digest(capture),
  "extraction_transcript_ref":extraction,"extraction_transcript_sha256":digest(extraction),
  "extraction_command":extraction_command,"extraction_command_digest":command_digest(extraction_command),
  "staged_app_path":app,"reference_manifest_ref":reference,"reference_manifest_sha256":digest(reference),
  "pre_manifest_ref":pre,"pre_manifest_sha256":digest(pre),"post_manifest_ref":post,"post_manifest_sha256":digest(post)}
 receipt_ref=os.path.join(root,"receipts",case+".json"); signature_ref=receipt_ref+".sig"
 if case == "q11":
  receipt={"schema":"dunton-helium-u1-native-launch/v2","case_id":"Q11",
   "claim":"fresh-account-staged-app-launches-and-navigates-ordinarily","verdict":"PASS","observed_at":lf,**common,
   "launch_command":launch,"launch_command_digest":command_digest(launch),"launch_rc":int(lrc),
   "launch_started_at":ls,"launch_finished_at":lf,"window_opened_at":lw,"https_navigation_at":lh,
   "title_observed_at":lt,"quit_at":lq,"window_opened":True,"title_observed":True,
   "https_navigation":True,"natural_exit":True,"receipt_ref":receipt_ref,"signature_ref":signature_ref}
 else:
  receipt={"schema":"dunton-helium-u1-keychain/v2","case_id":"Q12",
   "claim":"fresh-account-helium-keychain-item-persists-and-is-removed","verdict":"PASS","observed_at":times_list[-1],
   "keychain_service":"Helium Storage Key","keychain_account":"Helium",**common,
   "commands":commands,"command_digests":[command_digest(x) for x in commands],"command_timestamps":times_list,
   "command_return_codes":codes_list,"open_spans":[{"command":launch,"started_at":x[0],"exited_at":x[1],"natural_exit":True} for x in span_list],
   "lifecycle":{"initial_missing":True,"write_succeeded":True,"read_after_write":True,"read_after_restart":True,"delete_succeeded":True,"final_missing":True},
   "receipt_ref":receipt_ref,"signature_ref":signature_ref}
 with open(os.path.join(root,"receipts",case+".unsigned.json"),"x",encoding="utf-8") as f:
  json.dump(receipt,f,sort_keys=True,separators=(",",":")); f.write("\n")
PY

u1_require_identity "$stage_root" "$stage_identity" directory
u1_require_identity "$staged_app" "$app_identity" directory
u1pc_remove_stage
cleanup_stage=0

/bin/echo "Unsigned machine facts captured at $output_root. The exact staging tree was removed; do not claim PASS until canonical receipts are founder-reviewed and signed."
