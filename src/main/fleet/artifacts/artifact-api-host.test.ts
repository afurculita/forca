import { describe, expect, it } from 'vitest'
import { resolveArtifactCloudApiUrl } from '../../artifacts/artifact-cloud-config'
import { isForcaArtifactsHost } from './artifact-api-host'

describe('isForcaArtifactsHost', () => {
  it('accepts fork.works and its subdomains only', () => {
    expect(isForcaArtifactsHost('fork.works')).toBe(true)
    expect(isForcaArtifactsHost('share.fork.works')).toBe(true)
    expect(isForcaArtifactsHost('evilfork.works')).toBe(false)
    expect(isForcaArtifactsHost('fork.works.example')).toBe(false)
  })
})

describe('resolveArtifactCloudApiUrl with the Forca server', () => {
  it('accepts https://share.fork.works from ORCA_ARTIFACTS_API_URL, packaged too', () => {
    const env = { ORCA_ARTIFACTS_API_URL: 'https://share.fork.works' }
    expect(resolveArtifactCloudApiUrl(undefined, env, true)).toBe('https://share.fork.works')
  })

  it('still refuses plain http and other hosts', () => {
    expect(() => resolveArtifactCloudApiUrl('http://share.fork.works', {}, true)).toThrow(/HTTPS/)
    expect(() => resolveArtifactCloudApiUrl('https://share.example.com', {}, true)).toThrow(
      /onorca\.dev/
    )
  })

  it('keeps the upstream default and first-party hosts', () => {
    expect(resolveArtifactCloudApiUrl(undefined, {}, true)).toBe('https://share.onorca.dev')
    expect(resolveArtifactCloudApiUrl('https://share.orca.dev', {}, true)).toBe(
      'https://share.orca.dev'
    )
  })
})
