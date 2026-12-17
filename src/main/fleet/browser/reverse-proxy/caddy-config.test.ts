import { describe, expect, it } from 'vitest'
import { caddyRules } from './caddy-config'
import { loopbackTargetPort, pickProxyRule } from './proxy-rules'

const CADDYFILE = `
{
	# global options
	local_certs
}

(common) {
	encode gzip
}

admin.app.local {
	import common
	reverse_proxy localhost:3010
}

api.app.local, www.app.local {
	reverse_proxy /ws/* 127.0.0.1:4001
	reverse_proxy http://127.0.0.1:4000
}

http://plain.localhost:8080 {
	handle {
		reverse_proxy {
			to [::1]:5000
		}
	}
}

*.wild.localhost {
	reverse_proxy :6000 # same machine
}

remote.app.local {
	reverse_proxy 10.1.2.3:80
}

:9090 {
	reverse_proxy 0.0.0.0:7000
}
`

function route(host: string, port: number): number | null | undefined {
  return pickProxyRule(caddyRules('/x/Caddyfile', CADDYFILE), host, port, false)?.upstreamPort
}

describe('Caddyfile', () => {
  it('finds the app server behind a site', () => {
    expect(route('admin.app.local', 443)).toBe(3010)
    expect(route('admin.app.local', 80)).toBe(3010)
  })

  it('prefers the reverse_proxy with no path matcher', () => {
    expect(route('www.app.local', 443)).toBe(4000)
  })

  it('reads explicit schemes, ports, nested blocks and wildcards', () => {
    expect(route('plain.localhost', 8080)).toBe(5000)
    expect(route('plain.localhost', 443)).toBeUndefined()
    expect(route('a.wild.localhost', 443)).toBe(6000)
    expect(route('anything.localhost', 9090)).toBe(7000)
  })

  it('ignores remote upstreams and unknown hosts', () => {
    expect(route('remote.app.local', 443)).toBeNull()
    expect(route('nobody.local', 443)).toBeUndefined()
  })
})

describe('loopbackTargetPort', () => {
  it('reads loopback targets only', () => {
    expect(loopbackTargetPort('http://localhost:3010')).toBe(3010)
    expect(loopbackTargetPort('https://127.0.0.2:3010/app/')).toBe(3010)
    expect(loopbackTargetPort('http://[::1]:3010')).toBe(3010)
    expect(loopbackTargetPort('0.0.0.0:3010')).toBe(3010)
    expect(loopbackTargetPort('http://localhost')).toBeNull()
    expect(loopbackTargetPort('http://example.com:3010')).toBeNull()
    expect(loopbackTargetPort('http://$backend:3010')).toBeNull()
  })
})
