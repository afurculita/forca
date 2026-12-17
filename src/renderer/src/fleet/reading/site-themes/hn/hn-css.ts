// Forca fork: the Hacker News site theme's CSS (fleet/plans/hacker-news.md). Text and layout from the
// look; structure for long threads (space between top-level threads, a colored line per depth that
// folds on a click); and the look of the page script's parts: folds, marks, toolbar, thread map,
// cards and search. Rules use !important because they go in after the page's own styles.
import { READING_FONTS, READING_MONO, READING_THEMES } from '../../reading-theme'
import type { SiteLook } from '../site-look'

const PAGE_WIDTHS = { narrow: '720px', medium: '880px', wide: '1080px' } as const
const HN_TEXT = '.toptext, .commtext, .comment'
const HN_SMALL = '.subtext, .subline, .comhead, .sitebit, .navs, .reply, .reply font'
/** One color a depth, calm enough for light and dark pages. */
const DEPTH_COLORS = ['#ff6600', '#3b82f6', '#10b981', '#a855f7', '#eab308', '#ef4444', '#06b6d4']
const HN_COLORS = {
  bg: '#f6f6ef',
  fg: '#000000',
  muted: '#828282',
  link: '#000000',
  rule: 'rgba(0, 0, 0, 0.12)',
  panel: '#ffffff'
}

/** The lines of a row's indent cell: one per level above it, 40px apart like Hacker News's indent. */
function depthLines(depth: number, colored: boolean): string {
  const stops: string[] = []
  for (let level = 0; level < depth; level++) {
    const color = colored
      ? `${DEPTH_COLORS[level % DEPTH_COLORS.length]}88`
      : 'rgba(128, 128, 128, 0.3)'
    const at = level * 40 + 18
    stops.push(
      `transparent ${at - (level === 0 ? 18 : 38)}px ${at}px`,
      `${color} ${at}px ${at + 2}px`
    )
  }
  return `td.ind[indent="${depth}"] { background-image: linear-gradient(to right, ${stops.join(', ')}, transparent ${depth * 40 - 20}px) !important; }`
}

