import { describe, expect, it } from 'vitest'
import { includeGlob, nginxIncludePatterns, nginxRules, parseNginx } from './nginx-config'
import { pickProxyRule } from './proxy-rules'

const CONF = '/etc/nginx/nginx.conf'

const MAIN = `
worker_processes  1;
events { worker_connections 1024; }
http {
    include       mime.types;
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" ';
    # include old/*;
    include servers/*;
}
`

// The shape of a real Homebrew site file: a redirect on 80 and one server per name on 443.
const DEQO = `
# HMR runs over a WebSocket { braces in a comment }
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name deqo.local;
    location / {
      proxy_set_header        Host $host;
      proxy_pass          http://localhost:3009;
    }
}

server {
    listen 443 ssl;
    server_name admin.deqo.local;
    ssl_certificate           /opt/homebrew/etc/nginx/certs/_wildcard.deqo.local+4.pem;
    location /_next/webpack-hmr {
      proxy_pass http://localhost:3999;
    }
    location / {
      proxy_set_header        Connection $connection_upgrade;
      proxy_pass          http://localhost:3010;
      proxy_read_timeout  90;
    }
}
`

const ARKI = `
upstream dev_arki {
    server [::1]:5181;
    server 127.0.0.1:5181 backup;
}
upstream remote_api { server 10.0.0.5:8080; }

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name arki.localhost www.arki.localhost;
    location / { proxy_pass http://dev_arki; }
}
server {
    listen 8443 ssl default_server;
    server_name "~^(?P<app>[a-z]+)\\.preview\\.localhost$" *.wild.localhost;
    location / { proxy_pass https://127.0.0.1:4000/; }
}
server {
    listen 8443;
    server_name remote.localhost;
    location / { proxy_pass http://remote_api; }
}
server {
    listen 127.0.0.1:8081;
    server_name static.localhost;
    location / { root /var/www; }
    location /api { proxy_pass http://localhost:9000; }
}
server {
    listen 8082;
    server_name api-only.localhost;
    location /api { proxy_pass http://[::1]:9001; }
}
`

function files(): Map<string, string> {
  return new Map([
    [CONF, MAIN],
    ['/etc/nginx/mime.types', 'types { text/html html; }'],
    ['/etc/nginx/servers/deqo.dev.conf', DEQO],
    ['/etc/nginx/servers/arki.conf', ARKI],
    ['/etc/nginx/servers/.hidden', 'server { listen 443; server_name hidden.local; }'],
    ['/etc/nginx/old/stale.conf', 'server { listen 443; server_name admin.deqo.local; }']
  ])
}

function route(host: string, port: number): { port: number | null; file: string } | null {
  const rule = pickProxyRule(nginxRules(CONF, files()), host, port, true)
  return rule ? { port: rule.upstreamPort, file: rule.file } : null
}

describe('nginx config', () => {
  it('finds the app server behind a name on 443', () => {
    expect(route('admin.deqo.local', 443)).toEqual({
      port: 3010,
      file: '/etc/nginx/servers/deqo.dev.conf'
    })
    expect(route('deqo.local', 443)?.port).toBe(3009)
  })

  it('serves an unnamed host from the first server on the port', () => {
    // The port-80 server only redirects, so it forwards nowhere.
    expect(route('admin.deqo.local', 80)).toEqual({
      port: null,
      file: '/etc/nginx/servers/deqo.dev.conf'
    })
    // Includes load in name order, so arki.conf's server is first on 443.
    expect(route('nobody.local', 443)?.port).toBe(5181)
  })

  it('reads upstream blocks, more names and IPv6 listens', () => {
    expect(route('arki.localhost', 443)?.port).toBe(5181)
    expect(route('www.arki.localhost', 443)?.port).toBe(5181)
  })

  it('matches wildcard and regex names, and falls back to default_server', () => {
    expect(route('a.wild.localhost', 8443)?.port).toBe(4000)
    expect(route('shop.preview.localhost', 8443)?.port).toBe(4000)
    expect(route('unknown.localhost', 8443)?.port).toBe(4000)
  })

  it('ignores upstreams that are not on this machine', () => {
    expect(route('remote.localhost', 8443)?.port).toBeNull()
  })

  it('uses location / when there is one, else the first proxy_pass', () => {
    expect(route('static.localhost', 8081)?.port).toBeNull()
    expect(route('api-only.localhost', 8082)?.port).toBe(9001)
  })

  it('skips commented-out and hidden includes', () => {
    expect(nginxIncludePatterns(MAIN)).toEqual(['mime.types', 'servers/*'])
    expect(route('hidden.local', 443)?.port).toBe(5181)
    expect(includeGlob('/etc/nginx/servers/*').test('/etc/nginx/servers/.keepme')).toBe(false)
    expect(includeGlob('/etc/nginx/servers/*.conf').test('/etc/nginx/servers/a.conf')).toBe(true)
  })

  it('parses quoted strings with braces and semicolons', () => {
    const tree = parseNginx(`server_name "~^\\d{3}\\.x;y$"; set $a "\${b}";`)
    expect(tree).toEqual([
      { name: 'server_name', args: ['~^\\d{3}\\.x;y$'], block: null },
      { name: 'set', args: ['$a', '${b}'], block: null }
    ])
  })

  it('survives broken braces', () => {
    expect(() => nginxRules(CONF, new Map([[CONF, 'http { server { listen 80; ']]))).not.toThrow()
  })
})
