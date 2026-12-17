import { mkdtemp, rm, utimes, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readProxyRoute } from './proxy-route'

let dir = ''

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'forca-proxy-route-'))
  await mkdir(join(dir, 'servers'))
  await writeFile(join(dir, 'nginx.conf'), 'http { include servers/*.conf; }')
  await writeFile(
    join(dir, 'servers', 'app.conf'),
    'server { listen 443 ssl; server_name app.local; location / { proxy_pass http://localhost:3010; } }'
  )
  await writeFile(
    join(dir, 'Caddyfile'),
    'shop.localhost:8443 {\n\treverse_proxy localhost:4000\n}\n'
  )
  process.env.ORCA_E2E_HEADLESS = '1'
  globalThis.__forcaProxyConfigFiles = {
    nginx: [join(dir, 'nginx.conf')],
    caddy: [join(dir, 'Caddyfile')]
  }
})

afterAll(async () => {
  globalThis.__forcaProxyConfigFiles = undefined
  delete process.env.ORCA_E2E_HEADLESS
  await rm(dir, { recursive: true, force: true })
})

describe('readProxyRoute', () => {
  it('reads nginx with its includes, then Caddy', async () => {
    expect(await readProxyRoute('app.local', 443)).toEqual({
      port: 3010,
      proxy: 'nginx',
      file: 'app.conf'
    })
    expect(await readProxyRoute('shop.localhost', 8443)).toEqual({
      port: 4000,
      proxy: 'caddy',
      file: 'Caddyfile'
    })
    expect(await readProxyRoute('other.local', 8080)).toBeNull()
  })

  it('refuses names that are not local pages', async () => {
    expect(await readProxyRoute('example.com', 443)).toBeNull()
    expect(await readProxyRoute('app.local', 0)).toBeNull()
  })

  it('reads a changed file again', async () => {
    const file = join(dir, 'servers', 'app.conf')
    await writeFile(
      file,
      'server { listen 443 ssl; server_name app.local; location / { proxy_pass http://localhost:3011; } }'
    )
    // A fixed mtime unlike the first read's; the poll waits out the short recheck window.
    const later = new Date('2030-01-01T00:00:00Z')
    await utimes(file, later, later)
    await expect
      .poll(() => readProxyRoute('app.local', 443).then((route) => route?.port), {
        timeout: 5_000,
        interval: 500
      })
      .toBe(3011)
  })
})
