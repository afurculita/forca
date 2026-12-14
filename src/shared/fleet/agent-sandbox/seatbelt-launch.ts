// Forca fork: start a program inside its Seatbelt profile (fleet/plans/agent-rules-sandbox.md, phase 2).
// A tiny /bin/sh step finds the worktree and its git folders from the launch folder, then execs
// sandbox-exec. That keeps file reads off Forca's own event loop and works the same in the app,
// the terminal daemon and a terminal. Pure: it only builds argv.
import type { SeatbeltProfile } from './seatbelt-profile'

export const SANDBOX_EXEC_PATH = '/usr/bin/sandbox-exec'
const SH_PATH = '/bin/sh'
const ENV_PATH = '/usr/bin/env'
/** Set inside the sandbox, so Forca never wraps an agent twice (Seatbelt can't nest). */
export const AGENT_SANDBOX_ENV = 'FORCA_SANDBOXED'

// $1 is the profile; the rest is `-D` params, `--`, then the program and its args.
// The worktree is the nearest folder with `.git` below the home folder, else the launch folder.
// The home folder or `/` is never a writable root: then nothing outside temp and agent homes is.
const LAUNCH_SCRIPT = `p=$1; shift
none=/dev/null/forca-none
here=$(pwd -P) || exit 70
home=$(cd -P "\${HOME:-/}" 2>/dev/null && pwd -P) || home=/
root=; d=$here
while [ -n "$d" ] && [ "$d" != "$home" ]; do
  if [ -e "$d/.git" ]; then root=$d; break; fi
  d=\${d%/*}
done
[ -n "$root" ] || root=$here
if [ "$root" = "$home" ] || [ "$root" = / ]; then root=$none; fi
gd=$none; cd_=$none; ptr=$none
if [ -d "$root/.git" ]; then gd=$root/.git; cd_=$gd
elif [ -f "$root/.git" ]; then
  ptr=$root/.git; line=
  IFS= read -r line < "$ptr" || [ -n "$line" ] || line=
  case $line in "gitdir: "*) gd=\${line#gitdir: };; esac
  case $gd in /*) ;; *) gd=$root/$gd;; esac
  gd=$(cd -P "$gd" 2>/dev/null && pwd -P) || gd=$none
  cd_=$gd
  if [ -f "$gd/commondir" ]; then
    c=; IFS= read -r c < "$gd/commondir" || [ -n "$c" ] || c=
    case $c in /*) ;; ?*) c=$gd/$c;; *) c=$gd;; esac
    cd_=$(cd -P "$c" 2>/dev/null && pwd -P) || cd_=$gd
  fi
fi
export ${AGENT_SANDBOX_ENV}=1
exec ${SANDBOX_EXEC_PATH} -p "$p" "-DWORKTREE_ROOT=$root" "-DGIT_DIR=$gd" "-DGIT_COMMON_DIR=$cd_" "-DGIT_POINTER=$ptr" "-DGIT_HOOKS=$cd_/hooks" "-DGIT_CONFIG=$cd_/config" "-DGIT_WORKTREE_CONFIG=$gd/config.worktree" "$@"`

export type SandboxedLaunch = { file: string; args: string[] }

/** `file args` run inside the profile, from the same working folder, with `env` added. */
export function seatbeltLaunch(
  profile: SeatbeltProfile,
  file: string,
  args: readonly string[],
  env: readonly (readonly [string, string])[] = []
): SandboxedLaunch {
  // env(1) sets the variables inside the sandbox, so even a login shell's program gets them.
  const program =
    env.length > 0 ? [ENV_PATH, ...env.map(([key, value]) => `${key}=${value}`), file] : [file]
  return {
    file: SH_PATH,
    args: [
      '-c',
      LAUNCH_SCRIPT,
      'forca-sandbox',
      profile.text,
      ...profile.params.map(([key, value]) => `-D${key}=${value}`),
      '--',
      ...program,
      ...args
    ]
  }
}
