import { describe, expect, it } from 'vitest'
import {
  TAB_CHAT_BODY_CHARS,
  buildTabChatPrompt
} from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import {
  TERMINAL_CONTEXT_LINES,
  contextChipLabel,
  diffContext,
  fileContext,
  numberLines,
  pageContext,
  shortPath,
  terminalContext,
  unifiedDiffFromLineChanges
} from './tab-context-build'

const lines = (count: number, prefix = 'line'): string =>
  Array.from({ length: count }, (_, index) => `${prefix} ${index + 1}`).join('\n')

describe('pageContext', () => {
  it('squeezes blank runs and spaces, and keeps the selection', () => {
    const context = pageContext({
      title: 'Pricing',
      url: 'https://acme.cloud/pricing',
      text: 'Plans\n\n\n\n  Team   $8  \r\nStarter',
      selection: '  Team $8 '
    })
    expect(context).toEqual({
      kind: 'page',
      title: 'Pricing',
      location: 'https://acme.cloud/pricing',
      body: 'Plans\n\nTeam $8\nStarter',
      selection: 'Team $8'
    })
  })

  it('caps a long page at the start and drops an empty selection', () => {
    const context = pageContext({
      title: '',
      url: 'u',
      text: 'x'.repeat(TAB_CHAT_BODY_CHARS + 50),
      selection: ' '
    })
    expect(context.body.length).toBe(TAB_CHAT_BODY_CHARS)
    expect(context.body.endsWith('…')).toBe(true)
    expect(context.title).toBe('u')
    expect('selection' in context).toBe(false)
  })
})

describe('terminalContext', () => {
  it('keeps only the newest lines and drops trailing blank rows', () => {
    const context = terminalContext({
      title: 'zsh',
      cwd: '/Users/me/app',
      text: `${lines(TERMINAL_CONTEXT_LINES + 10)}\n\n\n`
    })
    const body = context.body.split('\n')
    expect(body).toHaveLength(TERMINAL_CONTEXT_LINES)
    expect(body[0]).toBe('line 11')
    expect(body.at(-1)).toBe(`line ${TERMINAL_CONTEXT_LINES + 10}`)
  })
})

describe('fileContext', () => {
  it('numbers lines and records the selected range', () => {
    const context = fileContext({
      title: 'billing.ts',
      path: 'src/billing.ts',
      language: 'typescript',
      text: lines(10),
      selection: { startLine: 9, endLine: 10, text: 'line 9\nline 10' }
    })
    expect(context.body.split('\n')[0]).toBe(' 1| line 1')
    expect(context.body.split('\n')[9]).toBe('10| line 10')
    expect(context.facts).toEqual({ Language: 'typescript', 'Selected lines': '9-10' })
    expect(context.selection).toBe('line 9\nline 10')
  })
})

describe('numberLines', () => {
  it('starts from the given line', () => {
    expect(numberLines('a\nb', 99)).toBe(' 99| a\n100| b')
  })
})

describe('unifiedDiffFromLineChanges', () => {
  const original = lines(10)

  it('writes a changed range with context', () => {
    const modified = original.replace('line 5', 'LINE 5')
    const diff = unifiedDiffFromLineChanges(original, modified, [
      {
        originalStartLineNumber: 5,
        originalEndLineNumber: 5,
        modifiedStartLineNumber: 5,
        modifiedEndLineNumber: 5
      }
    ])
    expect(diff).toBe(
      ['@@ -3,5 +3,5 @@', ' line 3', ' line 4', '-line 5', '+LINE 5', ' line 6', ' line 7'].join(
        '\n'
      )
    )
  })

  it('writes a pure insert after a line', () => {
    const modified = original.replace('line 5', 'line 5\nnew a\nnew b')
    const diff = unifiedDiffFromLineChanges(original, modified, [
      {
        originalStartLineNumber: 5,
        originalEndLineNumber: 0,
        modifiedStartLineNumber: 6,
        modifiedEndLineNumber: 7
      }
    ])
    expect(diff).toBe(
      ['@@ -4,4 +4,6 @@', ' line 4', ' line 5', '+new a', '+new b', ' line 6', ' line 7'].join('\n')
    )
  })

  it('writes a pure delete', () => {
    const modified = original.replace('line 6\nline 7\n', '')
    const diff = unifiedDiffFromLineChanges(original, modified, [
      {
        originalStartLineNumber: 6,
        originalEndLineNumber: 7,
        modifiedStartLineNumber: 5,
        modifiedEndLineNumber: 0
      }
    ])
    expect(diff).toBe(
      ['@@ -4,6 +4,4 @@', ' line 4', ' line 5', '-line 6', '-line 7', ' line 8', ' line 9'].join(
        '\n'
      )
    )
  })
})

describe('diffContext and chips', () => {
  it('labels each kind for its chip', () => {
    expect(
      contextChipLabel(pageContext({ title: 'P', url: 'https://acme.cloud/pricing/', text: '' }))
    ).toBe('acme.cloud/pricing')
    expect(contextChipLabel(terminalContext({ title: 'zsh', cwd: '/a/b/c/d/e', text: '' }))).toBe(
      'zsh · …/d/e'
    )
    expect(contextChipLabel(diffContext({ title: 'Changes', path: 'src/a.ts', diff: '+x' }))).toBe(
      'src/a.ts'
    )
  })

  it('shortens the home folder', () => {
    expect(shortPath('/Users/me/app', '/Users/me')).toBe('~/app')
  })
})

describe('buildTabChatPrompt', () => {
  it('holds the context, the last turns and the question', () => {
    const prompt = buildTabChatPrompt({
      tabId: 't',
      question: 'Is Team cheaper?',
      history: [
        { role: 'user', text: 'What is this page?' },
        { role: 'assistant', text: 'A pricing page.' }
      ],
      context: pageContext({
        title: 'Pricing',
        url: 'https://acme.cloud/pricing',
        text: 'Team $8',
        selection: 'Team'
      })
    })
    expect(prompt).toContain('The person is looking at a web page.')
    expect(prompt).toContain('Address: https://acme.cloud/pricing')
    expect(prompt).toContain('They selected this part:\n<<<\nTeam\n>>>')
    expect(prompt).toContain('Person: What is this page?\nYou: A pricing page.')
    expect(prompt.endsWith('Question: Is Team cheaper?')).toBe(true)
  })

  it('leaves the tab out when the person took the context off', () => {
    const prompt = buildTabChatPrompt({ tabId: 't', question: 'Hi', history: [] })
    expect(prompt).not.toContain('looking at')
  })
})
