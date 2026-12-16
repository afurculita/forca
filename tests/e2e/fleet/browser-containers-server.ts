import { createServer, type Server } from 'node:http'

/**
 * Sets a cookie on /set and shows the cookie it got as the page title on /get. /opener links to
 * /get in a new tab. The cookie lasts an hour, so it outlives a restart.
 */
export function cookieServer(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://x')
    response.setHeader('content-type', 'text/html')
    if (url.pathname === '/set') {
      response.setHeader('set-cookie', `who=${url.searchParams.get('v')}; Path=/; Max-Age=3600`)
      response.end('<title>set</title>')
      return
    }
    if (url.pathname === '/opener') {
      response.end('<title>opener</title><a id="out" href="/get?from=link" target="_blank">out</a>')
      return
    }
    const who = /who=([^;]+)/.exec(request.headers.cookie ?? '')?.[1] ?? 'none'
    response.end(`<title>who:${who}</title>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}
