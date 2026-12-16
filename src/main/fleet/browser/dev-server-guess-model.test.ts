import { describe, expect, it } from 'vitest'
import { explicitPort, guessDevServer } from './dev-server-guess-model'

function guess(scripts: Record<string, string>, files: string[] = [], extra = {}) {
  return guessDevServer({
    packageJson: JSON.stringify({ scripts, ...extra }),
    files: new Set(files)
  })
}

describe('guessDevServer', () => {
  it('runs the dev script with the lockfile’s package manager', () => {
    expect(guess({ dev: 'vite' }, ['pnpm-lock.yaml'])).toEqual({
      command: 'pnpm dev',
      kind: 'vite',
      port: 5173,
      file: 'package.json'
    })
    expect(guess({ dev: 'next dev' }, ['yarn.lock'])?.command).toBe('yarn dev')
    expect(guess({ dev: 'astro dev' }, ['bun.lockb'])?.command).toBe('bun run dev')
    expect(guess({ dev: 'nuxt dev' })?.command).toBe('npm run dev')
  })

  it('prefers the packageManager field over lockfiles', () => {
    expect(
      guess({ dev: 'vite' }, ['package-lock.json'], { packageManager: 'pnpm@9.1.0' })?.command
    ).toBe('pnpm dev')
  })

  it('falls back to start, serve and develop', () => {
    expect(guess({ start: 'react-scripts start' }, [])).toMatchObject({
      command: 'npm start',
      kind: 'react-scripts',
      port: 3000
    })
    expect(guess({ develop: 'gatsby develop' }, [])).toMatchObject({ port: 8000 })
    expect(guess({ build: 'tsc' }, [])).toBeNull()
  })

  it('uses the port the script names', () => {
    expect(guess({ dev: 'vite --port 4000' })?.port).toBe(4000)
    expect(guess({ dev: 'next dev -p 3005' })?.port).toBe(3005)
    expect(guess({ dev: 'PORT=8081 node server.js' })).toMatchObject({ port: 8081, kind: null })
    expect(guess({ dev: 'node server.js' })?.port).toBeNull()
  })

  it('does not pick between two package managers', () => {
    expect(guess({ dev: 'vite' }, ['pnpm-lock.yaml', 'yarn.lock'])).toBeNull()
  })

  it('knows Django and Rails projects', () => {
    expect(guessDevServer({ packageJson: null, files: new Set(['manage.py']) })).toMatchObject({
      command: 'python3 manage.py runserver',
      port: 8000
    })
    expect(guessDevServer({ packageJson: null, files: new Set(['bin/rails']) })).toMatchObject({
      command: 'bin/rails server',
      port: 3000
    })
    expect(guessDevServer({ packageJson: '{not json', files: new Set() })).toBeNull()
  })
})

describe('explicitPort', () => {
  it('reads --port=N', () => {
    expect(explicitPort('astro dev --port=4400')).toBe(4400)
    expect(explicitPort('vite build')).toBeNull()
  })
})
