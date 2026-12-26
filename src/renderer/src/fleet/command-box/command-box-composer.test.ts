import { describe, expect, it, vi } from 'vitest'
import { commandBoxComposerKey } from './command-box-composer-keys'
import {
  attachCommandBoxComposer,
  countComposerPills,
  flatComposerText,
  sendCommandBoxMessage,
  takeCommandBoxLaunch
} from './command-box-composer-store'
import type { NativeChatComposerHandle } from '@/store/native-chat/mounted-composers/native-chat-composer-handle'

const key = (
  name: string,
  mods: Partial<{ shiftKey: boolean; altKey: boolean; metaKey: boolean; ctrlKey: boolean }> = {}
) => ({ key: name, shiftKey: false, altKey: false, metaKey: false, ctrlKey: false, ...mods })

const state = (over: Partial<Parameters<typeof commandBoxComposerKey>[1]> = {}) => ({
  pickerOpen: false,
  message: false,
  text: 'gh react',
  mac: true,
  ...over
})

describe('commandBoxComposerKey', () => {
  it('leaves every key to the input while its @ or / menu is open', () => {
    for (const name of ['ArrowDown', 'Enter', 'Escape']) {
      expect(commandBoxComposerKey(key(name), state({ pickerOpen: true }))).toBe('composer')
    }
  })

  it('moves in the list with the arrows, except inside a multi-line message', () => {
    expect(commandBoxComposerKey(key('ArrowDown'), state())).toBe('move')
    expect(commandBoxComposerKey(key('ArrowUp'), state({ message: true, text: 'fix it' }))).toBe(
      'move'
    )
    expect(commandBoxComposerKey(key('ArrowUp'), state({ message: true, text: 'one\ntwo' }))).toBe(
      'composer'
    )
  })

  it('does the selected row on Enter, and ⌥Enter too (the pick notes the new room)', () => {
    expect(commandBoxComposerKey(key('Enter'), state())).toBe('submit')
    expect(commandBoxComposerKey(key('Enter', { altKey: true }), state())).toBe('submit')
  })

  it('opens in the background on ⇧Enter, but adds a line while writing a message', () => {
    expect(commandBoxComposerKey(key('Enter', { shiftKey: true }), state())).toBe('background')
    expect(commandBoxComposerKey(key('Enter', { shiftKey: true }), state({ message: true }))).toBe(
      'composer'
    )
  })

  it('always sends on ⌘Enter (Ctrl off the Mac) once there is text', () => {
    expect(commandBoxComposerKey(key('Enter', { metaKey: true }), state())).toBe('send')
    expect(commandBoxComposerKey(key('Enter', { metaKey: true }), state({ text: ' ' }))).toBe(
      'composer'
    )
    expect(commandBoxComposerKey(key('Enter', { ctrlKey: true }), state({ mac: false }))).toBe(
      'send'
    )
  })

  it('clears the text on Esc, then closes the box', () => {
    expect(commandBoxComposerKey(key('Escape'), state())).toBe('clear')
    expect(commandBoxComposerKey(key('Escape'), state({ text: '' }))).toBe('dismiss')
  })

  it('leaves typing and Tab to the input', () => {
    expect(commandBoxComposerKey(key('a'), state())).toBe('composer')
    expect(commandBoxComposerKey(key('Tab'), state())).toBe('composer')
  })
})

describe('countComposerPills', () => {
  it('counts every node that is not text, a paragraph or a line break', () => {
    expect(countComposerPills(undefined)).toBe(0)
    expect(
      countComposerPills({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text' },
              { type: 'fileReference' },
              { type: 'hardBreak' },
              { type: 'skill' }
            ]
          }
        ]
      })
    ).toBe(2)
  })
})

describe('flatComposerText', () => {
  it('puts lines on one line for the search field', () => {
    expect(flatComposerText('fix this\n  and that')).toBe('fix this and that')
  })
})

describe('sendCommandBoxMessage', () => {
  it('asks the input to submit and hands its message to the launch once', () => {
    const submit = vi.fn()
    const handle = { submit } as unknown as NativeChatComposerHandle
    const launch = vi.fn(() => true)
    expect(sendCommandBoxMessage(launch)).toBe(false)
    attachCommandBoxComposer(handle)
    expect(sendCommandBoxMessage(launch)).toBe(true)
    expect(submit).toHaveBeenCalledOnce()
    expect(takeCommandBoxLaunch()).toBe(launch)
    expect(takeCommandBoxLaunch()).toBeNull()
    attachCommandBoxComposer(null)
  })
})
