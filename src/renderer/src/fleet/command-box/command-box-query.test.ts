import { describe, expect, it } from 'vitest'
import { looksLikeMessage, parseCommandBoxQuery } from './command-box-query'
import { DEFAULT_WEB_SHORTCUTS, shortcutsForSpace } from './web-shortcuts'

const shortcuts = shortcutsForSpace(DEFAULT_WEB_SHORTCUTS, null)
const parse = (text: string, extra: { caret?: number; pillCount?: number } = {}) =>
  parseCommandBoxQuery({ text, shortcuts, ...extra })

describe('parseCommandBoxQuery', () => {
  it('is empty for blank text, and a message when only pills are in the box', () => {
    expect(parse('   ')).toEqual({ mode: 'empty' })
    expect(parse('', { pillCount: 2 })).toEqual({ mode: 'message', text: '' })
  })

  it('lists commands for a lone slash word, and sends a slash command with words', () => {
    expect(parse('/')).toEqual({ mode: 'command', query: '' })
    expect(parse('/rev')).toEqual({ mode: 'command', query: 'rev' })
    expect(parse('/review the start box diff')).toEqual({
      mode: 'message',
      text: '/review the start box diff'
    })
    // The box's own /model keeps its model name in the command (FOR-468).
    expect(parse('/model fab')).toEqual({ mode: 'command', query: 'model fab' })
  })

  it('reads the task, run and calc sigils', () => {
    expect(parse('#317')).toEqual({ mode: 'task', query: '317' })
    expect(parse('!pnpm test ')).toEqual({ mode: 'run', command: 'pnpm test' })
    expect(parse('= 12*7')).toEqual({ mode: 'calc', expression: '12*7' })
  })

  it('starts a mention at an @ word that ends at the caret, anywhere in the text', () => {
    expect(parse('@')).toEqual({ mode: 'mention', query: '', start: 0 })
    expect(parse('fix the bug in @start')).toEqual({ mode: 'mention', query: 'start', start: 15 })
    // The caret moved back into the text: the @ word no longer ends at it.
    expect(parse('fix @start now', { caret: 14 }).mode).toBe('message')
    // An @ inside a word, like an email address, is not a mention.
    expect(parse('mail a@b.c').mode).toBe('jump')
  })

  it('searches a site for a keyword and a space, even before any words', () => {
    const web = parse('gh react hooks')
    expect(web).toMatchObject({ mode: 'web', query: 'react hooks' })
    expect(web.mode === 'web' && web.shortcut.id).toBe('github')
    expect(parse('G ')).toMatchObject({ mode: 'web', query: '' })
    // A keyword alone is still a jump: it may be the start of a file or room name.
    expect(parse('gh')).toEqual({ mode: 'jump', query: 'gh' })
  })

  it('wins over the message rule, so a question can be searched on the web', () => {
    expect(parse('g why is the sky blue?')).toMatchObject({ mode: 'web' })
  })

  it('does not use web keywords once pills are in the box', () => {
    expect(parse('g this one', { pillCount: 1 })).toEqual({ mode: 'message', text: 'g this one' })
  })

  it('tells a jump from a message', () => {
    expect(parse('palette')).toEqual({ mode: 'jump', query: 'palette' })
    expect(parse('start box')).toEqual({ mode: 'jump', query: 'start box' })
    expect(parse('why does ⌘T open twice?').mode).toBe('message')
  })
})

describe('looksLikeMessage', () => {
  it('needs a question mark, a second line, a verb with words after it, or four words', () => {
    expect(looksLikeMessage('test')).toBe(false)
    expect(looksLikeMessage('review')).toBe(false)
    expect(looksLikeMessage('fix the')).toBe(true)
    expect(looksLikeMessage('why?')).toBe(true)
    expect(looksLikeMessage('line one\nline two')).toBe(true)
    expect(looksLikeMessage('palette results start box')).toBe(true)
    expect(looksLikeMessage('palette results')).toBe(false)
  })
})