function partsCss(): string[] {
  return [
    `tr.forca-hide { display: none !important; }`,
    `tr.forca-shut .comment, tr.forca-shut .commtext { display: none !important; }`,
    `tr.forca-shut td.default { opacity: 0.75; }`,
    `[data-forca-sum] { color: var(--fhn-muted); font-weight: 600; }`,
    `button[data-forca-sum] { all: unset; cursor: pointer; display: inline-block; margin-top: 0.5em; color: var(--fhn-muted); font-weight: 600; }`,
    `button[data-forca-sum]:hover { text-decoration: underline; }`,
    `tr.athing.comtr td.default { padding-left: 8px !important; border-radius: 4px; }`,
    `tr.forca-new td.default { box-shadow: inset 2px 0 0 rgba(255, 102, 0, 0.6); }`,
    `tr.forca-current td.default { box-shadow: inset 3px 0 0 var(--fhn-accent); background: rgba(255, 102, 0, 0.06) !important; }`,
    `[data-forca-new] { margin-left: 0.4em; padding: 0 0.35em; border-radius: 3px; background: var(--fhn-accent); color: #fff !important; font-size: 0.85em; font-weight: 600; }`,
    `a.forca-poster { padding: 0 0.3em !important; border-radius: 3px !important; background: rgba(255, 102, 0, 0.18) !important; }`,
    `a.forca-you { padding: 0 0.3em !important; border-radius: 3px !important; background: rgba(59, 130, 246, 0.2) !important; }`,
    `[data-forca-tag] { margin-left: 0.4em; padding: 0 0.35em; border-radius: 3px; border: 1px solid var(--fhn-rule); color: var(--fhn-muted); font-size: 0.85em; }`,
    `[data-forca-code] code, .commtext code { font-family: ${READING_MONO} !important; font-size: 0.88em; padding: 0.05em 0.3em; border-radius: 3px; background: var(--fhn-rule); }`,
    `tr.forca-visited .titleline > a { opacity: 0.55; }`,
    `[data-forca-newcount] { color: var(--fhn-accent) !important; font-weight: 600; }`,
    `[data-forca-hn-rail] { position: fixed; top: 72px; right: 16px; bottom: 24px; width: 190px; display: flex; flex-direction: column; gap: 10px; z-index: 50; font: 12px/1.4 ${READING_FONTS.sans}; color: var(--fhn-fg); pointer-events: none; }`,
    `[data-forca-hn-rail] > * { pointer-events: auto; }`,
    `[data-forca-hn-bar] { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px; border-radius: 8px; background: var(--fhn-panel); border: 1px solid var(--fhn-rule); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08); }`,
    `[data-forca-hn-count] { flex-basis: 100%; color: var(--fhn-muted); margin-bottom: 2px; }`,
    `button[data-forca-hn-button] { all: unset; cursor: pointer; padding: 2px 7px; border-radius: 5px; border: 1px solid var(--fhn-rule); color: var(--fhn-fg); }`,
    `button[data-forca-hn-button]:hover { border-color: var(--fhn-accent); }`,
    `[data-forca-hn-search] { flex-basis: 100%; display: flex; flex-direction: column; gap: 2px; }`,
    `[data-forca-hn-search][hidden] { display: none; }`,
    `[data-forca-hn-search] input { font: inherit; padding: 3px 6px; border-radius: 5px; border: 1px solid var(--fhn-rule); background: var(--fhn-bg); color: var(--fhn-fg); }`,
    `[data-forca-search-count] { color: var(--fhn-muted); }`,
    `::highlight(forca-hn) { background-color: rgba(255, 213, 74, 0.6); color: inherit; }`,
    `::highlight(forca-hn-at) { background-color: #ff9632; color: #000; }`,
    `[data-forca-hn-map] { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 1px; padding: 4px; border-radius: 8px; border: 1px solid var(--fhn-rule); background: var(--fhn-panel); }`,
    `[data-forca-map-block] { all: unset; cursor: pointer; flex-shrink: 1; min-height: 2px; border-radius: 2px; background: var(--fhn-rule); }`,
    `[data-forca-map-block][data-fresh] { background: rgba(255, 102, 0, 0.45); }`,
    `[data-forca-map-block][data-here] { outline: 2px solid var(--fhn-accent); outline-offset: -1px; }`,
    `[data-forca-map-block]:hover { background: var(--fhn-muted); }`,
    `@media (max-width: 1180px) { [data-forca-hn-rail] { top: auto; bottom: 16px; width: 230px; } [data-forca-hn-map] { display: none; } }`,
    `[data-forca-hn-pop] { position: absolute; z-index: 60; max-width: 520px; max-height: 360px; overflow: auto; padding: 10px 12px; border-radius: 8px; background: var(--fhn-panel); color: var(--fhn-fg); border: 1px solid var(--fhn-rule); box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18); font: 13px/1.5 ${READING_FONTS.sans}; }`,
    `[data-forca-hn-pop][hidden] { display: none; }`,
    `[data-forca-pop-head] { font-weight: 600; margin-bottom: 4px; }`,
    `[data-forca-pop-facts], [data-forca-pop-about] { color: var(--fhn-muted); white-space: pre-wrap; margin-bottom: 6px; }`,
    `[data-forca-tag-input] { width: 100%; box-sizing: border-box; font: inherit; padding: 3px 6px; border-radius: 5px; border: 1px solid var(--fhn-rule); background: var(--fhn-bg); color: var(--fhn-fg); }`,
    `[data-forca-hn-help] { position: fixed; z-index: 70; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 16px 20px; border-radius: 10px; background: var(--fhn-panel); color: var(--fhn-fg); border: 1px solid var(--fhn-rule); box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25); font: 13px/1.9 ${READING_FONTS.sans}; }`,
    `[data-forca-hn-help] kbd { display: inline-block; min-width: 4.5em; font-family: ${READING_MONO}; color: var(--fhn-accent); }`,
    `[data-forca-hn-reply] { margin-top: 0.6em; }`,
    `[data-forca-hn-reply] textarea { width: 100% !important; max-width: 640px; min-height: 8em; box-sizing: border-box; }`,
    `[data-forca-hn-reply] button { margin-left: 0.6em; }`
  ]
}

