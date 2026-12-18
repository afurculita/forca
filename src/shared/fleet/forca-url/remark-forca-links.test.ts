import { describe, expect, it } from 'vitest'
import { linkBareForcaUrls } from './remark-forca-links'

function paragraph(...children: { type: string; value?: string; url?: string }[]) {
  return { type: 'root', children: [{ type: 'paragraph', children }] }
}

function linksIn(tree: ReturnType<typeof paragraph>): (string | undefined)[] {
  return tree.children[0].children.filter((node) => node.type === 'link').map((node) => node.url)
}

describe('bare forca:// addresses', () => {
  it('become links, sentence punctuation left outside', () => {
    const tree = paragraph({ type: 'text', value: 'See forca://tasks/FOR-12, then forca://links.' })
    linkBareForcaUrls(tree)
    expect(linksIn(tree)).toEqual(['forca://tasks/FOR-12', 'forca://links'])
    expect(tree.children[0].children.map((node) => node.value ?? node.url)).toEqual([
      'See ',
      'forca://tasks/FOR-12',
      ', then ',
      'forca://links',
      '.'
    ])
  })

  it('keep a #section and stop at brackets and quotes', () => {
    const tree = paragraph({ type: 'text', value: '(forca://settings/appearance#font-size)' })
    linkBareForcaUrls(tree)
    expect(linksIn(tree)).toEqual(['forca://settings/appearance#font-size'])
  })

  it('stay text when they name no place', () => {
    const tree = paragraph({ type: 'text', value: 'forca://nowhere and forca:// alone' })
    linkBareForcaUrls(tree)
    expect(linksIn(tree)).toEqual([])
    expect(tree.children[0].children).toHaveLength(1)
  })

  it('leave code, links and HTML alone', () => {
    const tree = paragraph(
      { type: 'inlineCode', value: 'forca://tasks' },
      { type: 'html', value: '<b>forca://tasks</b>' }
    )
    linkBareForcaUrls(tree)
    expect(linksIn(tree)).toEqual([])
  })
})
