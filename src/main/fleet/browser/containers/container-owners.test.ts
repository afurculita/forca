import { describe, expect, it, vi } from 'vitest'
import type { BrowserProfileSiteStore } from '../../../browser/site-settings/browser-profile-site-store'
import {
  forcaContainerIdsOf,
  forcaContainerOwnerId,
  forcaContainerParentId,
  setKnownContainers,
  withContainerSiteOwners
} from './container-owners'

const look = { name: 'Work', color: '#ea580c', icon: '💼' }

describe('container owners', () => {
  it('maps a container to its profile and leaves other ids alone', () => {
    setKnownContainers([
      { id: 'c1', parentProfileId: 'p1', ...look },
      { id: 'c2', parentProfileId: 'p1', ...look },
      { id: 'c3', parentProfileId: 'p2', ...look }
    ])
    expect(forcaContainerParentId('c1')).toBe('p1')
    expect(forcaContainerParentId('p1')).toBeNull()
    expect(forcaContainerOwnerId('c3')).toBe('p2')
    expect(forcaContainerOwnerId('default')).toBe('default')
    expect(forcaContainerIdsOf('p1')).toEqual(['c1', 'c2'])
    setKnownContainers([])
    expect(forcaContainerOwnerId('c1')).toBe('c1')
  })

  it('reads and saves site settings under the profile but forgets only the container', () => {
    setKnownContainers([{ id: 'c1', parentProfileId: 'p1', ...look }])
    const store: BrowserProfileSiteStore<string> = {
      configure: vi.fn(),
      get: vi.fn(() => 'allow'),
      update: vi.fn(),
      list: vi.fn(() => []),
      forget: vi.fn(),
      isSaved: vi.fn(() => true)
    }
    const wrapped = withContainerSiteOwners(store)
    expect(wrapped.get('c1', 'https://a.test')).toBe('allow')
    const deny = () => 'deny'
    wrapped.update('c1', 'https://a.test', deny)
    wrapped.list('c1')
    wrapped.forget('c1')
    wrapped.get('p2', 'https://a.test')
    expect(store.get).toHaveBeenNthCalledWith(1, 'p1', 'https://a.test')
    expect(store.update).toHaveBeenCalledWith('p1', 'https://a.test', deny)
    expect(store.list).toHaveBeenCalledWith('p1')
    expect(store.forget).toHaveBeenCalledWith('c1')
    expect(store.get).toHaveBeenNthCalledWith(2, 'p2', 'https://a.test')
  })
})
