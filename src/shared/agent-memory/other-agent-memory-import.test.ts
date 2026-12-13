import { describe, expect, it } from 'vitest'
import {
  addedMemoriesFacts,
  codexMemoryFacts,
  fittedImportText,
  rememberCoreFacts
} from './other-agent-memory-import'

const CODEX = [
  '# Task Group: Running app',
  'scope: Local health.',
  'applies_to: cwd=/Users/me/Developer/running; reuse_rule=check first.',
  '',
  '## Task 1: Build apps',
  '',
  '### keywords',
  '',
  '- Running, Crest',
  '',
  '## User preferences',
  '',
  '- The user wants replies in simple English. [Task 1]',
  '',
  '## Reusable knowledge',
  '',
  '- Health data lives in `health/`. [Task 1, Task 2]',
  '',
  '## Failures and how to do differently',
  '',
  '- Deleting the export before checking it lost data; verify first.',
  '',
  '# Task Group: No folder',
  '',
  '## Reusable knowledge',
  '',
  '- A fact with no folder is left out.'
].join('\n')

describe('codexMemoryFacts', () => {
  it('reads preferences as You and knowledge and failures as the named folder', () => {
    expect(codexMemoryFacts(CODEX)).toEqual([
      {
        scope: 'you',
        cwd: '/Users/me/Developer/running',
        fact: 'Prefers: The user wants replies in simple English.'
      },
      {
        scope: 'project',
        cwd: '/Users/me/Developer/running',
        fact: 'Fact: Health data lives in `health/`.'
      },
      {
        scope: 'project',
        cwd: '/Users/me/Developer/running',
        fact: 'Lesson: Deleting the export before checking it lost data; verify first.'
      }
    ])
  })
})

describe('addedMemoriesFacts', () => {
  it('reads only the Added Memories section', () => {
    const text = '# Rules\n- Use tabs\n\n## Gemini Added Memories\n- My dog is named Rex\n'
    expect(addedMemoriesFacts(text)).toEqual([
      { scope: 'you', cwd: null, fact: 'Fact: My dog is named Rex' }
    ])
  })
})

describe('rememberCoreFacts', () => {
  it('skips headings, comments and code', () => {
    const text = '# Core\n<!-- note -->\n- Ships on Fridays\n```\ncode\n```\nPlain line\n'
    expect(rememberCoreFacts(text, '/repo').map((found) => found.fact)).toEqual([
      'Fact: Ships on Fridays',
      'Fact: Plain line'
    ])
  })
})

describe('fittedImportText', () => {
  it('cuts a long note at a sentence end, or drops it', () => {
    const sentence = 'This sentence is long enough to be a real fact about the project. '
    expect(fittedImportText(sentence.repeat(10))?.endsWith('project.')).toBe(true)
    expect(fittedImportText('x'.repeat(500))).toBeNull()
  })
})
