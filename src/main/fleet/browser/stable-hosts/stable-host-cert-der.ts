// Forca fork (LOCAL-259): writes the one self-signed certificate behind https on the stable names.
// Node can make keys and sign, but not build an X.509 certificate, so this writes the few DER
// pieces a certificate needs. No library and no `openssl` run.
import { sign, type KeyObject } from 'node:crypto'

function length(size: number): Buffer {
  if (size < 0x80) {
    return Buffer.from([size])
  }
  const bytes: number[] = []
  for (let rest = size; rest > 0; rest = Math.floor(rest / 256)) {
    bytes.unshift(rest % 256)
  }
  return Buffer.from([0x80 | bytes.length, ...bytes])
}

function tlv(tag: number, ...parts: Buffer[]): Buffer {
  const body = Buffer.concat(parts)
  return Buffer.concat([Buffer.from([tag]), length(body.length), body])
}

const sequence = (...parts: Buffer[]): Buffer => tlv(0x30, ...parts)

function oid(dotted: string): Buffer {
  const [first = 0, second = 0, ...rest] = dotted.split('.').map(Number)
  const bytes = [first * 40 + second]
  for (const arc of rest) {
    const groups = [arc % 128]
    for (let value = Math.floor(arc / 128); value > 0; value = Math.floor(value / 128)) {
      groups.unshift((value % 128) | 0x80)
    }
    bytes.push(...groups)
  }
  return tlv(0x06, Buffer.from(bytes))
}

function time(date: Date): Buffer {
  const iso = date.toISOString().replace(/[-:T]/g, '').slice(0, 14)
  // UTCTime until 2049, GeneralizedTime after, as RFC 5280 asks.
  return date.getUTCFullYear() < 2050
    ? tlv(0x17, Buffer.from(`${iso.slice(2)}Z`, 'ascii'))
    : tlv(0x18, Buffer.from(`${iso}Z`, 'ascii'))
}

function name(commonName: string): Buffer {
  return sequence(tlv(0x31, sequence(oid('2.5.4.3'), tlv(0x0c, Buffer.from(commonName, 'utf8')))))
}

function extension(id: string, critical: boolean, value: Buffer): Buffer {
  const flag = critical ? [tlv(0x01, Buffer.from([0xff]))] : []
  return sequence(oid(id), ...flag, tlv(0x04, value))
}

const ECDSA_WITH_SHA256 = sequence(oid('1.2.840.10045.4.3.2'))

export type SelfSignedCertificateInput = {
  privateKey: KeyObject
  publicKey: KeyObject
  commonName: string
  dnsNames: readonly string[]
  notBefore: Date
  notAfter: Date
  /** Positive serial number bytes; the first byte must be below 0x80. */
  serial: Buffer
}

/** A DER X.509 v3 server certificate signed by its own P-256 key. */
export function buildSelfSignedCertificate(input: SelfSignedCertificateInput): Buffer {
  const subject = name(input.commonName)
  const altNames = sequence(...input.dnsNames.map((dns) => tlv(0x82, Buffer.from(dns, 'ascii'))))
  const extensions = sequence(
    extension('2.5.29.19', true, sequence()),
    // digitalSignature only: it signs TLS handshakes and nothing else.
    extension('2.5.29.15', true, tlv(0x03, Buffer.from([0x07, 0x80]))),
    extension('2.5.29.37', false, sequence(oid('1.3.6.1.5.5.7.3.1'))),
    extension('2.5.29.17', false, altNames)
  )
  const tbs = sequence(
    tlv(0xa0, tlv(0x02, Buffer.from([0x02]))),
    tlv(0x02, input.serial),
    ECDSA_WITH_SHA256,
    subject,
    sequence(time(input.notBefore), time(input.notAfter)),
    subject,
    input.publicKey.export({ type: 'spki', format: 'der' }),
    tlv(0xa3, extensions)
  )
  const signature = sign('sha256', tbs, input.privateKey)
  return sequence(tbs, ECDSA_WITH_SHA256, tlv(0x03, Buffer.from([0x00]), signature))
}
