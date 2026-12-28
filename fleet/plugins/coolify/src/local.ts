// What the worker reads from this machine: the 1Password item and a workspace's git remote.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { repoSlug } from './coolify'

export type RepoInfo = { repo: string | null; subfolder: string | null; local: boolean }

function run(file: string, args: string[], env?: NodeJS.ProcessEnv): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { timeout: 15_000, env: env ?? process.env }, (error, stdout) =>
      error ? reject(error) : resolve(stdout.trim())
    )
  })
}

async function opEnv(): Promise<NodeJS.ProcessEnv> {
  if (process.env.OP_SERVICE_ACCOUNT_TOKEN || process.platform !== 'darwin') {
    return process.env
  }
  // The app does not read ~/.zshenv, so take the service account token from the Keychain.
  const token = await run('/usr/bin/security', [
    'find-generic-password',
    '-s',
    'op-service-account-token',
    '-w'
  ]).catch(() => '')
  return token ? { ...process.env, OP_SERVICE_ACCOUNT_TOKEN: token } : process.env
}

function opBinary(): string {
  return (
    ['/opt/homebrew/bin/op', '/usr/local/bin/op', '/usr/bin/op'].find((p) => existsSync(p)) ?? 'op'
  )
}

/** Token (field `credential`) and address (field `url`, may be empty) of a 1Password item. */
export async function readOnePassword(item: string): Promise<{ token: string; url: string }> {
  const env = await opEnv()
  const token = await run(opBinary(), ['read', `${item}/credential`], env)
  const url = await run(opBinary(), ['read', `${item}/url`], env).catch(() => '')
  return { token, url }
}

/** `owner/repo` of the origin remote and the folder inside the repo; nothing off this machine. */
export async function gitInfo(path: string, local: boolean): Promise<RepoInfo> {
  if (!local || !existsSync(path)) {
    return { repo: null, subfolder: null, local }
  }
  const remote = await run('git', ['-C', path, 'remote', 'get-url', 'origin']).catch(() => '')
  const prefix = await run('git', ['-C', path, 'rev-parse', '--show-prefix']).catch(() => '')
  return { repo: repoSlug(remote), subfolder: prefix.replace(/\/+$/, '') || null, local }
}
