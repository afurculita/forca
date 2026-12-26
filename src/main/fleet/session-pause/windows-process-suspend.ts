// Forca fork: Windows has no SIGSTOP; NtSuspendProcess stops every thread of a process (fleet/plans/pause-session.md).
import { runProcess } from '@orca/process-host'
import { getSystem32ExePath } from '../../windows/windows-command-paths'

const SUSPENDER = `
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ForcaPause {
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
  [DllImport("ntdll.dll")] static extern int NtSuspendProcess(IntPtr handle);
  [DllImport("ntdll.dll")] static extern int NtResumeProcess(IntPtr handle);
  public static bool Run(uint pid, bool suspend) {
    IntPtr handle = OpenProcess(0x0800, false, pid);
    if (handle == IntPtr.Zero) return false;
    try { return (suspend ? NtSuspendProcess(handle) : NtResumeProcess(handle)) == 0; }
    finally { CloseHandle(handle); }
  }
}
'@
`

/** Suspends or resumes the pids in order; returns the ones that worked. */
export async function setWindowsProcessesSuspended(
  pids: readonly number[],
  suspend: boolean
): Promise<number[]> {
  const safe = pids.filter((pid) => Number.isInteger(pid) && pid > 0)
  if (safe.length === 0) {
    return []
  }
  const script = `${SUSPENDER}foreach ($p in @(${safe.join(',')})) { if ([ForcaPause]::Run($p, $${suspend})) { $p } }\n`
  const result = await runProcess({
    program: getSystem32ExePath('WindowsPowerShell\\v1.0\\powershell.exe'),
    args: [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64')
    ],
    timeoutMs: 20_000,
    maxOutputBytes: 1024 * 1024
  })
  const done = new Set(result.stdout.split(/\r?\n/).map((line) => Number(line.trim())))
  return safe.filter((pid) => done.has(pid))
}
