import { describe, expect, it } from 'vitest'
import {
  designSlugOfEntryPath,
  parseDesignManifest,
  workspaceRootOfDesignEntry
} from './design-artifact'

describe('design entry paths', () => {
  it('recognizes design entries on POSIX and Windows, and never the reserved folders', () => {
    expect(designSlugOfEntryPath('/repo/design/landing/index.html')).toBe('landing')
    expect(designSlugOfEntryPath('design/landing/index.html')).toBe('landing')
    expect(designSlugOfEntryPath('C:\\repo\\design\\landing\\index.html')).toBe('landing')
    expect(designSlugOfEntryPath('/repo/design/system/index.html')).toBeNull()
    expect(designSlugOfEntryPath('/repo/design/.forca/index.html')).toBeNull()
    expect(designSlugOfEntryPath('/repo/design/landing/about/index.html')).toBeNull()
    expect(designSlugOfEntryPath('/repo/src/design/index.html')).toBeNull()
    expect(workspaceRootOfDesignEntry('C:\\repo\\design\\landing\\index.html')).toBe('C:\\repo')
    expect(workspaceRootOfDesignEntry('/home/me/repo/design/x/index.html')).toBe('/home/me/repo')
  })

  it('reads an agent-edited manifest without throwing', () => {
    const manifest = parseDesignManifest(
      '{"title":"  Hotel ","kind":"poster","rounds":[{"n":1},{"bad":true}]}',
      'fallback'
    )
    expect(manifest.title).toBe('Hotel')
    expect(manifest.kind).toBe('prototype')
    expect(manifest.rounds).toEqual([{ n: 1, at: '', request: '' }])
    expect(parseDesignManifest('not json', 'fallback').title).toBe('fallback')
  })
})
