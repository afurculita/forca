import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { dropRoomChatPane, letItActPrompt } from './room-float-model'
import { pageContext } from './tab-context-build'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const split = (first: TabGroupLayoutNode, second: TabGroupLayoutNode): TabGroupLayoutNode => ({
  type: 'split',
  direction: 'horizontal',
  first,
  second
})

describe('dropRoomChatPane', () => {
  const panes = { left: 'chat', right: 'tabs' }

  it('keeps only the tabs pane of the room split', () => {
    expect(dropRoomChatPane(split(leaf('chat'), leaf('tabs')), panes)).toEqual(leaf('tabs'))
  })

  it('finds the room split inside a bigger layout and leaves the rest as is', () => {
    const other = leaf('other')
    const layout = split(other, split(leaf('chat'), leaf('tabs')))
    const dropped = dropRoomChatPane(layout, panes)
    expect(dropped).toEqual(split(other, leaf('tabs')))
    if (dropped.type === 'split') {
      expect(dropped.first).toBe(other)
    }
  })

  it('returns the same layout when there is no room split', () => {
    const layout = split(leaf('tabs'), leaf('chat'))
    expect(dropRoomChatPane(layout, panes)).toBe(layout)
  })
})

describe('letItActPrompt', () => {
  const context = pageContext({
    title: 'Acme pricing',
    url: 'https://acme.cloud/pricing',
    text: 'Team $8'
  })

  it('holds the tab, the quick talk and the last question as the task', () => {
    const prompt = letItActPrompt(context, [
      { role: 'user', text: 'Is Team cheaper?' },
      { role: 'assistant', text: 'Yes.' },
      { role: 'user', text: 'Start a Team trial' }
    ])
    expect(prompt).toContain('I am looking at a web page: Acme pricing')
    expect(prompt).toContain('orca browser')
    expect(prompt).toContain('Me: Is Team cheaper?\nAnswer: Yes.')
    expect(prompt.endsWith('Now act on it: Start a Team trial')).toBe(true)
  })

  it('asks what to do when there was no talk yet', () => {
    expect(letItActPrompt(null, [])).toBe('Ask me what to do with it, in one short question.')
  })
})
