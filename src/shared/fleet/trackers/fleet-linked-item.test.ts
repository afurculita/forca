import { describe, expect, it } from 'vitest'
import { normalizeWorkspaceAttachmentUpdate } from '../../workspace-attachments/workspace-attachments'
import { normalizeWorkspaceAttachments } from '../../workspace-attachments/workspace-attachment-normalization'
import { normalizeWorkspaceLinkedItem } from '../../workspace-attachments/workspace-linked-item'
import { fleetTaskUri } from './tracker-types'

// Forca fork seams in upstream's linked-item code: an upstream change that drops or merges
// fleet tasks loses the workspace's link to its task silently. Run after each sync.
const local = {
  provider: 'fleet' as const,
  type: 'issue' as const,
  number: 0,
  title: 'LOCAL-1 Fix the login redirect',
  url: fleetTaskUri({ adapter: 'local', sourceId: 'repo-1', id: '1' }),
  fleetKey: 'LOCAL-1'
}

describe('fleet linked tasks', () => {
  it('survive the save path with their key, as linked item and attachment', () => {
    expect(normalizeWorkspaceLinkedItem(local)).toEqual(local)
    const saved = normalizeWorkspaceAttachmentUpdate(undefined, { linkedWorkItem: local })
    expect(saved.linkedWorkItem).toEqual(local)
    expect(saved.linkedItems).toEqual([
      {
        provider: 'fleet',
        type: 'issue',
        number: 0,
        identifier: 'LOCAL-1',
        title: local.title,
        url: local.url
      }
    ])
  })

  it('keep two tasks apart even though both have number 0', () => {
    const other = {
      ...local,
      title: 'ASANA-204812 Ship it',
      url: 'https://app.asana.com/0/1/2048120',
      fleetKey: 'ASANA-204812'
    }
    const items = normalizeWorkspaceAttachments([
      { ...local, identifier: local.fleetKey },
      { ...other, identifier: other.fleetKey }
    ])
    expect(items.map((item) => item.identifier)).toEqual(['LOCAL-1', 'ASANA-204812'])
  })

  it('reject non-web links for every provider except fleet', () => {
    expect(
      normalizeWorkspaceAttachments([{ ...local, provider: 'jira', identifier: 'X-1' }])
    ).toEqual([])
  })
})
