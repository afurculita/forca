import { describe, expect, it } from 'vitest'
import { isStableHostName, stableAddressFor, stableHostName, stableHostOfUrl } from './stable-hosts'

describe('stableHostName', () => {
  it('names a worktree after its folder and its repo', () => {
    expect(
      stableHostName({
        repoName: 'My App',
        repoPath: '/code/my-app',
        worktreePath: '/code/worktrees/my-app/Feat_Login'
      })
    ).toBe('feat-login.my-app.forca.localhost')
  })

  it('calls the repo folder itself main', () => {
    expect(
      stableHostName({ repoName: 'forca', repoPath: '/code/forca/', worktreePath: '/code/forca' })
    ).toBe('main.forca.forca.localhost')
  })
})

describe('isStableHostName', () => {
  it('takes exactly a worktree and a repo label', () => {
    expect(isStableHostName('feat.app.forca.localhost')).toBe(true)
    expect(isStableHostName('Feat.App.Forca.Localhost')).toBe(true)
    expect(isStableHostName('app.forca.localhost')).toBe(false)
    expect(isStableHostName('a.b.c.forca.localhost')).toBe(false)
    expect(isStableHostName('feat.app.orca.localhost')).toBe(false)
    expect(isStableHostName('localhost')).toBe(false)
  })
})

describe('stableHostOfUrl', () => {
  it('reads the stable name of a page', () => {
    expect(stableHostOfUrl('http://feat.app.forca.localhost:36722/x')).toBe(
      'feat.app.forca.localhost'
    )
    expect(stableHostOfUrl('http://localhost:3000/')).toBeNull()
    expect(stableHostOfUrl('file:///feat.app.forca.localhost')).toBeNull()
    expect(stableHostOfUrl('not a url')).toBeNull()
  })
})

describe('stableAddressFor', () => {
  it('keeps the page path, query and fragment', () => {
    expect(
      stableAddressFor('http://a.b.forca.localhost:36722', 'http://localhost:5173/x?y=1#z')
    ).toBe('http://a.b.forca.localhost:36722/x?y=1#z')
    expect(stableAddressFor('http://a.b.forca.localhost:36722')).toBe(
      'http://a.b.forca.localhost:36722/'
    )
  })
})
