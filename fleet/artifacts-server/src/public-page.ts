import type { ServerResponse } from 'node:http'
import MarkdownIt from 'markdown-it'

// What anyone with a link sees. An HTML artifact is served as it was shared, inside a CSP
// sandbox with no allow-same-origin: its scripts run, but in an opaque origin with no cookies,
// storage or same-origin access to this host. Markdown is rendered here with raw HTML escaped.

export const HTML_ARTIFACT_CSP =
  'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads'

// Pages this service writes itself: no scripts at all.
export const OWN_PAGE_CSP =
  "sandbox allow-popups allow-popups-to-escape-sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; base-uri 'none'; form-action 'none'"

// html: false escapes raw HTML; markdown-it also refuses javascript:, vbscript: and most data: links.
const markdown = new MarkdownIt({ html: false, linkify: true, typographer: false })

const STYLE = `
:root { color-scheme: light dark; }
body { margin: 0; font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 32px 20px 64px; overflow-wrap: break-word; }
pre { padding: 12px 14px; overflow-x: auto; border-radius: 6px; background: rgba(127,127,127,.12); }
code { font: 0.9em ui-monospace, SFMono-Regular, Menlo, monospace; }
:not(pre) > code { padding: 0.1em 0.3em; border-radius: 4px; background: rgba(127,127,127,.12); }
blockquote { margin: 0; padding-left: 14px; border-left: 3px solid rgba(127,127,127,.4); opacity: .85; }
table { border-collapse: collapse; display: block; overflow-x: auto; }
th, td { padding: 6px 12px; border: 1px solid rgba(127,127,127,.35); }
img { max-width: 100%; }
h1, h2 { line-height: 1.25; }
`

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body><main>
${body}
</main></body>
</html>
`
}

function publicHeaders(csp: string): Record<string, string> {
  return {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    'content-security-policy': csp,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex'
  }
}

export function sendHtmlArtifact(res: ServerResponse, content: string): void {
  res.writeHead(200, publicHeaders(HTML_ARTIFACT_CSP))
  res.end(content)
}

export function sendMarkdownArtifact(res: ServerResponse, title: string, content: string): void {
  res.writeHead(200, publicHeaders(OWN_PAGE_CSP))
  res.end(page(title, markdown.render(content)))
}

export function sendNotFoundPage(res: ServerResponse): void {
  res.writeHead(404, publicHeaders(OWN_PAGE_CSP))
  res.end(
    page(
      'Not found',
      '<h1>Not found</h1><p>This link does not exist, was removed, or has expired.</p>'
    )
  )
}
