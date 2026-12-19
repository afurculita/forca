import { describe, expect, it } from 'vitest'
import { memoryViewLink } from './memory-page-link'

describe('memoryViewLink', () => {
  it('names a project shelf', () => {
    expect(memoryViewLink({ kind: 'shelf', key: 'project:github.com-org-repo' }, null)).toBe(
      'forca://memory/github.com-org-repo'
    )
  })

  it('names the notes of the page project', () => {
    expect(memoryViewLink({ kind: 'notes' }, 'project:local-app-1a2b3c4d')).toBe(
      'forca://memory/local-app-1a2b3c4d/knowledge'
    )
    expect(memoryViewLink({ kind: 'notes' }, null)).toBeNull()
  })

  it('leaves the address for views a link does not name', () => {
    expect(memoryViewLink({ kind: 'shelf', key: 'you' }, 'project:x')).toBeNull()
    expect(memoryViewLink({ kind: 'inbox' }, 'project:x')).toBeNull()
    expect(memoryViewLink({ kind: 'history' }, null)).toBeNull()
  })
})
