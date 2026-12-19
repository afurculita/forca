// Forca fork: what Forca knows about GitHub's page (fleet/plans/essential-sites.md, step 7,
// FOR-401). The tools live in `github-parts/`; this file holds GitHub's look: the text people write
// (.markdown-body) and the marks the tools add. `readGithubPage` goes to the page as source text:
// self-contained.
import type { SiteLook } from '../site-look'
import type { SocialPage, SocialTool } from './social-types'

/** GitHub folds nothing through the shared engine: its timeline noise has its own part. */
export function readGithubPage(): SocialPage {
  return { folds: [], thread: [], home: false, following: null }
}

/** GitHub: issues, pull requests, discussions and READMEs all write text in .markdown-body. */
export function githubTextCss(look: SiteLook): string {
  return [
    `.markdown-body { font-size: ${look.size}px !important; line-height: 1.65 !important; }`,
    `.markdown-body pre, .markdown-body code { font-size: ${Math.max(12, look.size - 4)}px !important; }`
  ].join('\n')
}

/** The marks the GitHub tools add, in GitHub's own colors (light and dark). */
export function githubToolCss(tools: Record<SocialTool, boolean>): string {
  const rules = [
    `button[data-forca-gh-button] {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; height: 28px;
  padding: 0 10px; border-radius: 6px; cursor: pointer; white-space: nowrap;
  font: 500 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--fgColor-done, #8250df); background: var(--bgColor-default, #fff);
  border: 1px solid var(--borderColor-done-muted, rgb(130 80 223 / 0.4));
}`,
    `button[data-forca-gh-button]:hover { background: var(--bgColor-done-muted, rgb(130 80 223 / 0.1)); }`,
    `[data-forca-gh-open] { list-style: none; display: inline-flex; align-items: center; margin-right: 8px; }`,
    `[data-forca-gh-noise]:not([data-forca-gh-open]) { display: none !important; }`,
    `div[data-forca-s-line="gh-noise"] { padding: 6px 0 6px 16px !important; }`
  ]
  if (tools.fileTree) {
    rules.push(
      `html[data-forca-gh-tree] #repos-split-pane-content { padding-left: var(--forca-gh-tree-w, 260px) !important; }`,
      `nav[data-forca-gh-tree] {
  position: fixed; left: 0; bottom: 0; z-index: 20; width: var(--forca-gh-tree-w, 260px);
  box-sizing: border-box; overflow: auto; padding: 12px 8px 24px 12px;
  font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--fgColor-default, #1f2328); background: var(--bgColor-default, #fff);
  border-right: 1px solid var(--borderColor-default, #d1d9e0);
}`,
      `nav[data-forca-gh-tree] ul { list-style: none; margin: 0; padding: 0 0 0 12px; }`,
      `nav[data-forca-gh-tree] > ul { padding-left: 0; }`,
      `nav[data-forca-gh-tree] .forca-gh-tree-head { display: block; font-weight: 600; margin: 0 0 6px; color: inherit; }`,
      `nav[data-forca-gh-tree] .forca-gh-tree-row {
  all: unset; box-sizing: border-box; display: block; width: 100%; padding: 1px 6px; border-radius: 6px;
  cursor: pointer; color: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}`,
      `nav[data-forca-gh-tree] .forca-gh-tree-row:hover { background: var(--bgColor-neutral-muted, rgb(129 139 152 / 0.12)); }`,
      `nav[data-forca-gh-tree] .forca-gh-tree-grip { position: absolute; top: 0; right: 0; bottom: 0; width: 5px; cursor: col-resize; }`
    )
  }
  return rules.join('\n')
}
