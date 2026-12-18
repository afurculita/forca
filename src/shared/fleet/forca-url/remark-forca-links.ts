// Forca fork (FOR-426): a bare forca:// address in chat, note or task text becomes a link, as GFM
// does for http(s) (fleet/plans/forca-urls.md). Only addresses that name a place are linked; code,
// existing links and raw HTML are left alone.
import { isForcaSchemeUrl, parseForcaUrl } from './forca-url-parse'

type MarkdownNode = {
  type: string
  value?: string
  url?: string
  title?: string | null
  data?: unknown
  children?: MarkdownNode[]
}

const BARE_FORCA_URL = /forca:\/\/[^\s<>()[\]{}`"'|]+/gi
// Sentence punctuation right after an address belongs to the sentence, not the address.
const TRAILING_PUNCTUATION = /[.,;:!?]+$/
const LEAVE_ALONE = new Set(['link', 'linkReference', 'definition', 'inlineCode', 'code', 'html'])

function linkNode(url: string): MarkdownNode {
  return { type: 'link', url, title: null, children: [{ type: 'text', value: url }] }
}

/** The text split into text and link nodes; null when it holds no address to link. */
function splitText(value: string): MarkdownNode[] | null {
  if (!/forca:\/\//i.test(value)) {
    return null
  }
  const parts: MarkdownNode[] = []
  let at = 0
  for (const match of value.matchAll(BARE_FORCA_URL)) {
    const start = match.index ?? 0
    const url = match[0].replace(TRAILING_PUNCTUATION, '')
    if (!isForcaSchemeUrl(url) || !parseForcaUrl(url)) {
      continue
    }
    if (start > at) {
      parts.push({ type: 'text', value: value.slice(at, start) })
    }
    parts.push(linkNode(url))
    at = start + url.length
  }
  if (parts.length === 0) {
    return null
  }
  if (at < value.length) {
    parts.push({ type: 'text', value: value.slice(at) })
  }
  return parts
}

export function linkBareForcaUrls(node: MarkdownNode): void {
  if (!node.children || LEAVE_ALONE.has(node.type)) {
    return
  }
  const children: MarkdownNode[] = []
  for (const child of node.children) {
    const split = child.type === 'text' && child.value ? splitText(child.value) : null
    if (split) {
      children.push(...split)
      continue
    }
    linkBareForcaUrls(child)
    children.push(child)
  }
  node.children = children
}

/** The remark plugin: link bare forca:// addresses in the parsed tree. */
export function remarkForcaLinks(): (tree: MarkdownNode) => void {
  return (tree) => linkBareForcaUrls(tree)
}
