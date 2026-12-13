// Asana rich text (html_notes) ↔ Markdown, for the subset Asana accepts:
// h1 h2 strong em u s code pre a ul ol li blockquote hr. Asana rejects other tags with a 400.

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name.startsWith('#x') || name.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(name.slice(2), 16))
    }
    if (name.startsWith('#')) {
      return String.fromCodePoint(Number.parseInt(name.slice(1), 10))
    }
    return ENTITIES[name.toLowerCase()] ?? whole
  })
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(text: string): string {
  return escapeHtml(text).replace(/"/g, '&quot;')
}

// ── HTML → Markdown ─────────────────────────────────────────────

type Node = { tag: string; attrs: Record<string, string>; children: (Node | string)[] }

function parseHtml(html: string): Node {
  const root: Node = { tag: 'root', attrs: {}, children: [] }
  const stack: Node[] = [root]
  const tokenPattern = /<(\/?)([a-z0-9]+)([^>]*?)(\/?)>|([^<]+)/gi
  for (const match of html.matchAll(tokenPattern)) {
    const top = stack.at(-1)!
    if (match[5] !== undefined) {
      top.children.push(decodeEntities(match[5]))
      continue
    }
    const closing = match[1] === '/'
    const tag = match[2].toLowerCase()
    if (closing) {
      const index = stack.map((node) => node.tag).lastIndexOf(tag)
      if (index > 0) {
        stack.length = index
      }
      continue
    }
    const attrs: Record<string, string> = {}
    for (const attr of match[3].matchAll(/([a-z-]+)="([^"]*)"/gi)) {
      attrs[attr[1].toLowerCase()] = decodeEntities(attr[2])
    }
    const node: Node = { tag, attrs, children: [] }
    top.children.push(node)
    if (match[4] !== '/' && tag !== 'hr' && tag !== 'br' && tag !== 'img') {
      stack.push(node)
    }
  }
  return root
}

function inline(nodes: (Node | string)[]): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') {
        return node
      }
      const inner = inline(node.children)
      switch (node.tag) {
        case 'strong':
        case 'b':
          return `**${inner}**`
        case 'em':
        case 'i':
          return `*${inner}*`
        case 's':
          return `~~${inner}~~`
        case 'u':
          return `<u>${inner}</u>`
        case 'code':
          return `\`${inner}\``
        case 'a':
          return node.attrs.href ? `[${inner}](${node.attrs.href})` : inner
        case 'br':
          return '\n'
        default:
          return inner
      }
    })
    .join('')
}

function textOf(node: Node | string): string {
  return typeof node === 'string' ? node : node.children.map(textOf).join('')
}

function listItems(node: Node, ordered: boolean, depth: number): string[] {
  const lines: string[] = []
  let n = 1
  for (const child of node.children) {
    if (typeof child === 'string' || child.tag !== 'li') {
      continue
    }
    const marker = ordered ? `${n++}.` : '-'
    const nested = child.children.filter(
      (c): c is Node => typeof c !== 'string' && (c.tag === 'ul' || c.tag === 'ol')
    )
    const text = inline(
      child.children.filter((c) => typeof c === 'string' || !nested.includes(c))
    ).trim()
    lines.push(`${'  '.repeat(depth)}${marker} ${text}`)
    for (const list of nested) {
      lines.push(...listItems(list, list.tag === 'ol', depth + 1))
    }
  }
  return lines
}

