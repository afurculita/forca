// The few Node APIs the worker uses; the plugin has no @types/node.
declare namespace NodeJS {
  type ProcessEnv = Record<string, string | undefined>
}
declare const process: { env: NodeJS.ProcessEnv; platform: string }
declare module 'node:child_process' {
  export function execFile(
    file: string,
    args: string[],
    options: { timeout?: number; env?: NodeJS.ProcessEnv },
    callback: (error: Error | null, stdout: string, stderr: string) => void
  ): unknown
}
declare module 'node:fs' {
  export function existsSync(path: string): boolean
}
