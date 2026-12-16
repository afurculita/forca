import { translateMain } from '../../../i18n/main-i18n'
import { POPUP_OVERLAY_HEADER_HEIGHT, type OverlayRect } from './popup-overlay-layout'

export type PopupOverlayAction = 'tab' | 'close'

// The chrome page cannot call main (no preload). A button click sets the document title, which
// main reads from `page-title-updated`. The time keeps two clicks of one button distinct.
const ACTION_TITLE_PREFIX = 'forca-popup-overlay:'

export function readPopupOverlayAction(title: string): PopupOverlayAction | null {
  if (!title.startsWith(ACTION_TITLE_PREFIX)) {
    return null
  }
  const action = title.slice(ACTION_TITLE_PREFIX.length).split(':')[0]
  return action === 'tab' || action === 'close' ? action : null
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

/** The trusted chrome around a popup: a dim backdrop over the tab and the card's header. */
export function popupOverlayChromeUrl(): string {
  const openAsTab = escapeHtml(translateMain('fleet.popupOverlay.openAsTab', 'Open as tab'))
  const close = escapeHtml(translateMain('fleet.popupOverlay.close', 'Close'))
  const popup = escapeHtml(translateMain('fleet.popupOverlay.badge', 'Popup'))
  const notSecure = escapeHtml(translateMain('fleet.popupOverlay.notSecure', 'Not secure'))
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  :root { color-scheme: light dark; --bg: #fff; --fg: #0a0a0a; --muted: #737373; --line: #e5e5e5; --hover: #f5f5f5; --ring: rgb(0 0 0 / 0.18); --badge-bg: #f0f0f0; --badge-fg: #404040; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #171717; --fg: #fafafa; --muted: #a3a3a3; --line: rgb(255 255 255 / 0.08); --hover: rgb(255 255 255 / 0.06); --ring: rgb(255 255 255 / 0.22); --badge-bg: rgb(255 255 255 / 0.1); --badge-fg: #e5e5e5; }
  }
  html, body { margin: 0; height: 100%; overflow: hidden; background: rgb(0 0 0 / 0.5); }
  body { -webkit-user-select: none; user-select: none; cursor: default;
    font: 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: var(--fg); }
  #card { position: absolute; box-sizing: border-box; border-radius: 10px; background: var(--bg);
    box-shadow: 0 0 0 1px var(--ring), 0 24px 64px rgb(0 0 0 / 0.55); }
  #badge { flex: none; padding: 2px 7px; border-radius: 999px; font-weight: 600; font-size: 11px;
    background: var(--badge-bg); color: var(--badge-fg); }
  #head { height: ${POPUP_OVERLAY_HEADER_HEIGHT}px; box-sizing: border-box; padding: 0 6px 0 12px;
    display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--line); }
  #insecure { display: none; color: #e40014; font-weight: 600; }
  body.insecure #insecure { display: inline; }
  #origin-clip { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    direction: rtl; text-align: left; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); }
  #origin { unicode-bidi: isolate; direction: ltr; }
  button { font: inherit; color: inherit; background: none; border: 0; border-radius: 6px;
    height: 24px; padding: 0 8px; cursor: pointer; white-space: nowrap; }
  button:hover { background: var(--hover); }
  #tab { border: 1px solid var(--line); }
  body.no-tab #tab { display: none; }
  #close { width: 24px; padding: 0; font-size: 16px; line-height: 1; color: var(--muted); }
</style></head><body class="no-tab"><div id="card"><div id="head">
<span id="badge">${popup}</span><span id="insecure">${notSecure}</span><span id="origin-clip"><bdi id="origin"></bdi></span>
<button id="tab" type="button">${openAsTab}</button>
<button id="close" type="button" title="${close}" aria-label="${close}">&#215;</button>
</div></div><script>
  const act = (name) => { document.title = '${ACTION_TITLE_PREFIX}' + name + ':' + Date.now() }
  document.getElementById('tab').addEventListener('click', () => act('tab'))
  document.getElementById('close').addEventListener('click', () => act('close'))
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') act('close') })
  window.__layout = (r) => {
    const card = document.getElementById('card')
    card.style.left = r.x + 'px'; card.style.top = r.y + 'px'
    card.style.width = r.width + 'px'; card.style.height = r.height + 'px'
  }
  window.__show = (s) => {
    document.getElementById('origin').textContent = s.label
    document.body.classList.toggle('insecure', s.insecure)
    document.body.classList.toggle('no-tab', !s.canOpenAsTab)
  }
</script></body></html>`
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

export function layoutScript(cardInTab: OverlayRect): string {
  return `window.__layout && window.__layout(${JSON.stringify(cardInTab)})`
}

export function showScript(state: {
  label: string
  insecure: boolean
  canOpenAsTab: boolean
}): string {
  // JSON keeps the untrusted origin label inert; the page sets it as text.
  return `window.__show && window.__show(${JSON.stringify(state)})`
}
