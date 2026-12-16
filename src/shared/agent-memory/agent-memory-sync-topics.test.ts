import { describe, expect, it } from 'vitest'
import { mergeMemoryText } from './agent-memory-sync-merge'
import { mergeTopicsText, parseSavedTopics } from './agent-memory-sync-topics'

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`

describe('topics.json sync merge', () => {
  it('keeps each machine’s changes to different topics and fields', () => {
    const base = json([{ id: 'career', loads: 'asked' }])
    const ours = json([
      { id: 'career', loads: 'always' },
      { id: 'garden', name: 'Garden' }
    ])
    const theirs = json([
      { id: 'career', loads: 'asked', name: 'Work' },
      { id: 'cars', name: 'Cars' }
    ])
    expect(parseSavedTopics(mergeTopicsText(base, ours, theirs))).toEqual([
      { id: 'career', loads: 'always', name: 'Work' },
      { id: 'garden', name: 'Garden' },
      { id: 'cars', name: 'Cars' }
    ])
  })

  it('lets this machine win a field both changed, and ignores key order', () => {
    const base = json([{ id: 'life', name: 'Life', loads: 'asked' }])
    const ours = json([{ id: 'life', name: 'My life', loads: 'asked' }])
    const theirs = json([{ loads: 'asked', name: 'Home', id: 'life' }])
    expect(parseSavedTopics(mergeTopicsText(base, ours, theirs))).toEqual([
      { id: 'life', name: 'My life', loads: 'asked' }
    ])
  })

  it('never lets a broken copy wipe the other side', () => {
    const good = json([{ id: 'career', loads: 'always' }])
    expect(mergeTopicsText(null, good, '[{"id": "car')).toBe(good)
    expect(parseSavedTopics(mergeTopicsText(null, '{oops', good))).toEqual([
      { id: 'career', loads: 'always' }
    ])
    expect(parseSavedTopics('not json')).toBeNull()
    expect(parseSavedTopics(null)).toEqual([])
  })
})

describe('fact merge ignores the topic tag', () => {
  it('keeps one line when both machines filed a fact under different topics', () => {
    const base = '# Memory\n\n- 2026-12-10 Fact: Uses a Mac · from: chat\n'
    const ours = '# Memory\n\n- 2026-12-10 Fact: Uses a Mac · topic: tools-setup · from: chat\n'
    const theirs = '# Memory\n\n- 2026-12-10 Fact: Uses a Mac · topic: profile · from: chat\n'
    const merged = mergeMemoryText({
      base,
      ours,
      theirs,
      history: [],
      scopeKey: 'you',
      baseAt: null
    })
    expect(merged.match(/Uses a Mac/g)).toHaveLength(1)
    expect(merged).toContain('topic: tools-setup')
  })

  it('takes their new topic when only they moved the fact', () => {
    const base = '# Memory\n\n- 2026-12-10 Fact: Uses a Mac · topic: profile\n'
    const theirs = '# Memory\n\n- 2026-12-10 Fact: Uses a Mac · topic: tools-setup\n'
    const merged = mergeMemoryText({
      base,
      ours: base,
      theirs,
      history: [],
      scopeKey: 'you',
      baseAt: null
    })
    expect(merged.match(/Uses a Mac/g)).toHaveLength(1)
    expect(merged).toContain('topic: tools-setup')
  })
})
