import { describe, expect, it } from 'vitest'
import { parseCommandBoxQuery } from './command-box-query'
import { commandBoxPlan, webShortcutHome } from './command-box-rows'
import { DEFAULT_WEB_SHORTCUTS } from './web-shortcuts'

const planFor = (text: string, roomHasChat = false) =>
  commandBoxPlan(parseCommandBoxQuery({ text, shortcuts: DEFAULT_WEB_SHORTCUTS }), { roomHasChat })

describe('commandBoxPlan', () => {
  it('shows the tree for an empty box', () => {
    expect(planFor('')).toMatchObject({ showTree: true, lead: [], sources: [] })
  })

  it('searches rooms first for a short word, with Ask the agent last', () => {
    const plan = planFor('palette')
    expect(plan.sources[0]).toBe('rooms')
    expect(plan.sourceQuery).toBe('palette')
    expect(plan.tail).toEqual([{ kind: 'send', target: 'new-room', text: 'palette' }])
  })

  it('offers a new room for a message, and this room only when it has a chat', () => {
    expect(planFor('why does ⌘T open twice?').lead).toEqual([
      { kind: 'send', target: 'new-room', text: 'why does ⌘T open twice?' }
    ])
    expect(
      planFor('why does ⌘T open twice?', true).lead.map((row) => row.kind === 'send' && row.target)
    ).toEqual(['new-room', 'this-room'])
  })

  it('lists commands, the agent’s commands and skills for a slash word', () => {
    expect(planFor('/rev')).toMatchObject({
      sources: ['commands', 'agent-commands', 'skills'],
      sourceQuery: 'rev'
    })
  })

  it('searches mentionable things for an @ word', () => {
    expect(planFor('fix @start')).toMatchObject({
      sources: ['files', 'pages', 'terminals', 'rooms', 'tasks'],
      sourceQuery: 'start'
    })
  })

  it('lists tasks for #, and offers to start an agent once something is typed', () => {
    expect(planFor('#')).toMatchObject({ sources: ['tasks'], tail: [] })
    expect(planFor('#317').tail).toEqual([{ kind: 'start-task' }])
  })

  it('runs a command for !, or hints while it is empty', () => {
    expect(planFor('!pnpm test')).toMatchObject({
      lead: [{ kind: 'run', command: 'pnpm test' }],
      sources: ['terminals'],
      sourceQuery: 'pnpm test'
    })
    expect(planFor('!').lead).toEqual([{ kind: 'hint', hint: 'run-empty' }])
  })

  it('answers a sum for =, with no answer until it is whole', () => {
    expect(planFor('=12*7').lead).toEqual([{ kind: 'calc', expression: '12*7', value: '84' }])
    expect(planFor('=12*').lead).toEqual([{ kind: 'calc', expression: '12*', value: null }])
    expect(planFor('=').lead).toEqual([{ kind: 'hint', hint: 'calc-empty' }])
  })

  it('searches the site for a keyword and words, or opens the site with no words', () => {
    const search = planFor('gh react hooks').lead[0]
    expect(search).toMatchObject({
      kind: 'web',
      query: 'react hooks',
      url: 'https://github.com/search?q=react%20hooks'
    })
    expect(planFor('gh ').lead[0]).toMatchObject({
      kind: 'web',
      query: '',
      url: 'https://github.com'
    })
  })
})

describe('webShortcutHome', () => {
  it('is the origin of the search address', () => {
    expect(webShortcutHome({ url: 'https://en.wikipedia.org/w/index.php?search=%s' })).toBe(
      'https://en.wikipedia.org'
    )
    expect(webShortcutHome({ url: 'not a url %s' })).toBe('not a url %s')
  })
})