export function asanaHtmlToMarkdown(html: string | null | undefined): string {
  if (!html) {
    return ''
  }
  const root = parseHtml(html)
  const body =
    root.children.find((c): c is Node => typeof c !== 'string' && c.tag === 'body') ?? root
  const blocks: string[] = []
  let paragraph: (Node | string)[] = []
  const flush = (): void => {
    const text = inline(paragraph)
    paragraph = []
    for (const line of text.split('\n')) {
      blocks.push(line)
    }
  }
  for (const child of body.children) {
    if (
      typeof child === 'string' ||
      !['h1', 'h2', 'ul', 'ol', 'pre', 'blockquote', 'hr'].includes(child.tag)
    ) {
      paragraph.push(child)
      continue
    }
    if (paragraph.length > 0) {
      flush()
    }
    switch (child.tag) {
      case 'h1':
        blocks.push(`# ${inline(child.children).trim()}`)
        break
      case 'h2':
        blocks.push(`## ${inline(child.children).trim()}`)
        break
      case 'ul':
      case 'ol':
        blocks.push(...listItems(child, child.tag === 'ol', 0))
        break
      case 'pre':
        blocks.push('```', ...textOf(child).replace(/\n$/, '').split('\n'), '```')
        break
      case 'blockquote':
        blocks.push(
          ...inline(child.children)
            .trim()
            .split('\n')
            .map((line) => `> ${line}`)
        )
        break
      case 'hr':
        blocks.push('---')
        break
    }
  }
  if (paragraph.length > 0) {
    flush()
  }
  return blocks
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// ── Markdown → HTML ─────────────────────────────────────────────

function inlineMarkdown(text: string): string {
  // Code spans first, so their contents are not read as other marks.
  return text
    .split(/(`[^`]+`)/)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
        return `<code>${escapeHtml(part.slice(1, -1))}</code>`
      }
      let html = escapeHtml(part)
      html = html.replace(
        /\[([^\]]+)\]\(([^)\s]+)\)/g,
        (_whole, label: string, href: string) =>
          `<a href="${escapeAttr(decodeEntities(href))}">${label}</a>`
      )
      html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      html = html.replace(/~~([^~]+)~~/g, '<s>$1</s>')
      html = html.replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/g, '<u>$1</u>')
      return html
    })
    .join('')
}

type ListLine = { depth: number; ordered: boolean; text: string }

function renderList(items: ListLine[]): string {
  let html = ''
  const open: { ordered: boolean; depth: number }[] = []
  for (const item of items) {
    while (open.length > 0 && open.at(-1)!.depth > item.depth) {
      html += `</li></${open.pop()!.ordered ? 'ol' : 'ul'}>`
    }
    const top = open.at(-1)
    if (!top || top.depth < item.depth) {
      html += `<${item.ordered ? 'ol' : 'ul'}>`
      open.push({ ordered: item.ordered, depth: item.depth })
    } else {
      html += '</li>'
    }
    html += `<li>${inlineMarkdown(item.text)}`
  }
  while (open.length > 0) {
    html += `</li></${open.pop()!.ordered ? 'ol' : 'ul'}>`
  }
  return html
}

export function markdownToAsanaHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let html = ''
  let list: ListLine[] = []
  const flushList = (): void => {
    if (list.length > 0) {
      html += renderList(list)
      list = []
    }
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const listMatch = /^( *)([-*]|\d+\.) (.*)$/.exec(line)
    if (listMatch) {
      list.push({
        depth: Math.floor(listMatch[1].length / 2),
        ordered: /\d/.test(listMatch[2]),
        text: listMatch[3]
      })
      continue
    }
    flushList()
    if (line.startsWith('```')) {
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) {
        code.push(lines[i])
      }
      html += `<pre>${escapeHtml(code.join('\n'))}</pre>`
    } else if (/^#{2,6} /.test(line)) {
      html += `<h2>${inlineMarkdown(line.replace(/^#+ /, ''))}</h2>`
    } else if (line.startsWith('# ')) {
      html += `<h1>${inlineMarkdown(line.slice(2))}</h1>`
    } else if (line.startsWith('> ') || line === '>') {
      const quote: string[] = [line.replace(/^> ?/, '')]
      while (i + 1 < lines.length && lines[i + 1].startsWith('>')) {
        quote.push(lines[++i].replace(/^> ?/, ''))
      }
      html += `<blockquote>${quote.map(inlineMarkdown).join('\n')}</blockquote>`
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      html += '<hr/>'
    } else {
      html += `${inlineMarkdown(line)}\n`
    }
  }
  flushList()
  return `<body>${html.replace(/\n+$/, '')}</body>`
}
