import { describe, expect, it } from 'vitest'
import type { TabChatContext } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import {
  nextAttachments,
  tabAttachmentPending,
  type TabChatThreadTurn
} from './tab-chat-attachments'

function page(location: string, selection?: string): TabChatContext {
  return {
    kind: 'page',
    title: 'Acme',
    location,
    body: 'Plans',
    ...(selection ? { selection } : {})
  }
}

const base = { turns: [] as TabChatThreadTurn[], contextOff: false, selectionOff: false }

describe('tab chat attachments', () => {
  it('attaches the tab to the first question', () => {
    expect(nextAttachments({ ...base, context: page('https://acme.test/pricing') }, 'Sel')).toEqual(
      [{ kind: 'tab', label: 'acme.test/pricing' }]
    )
  })

  it('does not attach the same tab again on a follow-up', () => {
    const turns: TabChatThreadTurn[] = [
      { role: 'user', text: 'How much?', attached: [{ kind: 'tab', label: 'acme.test/pricing' }] },
      { role: 'assistant', text: '8 dollars' }
    ]
    const state = { ...base, turns, context: page('https://acme.test/pricing') }
    expect(tabAttachmentPending(state)).toBe(false)
    expect(nextAttachments(state, 'Sel')).toEqual([])
  })

  it('attaches the tab again when it changed', () => {
    const turns: TabChatThreadTurn[] = [
      { role: 'user', text: 'How much?', attached: [{ kind: 'tab', label: 'acme.test/pricing' }] }
    ]
    const state = { ...base, turns, context: page('https://acme.test/about') }
    expect(nextAttachments(state, 'Sel')).toEqual([{ kind: 'tab', label: 'acme.test/about' }])
  })

  it('attaches a selection to every question that sends one', () => {
    const turns: TabChatThreadTurn[] = [
      { role: 'user', text: 'Hi', attached: [{ kind: 'tab', label: 'acme.test/pricing' }] }
    ]
    const state = { ...base, turns, context: page('https://acme.test/pricing', 'a\nb') }
    expect(nextAttachments(state, 'Selection · 2 lines')).toEqual([
      { kind: 'selection', label: 'Selection · 2 lines' }
    ])
    expect(nextAttachments({ ...state, selectionOff: true }, 'Sel')).toEqual([])
  })

  it('attaches nothing with the tab switched off, and keeps the tab pending', () => {
    const state = { ...base, contextOff: true, context: page('https://acme.test/pricing') }
    expect(nextAttachments(state, 'Sel')).toEqual([])
    expect(tabAttachmentPending(state)).toBe(true)
  })
})
