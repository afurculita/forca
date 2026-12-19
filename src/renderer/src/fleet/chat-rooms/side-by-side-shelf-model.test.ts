import { describe, expect, it } from 'vitest'
import type { OutsideSplit, SplitPart } from './outside-split-model'
import { splitRowName, splitSeparator, tabPartName } from './side-by-side-shelf-model'

const names: Record<string, string> = {
  google: 'google.com',
  term: 'Terminal 1',
  db: 'db shell',
  'session:fix': 'Fix the checkout bug'
}
const nameOf = (part: SplitPart): string =>
  names[part.kind === 'tab' ? part.tabId : part.chat] ?? ''

describe('splitRowName', () => {
  it('joins parts side by side with |', () => {
    const split: OutsideSplit = {
      id: 's1',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'google' },
        { kind: 'room', chat: 'session:fix' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('google.com | Fix the checkout bug')
  })

  it('joins parts one above the other with /', () => {
    const split: OutsideSplit = {
      id: 's2',
      direction: 'column',
      parts: [
        { kind: 'tab', tabId: 'term' },
        { kind: 'tab', tabId: 'db' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('Terminal 1 / db shell')
  })

  it('names every part, in order, up to four', () => {
    const split: OutsideSplit = {
      id: 's3',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'db' },
        { kind: 'tab', tabId: 'google' },
        { kind: 'room', chat: 'session:fix' },
        { kind: 'tab', tabId: 'term' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe(
      'db shell | google.com | Fix the checkout bug | Terminal 1'
    )
  })

  it('leaves out a part with no name and trims the rest', () => {
    const split: OutsideSplit = {
      id: 's4',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'gone' },
        { kind: 'tab', tabId: 'term' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('Terminal 1')
    expect(splitRowName(split, () => '  x  ')).toBe('x | x')
  })
})

describe('splitSeparator', () => {
  it('is | for a row and / for a column', () => {
    expect(splitSeparator('row')).toBe('|')
    expect(splitSeparator('column')).toBe('/')
  })
})

describe('tabPartName', () => {
  const labels = new Map([
    ['a', 'Staging site'],
    ['b', 'zsh']
  ])

  it('uses the AI name the Tabs row shows, else the label', () => {
    expect(tabPartName('b', { b: 'Unit tests' }, labels)).toBe('Unit tests')
    expect(tabPartName('a', { b: 'Unit tests' }, labels)).toBe('Staging site')
  })

  it('is empty for a tab not in the list', () => {
    expect(tabPartName('c', {}, labels)).toBe('')
  })
})
