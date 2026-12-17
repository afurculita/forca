import { describe, expect, it } from 'vitest'
import { errorAction, forgeAction } from './link-actions'

const parts = (path: string) => path.split('/').filter(Boolean)

describe('forgeAction', () => {
  it('knows review comments on pull and merge requests', () => {
    expect(forgeAction(parts('pull/42'), '#discussion_r1234')).toEqual({
      kind: 'review-comment',
      number: 42
    })
    expect(forgeAction(parts('pull/42/files'), '#r99')).toEqual({
      kind: 'review-comment',
      number: 42
    })
    expect(forgeAction(parts('pull/42'), '#pullrequestreview-7')).toEqual({
      kind: 'review-comment',
      number: 42
    })
    expect(forgeAction(parts('merge_requests/5'), '#note_88')).toEqual({
      kind: 'review-comment',
      number: 5
    })
  })

  it('leaves a plain pull request link alone', () => {
    expect(forgeAction(parts('pull/42'), '')).toBeNull()
    expect(forgeAction(parts('pull/42'), '#top')).toBeNull()
  })

  it('knows CI runs, jobs and Checks tabs', () => {
    expect(forgeAction(parts('actions/runs/123/job/456'), '')).toEqual({
      kind: 'ci-run',
      runId: '123',
      number: null
    })
    expect(forgeAction(parts('runs/123'), '')).toEqual({
      kind: 'ci-run',
      runId: '123',
      number: null
    })
    expect(forgeAction(parts('pipelines/77'), '')).toEqual({
      kind: 'ci-run',
      runId: '77',
      number: null
    })
    expect(forgeAction(parts('pull/42/checks'), '')).toEqual({
      kind: 'ci-run',
      runId: null,
      number: 42
    })
    expect(forgeAction(parts('commit/abc123/checks/9'), '')).toEqual({
      kind: 'ci-run',
      runId: null,
      number: null
    })
    expect(forgeAction(parts('actions'), '')).toBeNull()
  })
})

describe('errorAction', () => {
  it('knows the common error trackers', () => {
    expect(errorAction('https://acme.sentry.io/issues/4567/?project=12')).toEqual({
      kind: 'error',
      service: 'Sentry'
    })
    expect(errorAction('https://sentry.io/organizations/acme/issues/4567/')).toEqual({
      kind: 'error',
      service: 'Sentry'
    })
    expect(errorAction('https://app.bugsnag.com/acme/api/errors/5f1a2b')?.kind).toBe('error')
    expect(errorAction('https://rollbar.com/acme/api/items/31/')?.kind).toBe('error')
    expect(errorAction('https://app.honeybadger.io/projects/1/faults/2')?.kind).toBe('error')
    expect(errorAction('https://app.datadoghq.eu/error-tracking/issue/abc')?.kind).toBe('error')
  })

  it('leaves other pages of those sites alone', () => {
    expect(errorAction('https://acme.sentry.io/dashboards/')).toBeNull()
    expect(errorAction('https://sentry.io/pricing/')).toBeNull()
  })
})

describe('actionPrompt', () => {
  it('asks the agent in plain words, with the link', async () => {
    const { actionPrompt } = await import('./link-actions')
    const url = 'https://github.com/acme/api/pull/42#discussion_r1'
    expect(actionPrompt({ kind: 'review-comment', number: 42 }, url)).toContain(
      `A reviewer left a comment on pull request #42: ${url}`
    )
    expect(
      actionPrompt({ kind: 'ci-run', runId: '123', number: null }, 'https://x/runs/123')
    ).toContain('gh run view 123 --log-failed')
    expect(
      actionPrompt({ kind: 'error', service: 'Sentry' }, 'https://acme.sentry.io/issues/1/')
    ).toContain('do not change code until I say so')
  })
})
