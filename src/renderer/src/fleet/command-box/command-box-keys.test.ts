import { describe, expect, it } from 'vitest'
import { enterAction, sourceRowRole, tabAction } from './command-box-keys'

const text = { hasText: true }

describe('enterAction', () => {
  it('opens a found thing here, in a new room with ⌥, in the background with ⇧', () => {
    expect(enterAction('open', {}, text)).toEqual({ do: 'open', placement: 'here' })
    expect(enterAction('open', { alt: true }, text)).toEqual({ do: 'open', placement: 'new-room' })
    expect(enterAction('open', { shift: true }, text)).toEqual({
      do: 'open',
      placement: 'background'
    })
    expect(enterAction('web', { shift: true }, text)).toEqual({
      do: 'open',
      placement: 'background'
    })
  })

  it('runs a shell command the same three ways', () => {
    expect(enterAction('run', {}, text)).toEqual({ do: 'run', placement: 'here' })
    expect(enterAction('run', { alt: true }, text)).toEqual({ do: 'run', placement: 'new-room' })
    expect(enterAction('run', { shift: true }, text)).toEqual({
      do: 'run',
      placement: 'background'
    })
  })

  it('sends a message to its row’s target, ⌥ forces a new room, ⇧ adds a new line', () => {
    expect(enterAction('send', {}, { hasText: true, sendTarget: 'this-room' })).toEqual({
      do: 'send',
      target: 'this-room'
    })
    expect(enterAction('send', { alt: true }, { hasText: true, sendTarget: 'this-room' })).toEqual({
      do: 'send',
      target: 'new-room'
    })
    expect(enterAction('send', { shift: true }, text)).toEqual({ do: 'newline' })
  })

  it('always sends with ⌘, on any row, when there is something to send', () => {
    expect(enterAction('open', { meta: true }, text)).toEqual({ do: 'send', target: 'new-room' })
    expect(enterAction(null, { meta: true }, text)).toEqual({ do: 'send', target: 'new-room' })
    expect(enterAction('open', { meta: true }, { hasText: false })).toEqual({ do: 'none' })
  })

  it('copies a finished sum only', () => {
    expect(enterAction('calc', {}, { hasText: true, calcReady: true })).toEqual({ do: 'copy' })
    expect(enterAction('calc', {}, { hasText: true, calcReady: false })).toEqual({ do: 'none' })
  })

  it('runs commands, inserts mentions, starts tasks', () => {
    expect(enterAction('command', { shift: true }, text)).toEqual({ do: 'command' })
    expect(enterAction('insert', {}, text)).toEqual({ do: 'insert' })
    expect(enterAction('start-task', {}, text)).toEqual({ do: 'start-task' })
  })

  it('does nothing on a hint or no row, except ⇧ still adds a new line to typed text', () => {
    expect(enterAction('hint', {}, text)).toEqual({ do: 'none' })
    expect(enterAction(null, { shift: true }, text)).toEqual({ do: 'newline' })
    expect(enterAction(null, { shift: true }, { hasText: false })).toEqual({ do: 'none' })
  })
})

describe('sourceRowRole', () => {
  it('inserts in mention mode and for agent commands and skills', () => {
    expect(sourceRowRole('files', 'mention')).toBe('insert')
    expect(sourceRowRole('skills', 'command')).toBe('insert')
    expect(sourceRowRole('agent-commands', 'command')).toBe('insert')
  })
  it('runs Forca commands and opens everything else', () => {
    expect(sourceRowRole('commands', 'command')).toBe('command')
    expect(sourceRowRole('rooms', 'jump')).toBe('open')
    expect(sourceRowRole('tasks', 'task')).toBe('open')
  })
})

describe('tabAction', () => {
  it('inserts only on an insert row', () => {
    expect(tabAction('insert')).toEqual({ do: 'insert' })
    expect(tabAction('open')).toEqual({ do: 'none' })
    expect(tabAction(null)).toEqual({ do: 'none' })
  })
})
