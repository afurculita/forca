import { describe, expect, it } from 'vitest'
import { profileDeleteImpact } from './profile-delete-impact'

const base = {
  profileId: 'p1',
  projects: [],
  workspaces: [],
  openTabProfileIds: [],
  defaultForNewTabs: null
}

describe('profileDeleteImpact', () => {
  it('says nothing uses an unused profile', () => {
    expect(profileDeleteImpact(base)).toEqual(['Nothing uses this profile right now.'])
  })

  it('lists every project, workspace and tab that falls back', () => {
    expect(
      profileDeleteImpact({
        ...base,
        projects: [
          { name: 'forca', profileId: 'p1' },
          { name: 'other', profileId: 'p2' }
        ],
        workspaces: [{ name: 'billing', profileId: 'p1' }],
        openTabProfileIds: ['p1', 'default', 'p1'],
        defaultForNewTabs: 'p1'
      })
    ).toEqual([
      'New tabs go back to the Default profile.',
      'Project forca goes back to the Browser setting.',
      'Workspace billing goes back to its project default.',
      '2 open tabs will reload in their project default.'
    ])
  })

  it('uses the singular for one tab', () => {
    expect(profileDeleteImpact({ ...base, openTabProfileIds: ['p1'] })).toEqual([
      '1 open tab will reload in its project default.'
    ])
  })
})
