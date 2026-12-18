import { describe, expect, it } from 'vitest'
import { cleanMemoryLine, pickSolvedBefore, solvedBeforeWords } from './command-box-solved'

describe('"Solved before"', () => {
  it('searches a question by its key words', () => {
    expect(solvedBeforeWords('why does the e2e build break in the main checkout?')).toEqual([
      'e2e',
      'build',
      'break',
      'main',
      'checkout'
    ])
    expect(solvedBeforeWords('how do I push to the fork')).toEqual(['push', 'fork'])
  })

  it('searches nothing for a request, a second line or a question with no key word', () => {
    expect(solvedBeforeWords('fix the flaky start box test')).toBeNull()
    expect(solvedBeforeWords('why does it\nbreak?')).toBeNull()
    expect(solvedBeforeWords('why is that?')).toBeNull()
  })

  it('cleans a memory line for its row', () => {
    expect(
      cleanMemoryLine(
        '- 2026-12-16 Lesson: E2E builds share out/; use a worktree · from: Claude Chat "Rooms"'
      )
    ).toBe('Lesson: E2E builds share out/; use a worktree')
  })

  it('keeps lines with two key words, lessons first, two at most', () => {
    const words = ['e2e', 'build', 'main', 'checkout']
    const hits = [
      { scope: 'project:forca', file: 'MEMORY.md', line: '- 2026-12-16 Main checkout is shared' },
      { scope: 'you', file: 'MEMORY.md', line: '- e2e is slow' },
      {
        scope: 'project:forca',
        file: 'MEMORY.md',
        line: '- 2026-12-16 Lesson: E2E builds in the main checkout share out/'
      },
      { scope: 'knowledge', file: 'k.md', line: 'Build the main e2e app first' }
    ]
    expect(pickSolvedBefore(hits, words)).toEqual([
      { text: 'Lesson: E2E builds in the main checkout share out/', source: 'project' },
      { text: 'Build the main e2e app first', source: 'knowledge' }
    ])
  })
})
