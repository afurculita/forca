import { describe, expect, it } from 'vitest'
import { buildProjectLinks, failingChecksUrl, shortBranchName } from './project-links'

describe('buildProjectLinks', () => {
  it('builds GitHub links from an SSH remote', () => {
    const links = buildProjectLinks({
      remoteUrl: 'git@github.com:acme/app.git',
      branch: 'refs/heads/feat/new-tab'
    })
    expect(links?.provider).toBe('github')
    expect(links?.repoPath).toBe('acme/app')
    expect(links?.links.map((link) => [link.kind, link.url])).toEqual([
      ['repository', 'https://github.com/acme/app'],
      ['pulls', 'https://github.com/acme/app/pulls'],
      ['issues', 'https://github.com/acme/app/issues'],
      ['actions', 'https://github.com/acme/app/actions'],
      ['releases', 'https://github.com/acme/app/releases'],
      ['branch', 'https://github.com/acme/app/tree/feat/new-tab']
    ])
    expect(links?.createReviewUrl).toBe('https://github.com/acme/app/compare/feat/new-tab?expand=1')
  })

  it('uses GitLab paths, also for a self-hosted GitLab', () => {
    const links = buildProjectLinks({
      remoteUrl: 'https://gitlab.example.com/group/sub/app.git',
      branch: 'fix'
    })
    expect(links?.provider).toBe('gitlab')
    expect(links?.links.find((link) => link.kind === 'pulls')?.url).toBe(
      'https://gitlab.example.com/group/sub/app/-/merge_requests'
    )
    expect(links?.createReviewUrl).toBe(
      'https://gitlab.example.com/group/sub/app/-/merge_requests/new?merge_request%5Bsource_branch%5D=fix'
    )
  })

  it('has no releases link on Bitbucket', () => {
    const links = buildProjectLinks({ remoteUrl: 'git@bitbucket.org:team/app.git', branch: 'x' })
    expect(links?.provider).toBe('bitbucket')
    expect(links?.links.some((link) => link.kind === 'releases')).toBe(false)
    expect(links?.createReviewUrl).toBe('https://bitbucket.org/team/app/pull-requests/new?source=x')
  })

  it('knows Gitea and Codeberg', () => {
    const links = buildProjectLinks({ remoteUrl: 'https://codeberg.org/me/app.git', branch: 'b' })
    expect(links?.provider).toBe('gitea')
    expect(links?.links.find((link) => link.kind === 'branch')?.url).toBe(
      'https://codeberg.org/me/app/src/branch/b'
    )
  })

  it('offers no "create" link on the default branch or a detached HEAD', () => {
    expect(
      buildProjectLinks({
        remoteUrl: 'git@github.com:a/b.git',
        branch: 'main',
        isDefaultBranch: true
      })?.createReviewUrl
    ).toBeNull()
    const detached = buildProjectLinks({ remoteUrl: 'git@github.com:a/b.git', branch: '' })
    expect(detached?.createReviewUrl).toBeNull()
    expect(detached?.links.some((link) => link.kind === 'branch')).toBe(false)
  })

  it('returns null with no remote, a local path, or an unknown host', () => {
    expect(buildProjectLinks({ remoteUrl: null, branch: 'x' })).toBeNull()
    expect(buildProjectLinks({ remoteUrl: '/srv/git/app.git', branch: 'x' })).toBeNull()
    expect(buildProjectLinks({ remoteUrl: 'git@git.example.com:a/b.git', branch: 'x' })).toBeNull()
  })
})

describe('shortBranchName', () => {
  it('strips refs/heads and drops HEAD', () => {
    expect(shortBranchName('refs/heads/a/b')).toBe('a/b')
    expect(shortBranchName('HEAD')).toBeNull()
    expect(shortBranchName(undefined)).toBeNull()
  })
})

describe('failingChecksUrl', () => {
  it('points at the checks page where the host has one', () => {
    expect(failingChecksUrl('https://github.com/a/b/pull/3', 'github')).toBe(
      'https://github.com/a/b/pull/3/checks'
    )
    expect(failingChecksUrl('https://gitlab.com/a/b/-/merge_requests/3', 'gitlab')).toBe(
      'https://gitlab.com/a/b/-/merge_requests/3/pipelines'
    )
    expect(failingChecksUrl('https://bitbucket.org/a/b/pull-requests/3/', 'bitbucket')).toBe(
      'https://bitbucket.org/a/b/pull-requests/3'
    )
  })
})