export function hackerNewsCss(look: SiteLook): string {
  const palette =
    look.colors === 'site'
      ? HN_COLORS
      : { ...READING_THEMES[look.colors], panel: READING_THEMES[look.colors].codeBg }
  const lines = look.extras.lines !== false
  const rules = [
    `:root { --fhn-bg: ${palette.bg}; --fhn-fg: ${palette.fg}; --fhn-muted: ${palette.muted}; --fhn-rule: ${palette.rule}; --fhn-panel: ${palette.panel}; --fhn-accent: #ff6600; }`,
    look.font === 'site'
      ? ''
      : `${HN_TEXT}, .titleline, ${HN_SMALL}, .pagetop, td.title { font-family: ${READING_FONTS[look.font]} !important; }`,
    `${HN_TEXT} { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `.commtext p, .toptext p { margin: 0.6em 0 0 !important; }`,
    `.commtext pre, .toptext pre { font-family: ${READING_MONO} !important; font-size: ${look.size - 3}px !important; white-space: pre-wrap !important; }`,
    // Lists (front page, new, ask, show): titles a little above the text, rows with room between
    // them. A story's own page keeps its title larger.
    `.titleline { font-size: ${look.size + 1}px !important; line-height: 1.35 !important; }`,
    `.fatitem .titleline { font-size: ${look.size + 3}px !important; line-height: 1.3 !important; }`,
    `tr.spacer { height: 0.75em !important; }`,
    `td.subtext { padding-top: 0.25em !important; }`,
    `${HN_SMALL} { font-size: ${Math.max(12, look.size - 4)}px !important; }`,
    `.comhead a.hnuser, .comhead a[href^="user?id="] { font-weight: 600 !important; }`,
    `tr.athing.comtr > td { padding-top: 0.55em !important; }`,
    // Space and a rule between top-level threads: where one conversation ends is plain to see.
    `tr.forca-top > td { padding-top: 1.1em !important; border-top: 1px solid var(--fhn-rule); }`,
    `tr.forca-top:first-child > td { border-top: 0; }`,
    `a.togg { display: inline-block !important; padding: 0 0.35em !important; }`,
    ...partsCss()
  ]
  for (let depth = 1; depth <= 16; depth++) {
    rules.push(depthLines(depth, lines))
  }
  if (lines) {
    rules.push(`td.ind:not([indent="0"]) { cursor: pointer; }`)
  }
  if (look.width !== 'site') {
    rules.push(
      `#hnmain { width: 100% !important; max-width: ${PAGE_WIDTHS[look.width]} !important; margin: 0 auto !important; }`
    )
  }
  if (look.colors !== 'site') {
    const c = READING_THEMES[look.colors]
    rules.push(
      `html, body, #hnmain, #hnmain td:not([bgcolor]) { background-color: ${c.bg} !important; }`,
      `body, td, .commtext, .toptext, .titleline > a, .title a { color: ${c.fg} !important; }`,
      `${HN_SMALL}, .comhead a, .subtext a, .sitestr, .rank { color: ${c.muted} !important; }`,
      `.commtext a, .toptext a { color: ${c.link} !important; }`,
      // Down-voted comments keep fading, now by opacity: their own grays would fight the colors.
      `.commtext:not(.c00) { opacity: 0.62 !important; }`,
      `input, textarea { background: ${c.codeBg} !important; color: ${c.fg} !important; border: 1px solid ${c.rule} !important; }`
    )
  }
  return rules.filter(Boolean).join('\n')
}
