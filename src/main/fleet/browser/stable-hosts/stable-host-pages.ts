// Forca fork (LOCAL-258): the small pages the stable-name proxy answers with itself. They work in
// any browser, so a copied stable address helps even outside Forca.
import { translateMain } from '../../../i18n/main-i18n'

export type StableHostPage =
  | { kind: 'unknown'; host: string }
  | { kind: 'down'; host: string; name: string }

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export function stableHostPage(page: StableHostPage): string {
  const title =
    page.kind === 'down'
      ? translateMain('fleet.stableHost.downTitle', 'Nothing runs in {{name}} yet', {
          name: page.name
        })
      : translateMain('fleet.stableHost.unknownTitle', 'No workspace has this address')
  const body =
    page.kind === 'down'
      ? translateMain(
          'fleet.stableHost.downBody',
          'Start its dev server in Forca. This page reloads when the server answers.'
        )
      : translateMain(
          'fleet.stableHost.unknownBody',
          '{{host}} does not match a workspace on this Mac. Copy the address again from Forca.',
          { host: page.host }
        )
  // Reloads every two seconds while waiting, so the page appears once the server starts.
  const refresh = page.kind === 'down' ? '<meta http-equiv="refresh" content="2">' : ''
  return `<!doctype html><html><head><meta charset="utf-8">${refresh}<title>${escapeHtml(title)}</title>
<style>:root{color-scheme:light dark}body{font:14px/1.5 system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 1.5rem}h1{font-size:1.1rem;font-weight:600}p{opacity:.75}</style>
</head><body data-forca-stable-host="${page.kind}"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></body></html>`
}
