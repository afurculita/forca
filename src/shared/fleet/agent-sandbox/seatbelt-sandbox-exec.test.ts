// Runs real sandbox-exec with the profile Forca builds. Opt-in: FORCA_SANDBOX_E2E=1 on macOS.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { agentSandboxPolicy } from './agent-sandbox-policy'
import { buildSeatbeltProfile } from './seatbelt-profile'
import { seatbeltLaunch } from './seatbelt-launch'

const enabled = process.platform === 'darwin' && process.env.FORCA_SANDBOX_E2E === '1'

type Run = { code: number | null; out: string }

describe.skipIf(!enabled)('agent sandbox under real sandbox-exec', () => {
  // The main checkout sits in the home folder, outside every writable root, so only the
  // gitdir and commondir rules can let a worktree commit.
  let base = ''
  let main = ''
  let worktree = ''
  const run = (cwd: string, script: string): Run => {
    const policy = agentSandboxPolicy({
      home: homedir(),
      tmpDir: tmpdir(),
      userDataPath: null,
      env: process.env,
      sessionId: 'e2e-probe'
    })
    const launch = seatbeltLaunch(buildSeatbeltProfile(policy), '/bin/sh', ['-c', script])
    const result = spawnSync(launch.file, launch.args, {
      cwd,
      encoding: 'utf8',
      timeout: 60_000,
      // script(1) needs a terminal or /dev/null on stdin; a pipe is a socket on macOS.
      stdio: ['ignore', 'pipe', 'pipe']
    })
    return { code: result.status, out: `${result.stdout}${result.stderr}` }
  }
  const git = (cwd: string, ...args: string[]): string =>
    execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' })

  beforeAll(() => {
    base = realpathSync(mkdtempSync(join(homedir(), '.forca-sandbox-e2e-')))
    main = join(base, 'repo')
    worktree = join(base, 'wt')
    git(base, 'init', '-q', '-b', 'main', main)
    writeFileSync(join(main, 'a.txt'), 'a\n')
    git(main, 'add', '.')
    git(main, '-c', 'user.name=e2e', '-c', 'user.email=e2e@example.com', 'commit', '-qm', 'init')
    git(main, 'worktree', 'add', '-q', '-b', 'feat', worktree)
  })
  afterAll(() => {
    rmSync(base, { recursive: true, force: true })
    rmSync(join(homedir(), 'forca-sandbox-probe'), { force: true })
  })

  it('writes inside the worktree', () => {
    expect(run(worktree, 'echo x > inside.txt && cat inside.txt')).toEqual({ code: 0, out: 'x\n' })
  })

  it('commits in a linked worktree whose git folder is outside it', () => {
    const result = run(
      worktree,
      'git add inside.txt && git -c commit.gpgsign=false -c user.name=e2e -c user.email=e2e@example.com commit -qm probe && git log --oneline -1'
    )
    expect(result.out).toContain('probe')
    expect(result.code).toBe(0)
  })

  it('blocks writes to the home folder', () => {
    const result = run(worktree, 'echo x > "$HOME/forca-sandbox-probe"')
    expect(result.code).not.toBe(0)
    expect(result.out).toContain('Operation not permitted')
  })

  it('blocks git hooks and git config, even through the outside git folder', () => {
    const hooks = run(worktree, 'echo x > "$(git rev-parse --git-common-dir)/hooks/x"')
    expect(hooks.code).not.toBe(0)
    const config = run(worktree, 'git config --local core.hooksPath /tmp/evil')
    expect(config.code).not.toBe(0)
    const mainHooks = run(main, 'echo x > .git/hooks/x')
    expect(mainHooks.code).not.toBe(0)
  })

  it('blocks reading ~/.ssh', () => {
    const result = run(worktree, 'ls "$HOME/.ssh"')
    expect(result.code).not.toBe(0)
    expect(result.out).toContain('Operation not permitted')
  })

  it('runs node, pnpm and a PTY', () => {
    expect(run(worktree, 'node -e "console.log(6*7)"')).toEqual({ code: 0, out: '42\n' })
    expect(run(worktree, 'pnpm --version').code).toBe(0)
    expect(run(worktree, 'script -q /dev/null true').code).toBe(0)
  })

  it('nests inside login(1) for a terminal, and the shell stays a login shell', () => {
    const policy = agentSandboxPolicy({
      home: homedir(),
      tmpDir: tmpdir(),
      userDataPath: null,
      env: process.env,
      sessionId: null
    })
    // The same shape as Forca's TCC login wrapper, with the sandbox around the command login runs.
    const trampoline = 'export SHELL="$1"; shift; exec -l -- "$@"'
    const inner = seatbeltLaunch(buildSeatbeltProfile(policy), '/bin/bash', [
      '--noprofile',
      '--norc',
      '-p',
      '-c',
      trampoline,
      'orca-tcc-login',
      '/bin/zsh',
      '/bin/zsh',
      '-c',
      '[[ -o login ]] && echo login; echo "$FORCA_SANDBOXED"; echo x > "$HOME/forca-sandbox-probe"'
    ])
    const result = spawnSync(
      '/usr/bin/script',
      [
        '-q',
        '/dev/null',
        '/usr/bin/login',
        '-flpq',
        userInfo().username,
        inner.file,
        ...inner.args
      ],
      { cwd: worktree, encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'pipe'] }
    )
    const out = `${result.stdout}${result.stderr}`
    expect(out).toMatch(/login\r?\n1\r?\n/)
    expect(out).toMatch(/operation not permitted/i)
  })
})
