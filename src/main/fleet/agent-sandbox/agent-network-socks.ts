// Forca fork: the website filter's SOCKS5 side (RFC 1928, user name and password per RFC 1929,
// CONNECT only), for tools that read ALL_PROXY (fleet/plans/agent-rules-sandbox.md, phase 2,
// step 5). The user name is the session's token.
import type { Socket } from 'node:net'
import {
  check,
  dial,
  pipeBoth,
  validPort,
  type AgentNetworkProxyDeps
} from './agent-network-proxy-core'

const SOCKS_HANDSHAKE_TIMEOUT_MS = 30_000

export const SOCKS_VERSION = 0x05
const SOCKS_USER_PASS = 0x02

function socksReply(socket: Socket, code: number): void {
  socket.write(Buffer.from([SOCKS_VERSION, code, 0x00, 0x01, 0, 0, 0, 0, 0, 0]))
}

class ByteReader {
  private buffer = Buffer.alloc(0)
  private waiting: { size: number; resolve: (bytes: Buffer) => void } | null = null
  private failed: ((error: Error) => void) | null = null

  constructor(private readonly socket: Socket) {
    socket.on('data', this.onData)
    socket.once('close', () => this.failed?.(new Error('closed')))
  }

  private readonly onData = (chunk: Buffer): void => {
    this.buffer = Buffer.concat([this.buffer, chunk])
    this.flush()
  }

  private flush(): void {
    if (this.waiting && this.buffer.length >= this.waiting.size) {
      const { size, resolve } = this.waiting
      this.waiting = null
      const bytes = this.buffer.subarray(0, size)
      this.buffer = this.buffer.subarray(size)
      resolve(bytes)
    }
  }

  read(size: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      this.waiting = { size, resolve }
      this.failed = reject
      this.flush()
    })
  }

  /** Stops reading; anything already read past the handshake goes back to the socket. */
  release(): Buffer {
    this.socket.off('data', this.onData)
    return this.buffer
  }
}

async function readSocksTarget(reader: ByteReader): Promise<{ host: string; port: number } | null> {
  const [version, command, , type] = await reader.read(4)
  if (version !== SOCKS_VERSION || command !== 0x01) {
    return null
  }
  let host: string
  if (type === 0x01) {
    host = [...(await reader.read(4))].join('.')
  } else if (type === 0x03) {
    const [length = 0] = await reader.read(1)
    host = (await reader.read(length)).toString('utf8')
  } else if (type === 0x04) {
    const bytes = await reader.read(16)
    const groups: string[] = []
    for (let index = 0; index < 16; index += 2) {
      groups.push(bytes.readUInt16BE(index).toString(16))
    }
    host = groups.join(':')
  } else {
    return null
  }
  const port = (await reader.read(2)).readUInt16BE(0)
  return { host, port }
}

export async function onSocks(deps: AgentNetworkProxyDeps, socket: Socket): Promise<void> {
  const reader = new ByteReader(socket)
  socket.setTimeout(SOCKS_HANDSHAKE_TIMEOUT_MS, () => socket.destroy())
  const [, methodCount = 0] = await reader.read(2)
  const methods = await reader.read(methodCount)
  if (!methods.includes(SOCKS_USER_PASS)) {
    socket.end(Buffer.from([SOCKS_VERSION, 0xff]))
    return
  }
  socket.write(Buffer.from([SOCKS_VERSION, SOCKS_USER_PASS]))
  const [, userLength = 0] = await reader.read(2)
  const token = (await reader.read(userLength)).toString('utf8')
  const [passwordLength = 0] = await reader.read(1)
  await reader.read(passwordLength)
  const session = await deps.session(token)
  if (!session) {
    socket.end(Buffer.from([0x01, 0x01]))
    return
  }
  socket.write(Buffer.from([0x01, 0x00]))
  const target = await readSocksTarget(reader)
  if (!target || !validPort(target.port)) {
    socksReply(socket, 0x07)
    socket.end()
    return
  }
  const result = await check(deps, token, target.host)
  if (!result.ok) {
    // 0x02: connection not allowed by ruleset.
    socksReply(socket, 0x02)
    socket.end()
    return
  }
  let upstream: Socket
  try {
    upstream = await dial(result.address, target.port)
  } catch {
    socksReply(socket, 0x05)
    socket.end()
    return
  }
  socket.setTimeout(0)
  const rest = reader.release()
  socksReply(socket, 0x00)
  if (rest.length > 0) {
    upstream.write(rest)
  }
  pipeBoth(socket, upstream)
}
