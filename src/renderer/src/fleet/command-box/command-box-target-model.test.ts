import { describe, expect, it } from 'vitest'
import {
  lastLines,
  mentionedChats,
  stripChatMention,
  withTerminalOutput,
  type CommandBoxChat
} from './command-box-target-model'

const chat = (name: string, id = name): CommandBoxChat => ({
  chat: `session:${id}` as const,
  tabId: `tab-${id}`,
  name
})

describe('mentionedChats', () => {
  const chats = [chat('Fix'), chat('Fix login'), chat('Docs')]

  it('finds a chat named with @, the longest name first', () => {
    expect(mentionedChats('@Fix login why does it fail?', chats).map((c) => c.name)).toEqual([
      'Fix login'
    ])
    expect(mentionedChats('ask @fix and @Docs.', chats).map((c) => c.name)).toEqual(['Fix', 'Docs'])
  })

  it('needs the @ to stand on its own', () => {
    expect(mentionedChats('mail me@Docs', chats)).toEqual([])
    expect(mentionedChats('@Docsy', chats)).toEqual([])
    expect(mentionedChats('Docs please', chats)).toEqual([])
  })
})

describe('stripChatMention', () => {
  it('drops the mention and tidies the spaces it leaves', () => {
    expect(stripChatMention('@Fix login why does it fail?', 'Fix login')).toBe('why does it fail?')
    expect(stripChatMention('please @Docs, add a note', 'Docs')).toBe('please , add a note')
    expect(stripChatMention('first line\n@Docs second', 'Docs')).toBe('first line\nsecond')
  })
})

describe('lastLines', () => {
  it('keeps the last lines and drops blank ones at the end', () => {
    expect(lastLines('a\nb\nc\n\n  \n', 2)).toBe('b\nc')
    expect(lastLines('only', 5)).toBe('only')
  })
})

describe('withTerminalOutput', () => {
  it('puts the output under the message, fenced', () => {
    expect(withTerminalOutput('fix it', 'pnpm dev', 'Error: boom')).toBe(
      'fix it\n\nLast output of the terminal "pnpm dev":\n```text\nError: boom\n```'
    )
  })

  it('uses a longer fence when the output holds one, and adds nothing for no output', () => {
    expect(withTerminalOutput('x', 't', 'a ``` b')).toContain('````text\na ``` b\n````')
    expect(withTerminalOutput('x', 't', '  \n')).toBe('x')
  })
})
