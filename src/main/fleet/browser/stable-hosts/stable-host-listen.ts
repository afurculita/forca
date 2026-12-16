// Forca fork (LOCAL-258): the proxy holds one port on both loopback addresses. The browser may try
// either for a `*.localhost` name, so another app on the other one would get those requests.
import type { Server } from 'node:http'

function listenOn(
  server: Server,
  port: number,
  host: string
): Promise<NodeJS.ErrnoException | null> {
  return new Promise((resolve) => {
    const onError = (error: NodeJS.ErrnoException): void => resolve(error)
    server.once('error', onError)
    server.listen(port, host, () => {
      server.off('error', onError)
      resolve(null)
    })
  })
}

function close(server: Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()))
}

/** True when this port is ours on 127.0.0.1, and on ::1 too where the Mac has it. */
async function listenPair(v4: Server, v6: Server, port: number): Promise<boolean> {
  if (await listenOn(v4, port, '127.0.0.1')) {
    return false
  }
  const v6Error = await listenOn(v6, port, '::1')
  if (v6Error?.code === 'EADDRINUSE') {
    await close(v4)
    return false
  }
  return true
}

/** The first port from `first` on that both servers could take, or null when none was free. */
export async function listenOnFirstFreePort(
  makeServer: () => Server,
  first: number,
  tries: number
): Promise<{ port: number; servers: Server[] } | null> {
  for (let port = first; port < first + tries; port += 1) {
    const v4 = makeServer()
    const v6 = makeServer()
    if (await listenPair(v4, v6, port)) {
      return { port, servers: v6.listening ? [v4, v6] : [v4] }
    }
  }
  return null
}
