import { describe, expect, it } from 'vitest'
import { childPlaceChoices } from './child-places'

const repo = (id: string, kind: 'git' | 'folder') => ({ id, kind, displayName: id.toUpperCase() })

describe('childPlaceChoices', () => {
  it('lists the other git repos, and folders with the workspace a chat opens in', () => {
    const choices = childPlaceChoices(
      [repo('here', 'git'), repo('site', 'git'), repo('notes', 'folder'), repo('empty', 'folder')],
      { notes: [{ id: 'wt-notes' }] },
      'here'
    )
    expect(choices.repos).toEqual([{ repoId: 'site', name: 'SITE' }])
    // A folder with no workspace listed yet can't take a chat, so it is left out.
    expect(choices.folders).toEqual([{ worktreeId: 'wt-notes', name: 'NOTES' }])
  })

  it('shows at most six of each', () => {
    const many = Array.from({ length: 9 }, (_, index) => repo(`r${index}`, 'git'))
    expect(childPlaceChoices(many, {}, null).repos).toHaveLength(6)
  })
})
