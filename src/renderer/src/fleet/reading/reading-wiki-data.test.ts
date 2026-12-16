import { describe, expect, it } from 'vitest'
import { toWikiInfo, wikiLinkKind } from './reading-wiki-data'
import { peekScript, toWikiPeek } from './reading-wiki-peek'

const PAGE = 'https://en.wikipedia.org/wiki/Ada_Lovelace'

describe('wikiLinkKind', () => {
  it('finds article links on the same wiki', () => {
    expect(
      wikiLinkKind('https://en.wikipedia.org/wiki/Charles_Babbage#Life', 'Babbage', PAGE)
    ).toEqual({
      kind: 'article',
      title: 'Charles Babbage',
      href: 'https://en.wikipedia.org/wiki/Charles_Babbage'
    })
    // A colon inside a title is not a namespace.
    expect(
      wikiLinkKind('https://en.wikipedia.org/wiki/Star_Wars:_Episode_IV', 'x', PAGE).kind
    ).toBe('article')
  })

  it('gives no peek to other namespaces, other sites or edit links', () => {
    for (const href of [
      'https://en.wikipedia.org/wiki/File:Ada.jpg',
      'https://en.wikipedia.org/wiki/Category:Mathematicians',
      'https://en.wikipedia.org/wiki/Talk:Ada_Lovelace',
      'https://en.wikipedia.org/wiki/User_talk:Someone',
      'https://en.wikipedia.org/w/index.php?title=Ada&action=edit',
      'https://de.wikipedia.org/wiki/Ada_Lovelace',
      'https://example.com/wiki/Thing'
    ]) {
      expect(wikiLinkKind(href, 'x', PAGE).kind).toBe('other')
    }
  })

  it('finds footnote marks and citation tags on the same page', () => {
    expect(wikiLinkKind(`${PAGE}#cite_note-born-1`, '[1]', PAGE)).toEqual({
      kind: 'note',
      label: '1'
    })
    expect(wikiLinkKind(`${PAGE}#cite_note-a`, '[note 2]', PAGE)).toEqual({
      kind: 'note',
      label: 'note 2'
    })
    expect(wikiLinkKind(`${PAGE}#forca-citation-needed`, 'citation needed', PAGE)).toEqual({
      kind: 'citation-needed'
    })
    expect(wikiLinkKind(`${PAGE}#Early_life`, 'Early life', PAGE).kind).toBe('other')
  })
})

describe('toWikiInfo', () => {
  it('checks every field from the page', () => {
    const wiki = toWikiInfo({
      site: 'Wikipedia',
      title: 'Ada Lovelace',
      description: 'Mathematician',
      hatnotes: ['See also', 42],
      facts: {
        image: 'javascript:alert(1)',
        caption: 'c',
        rows: [
          { kind: 'row', label: 'Born', value: '1815' },
          { kind: 'row', label: 'Empty', value: '' },
          'junk',
          { kind: 'head', label: 'Trailing group', value: '' }
        ]
      },
      notes: [
        [
          '1',
          'First',
          'https://example.com/source',
          'javascript:alert(1)',
          'https://web.archive.org/x'
        ],
        ['1', 'Duplicate'],
        ['__proto__', 'Safe in a Map'],
        'junk'
      ],
      simpleUrl: 'https://simple.wikipedia.org/wiki/Ada_Lovelace'
    })
    expect(wiki?.facts).toEqual({
      image: '',
      caption: 'c',
      rows: [{ kind: 'row', label: 'Born', value: '1815' }]
    })
    expect(wiki?.hatnotes).toEqual(['See also'])
    expect([...(wiki?.notes ?? [])]).toEqual([
      ['1', { text: 'First', urls: ['https://example.com/source'] }],
      ['__proto__', { text: 'Safe in a Map', urls: [] }]
    ])
    expect(wiki?.simpleUrl).toBe('https://simple.wikipedia.org/wiki/Ada_Lovelace')
    expect(toWikiInfo('nope')).toBeUndefined()
  })
})

describe('peeks', () => {
  it('keeps only safe, useful replies', () => {
    expect(
      toWikiPeek({
        title: 'Babbage',
        description: 'd',
        extract: ' A  man. ',
        image: 'http://x/y.png'
      })
    ).toEqual({ title: 'Babbage', description: 'd', extract: 'A man.', image: '' })
    expect(toWikiPeek({ title: 'Babbage', extract: '' })).toBeNull()
    expect(toWikiPeek(null)).toBeNull()
  })

  it('puts the title into the script as a string, never as code', () => {
    const script = peekScript(`Bob's "quote" </script>`)
    expect(script).toContain(JSON.stringify(`Bob's_"quote"_</script>`))
  })
})
