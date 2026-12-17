import { describe, expect, it } from 'vitest'
import { ciRunFrom } from './link-ci-run'

describe('ciRunFrom', () => {
  it('reads the branch, pull requests and whether the run failed', () => {
    expect(
      ciRunFrom({
        head_branch: 'fix/login',
        conclusion: 'failure',
        pull_requests: [{ number: 42 }, { number: 'x' }]
      })
    ).toEqual({ branch: 'fix/login', prNumbers: [42], failed: true })
    expect(ciRunFrom({ head_branch: 'main', conclusion: 'success', pull_requests: [] })).toEqual({
      branch: 'main',
      prNumbers: [],
      failed: false
    })
  })

  it('does not know yet while the run is going', () => {
    expect(ciRunFrom({ head_branch: 'main', conclusion: null })?.failed).toBeNull()
    expect(ciRunFrom('nope')).toBeNull()
  })
})
