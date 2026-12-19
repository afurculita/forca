// Forca fork: "Open in Forca" on GitHub (fleet/plans/essential-sites.md, step 7, FOR-401). A button
// in GitHub's own header says what it will do: open the repo, review the pull request, work on the
// issue, open the file, or clone a repo Forca does not have. Markup read from the live site on
// 2026-12-19: the repo header list `[data-testid="repo-header-actions"]`, the pull request and
// issue header `[class*="prc-PageHeader-Actions"]`, the file page's `[data-testid="raw-button"]`.
// Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const githubOpen: SocialPart = (doc, kit) => {
  const old = doc.querySelectorAll('[data-forca-gh-open]')
  const remove = (): void => {
    for (const el of old) {
      el.remove()
    }
  }
  if (!kit.options.tools.openInForca) {
    remove()
    return
  }
  const parts = (doc.defaultView?.location.pathname ?? '').split('/').filter(Boolean)
  const reserved =
    /^(settings|orgs|marketplace|notifications|explore|topics|sponsors|search|login|new|organizations|users|features|enterprise|pulls|issues|codespaces|collections|trending|apps|stars|dashboard)$/i
  const [owner = '', repo = '', section = '', ...rest] = parts
  if (!owner || !repo || reserved.test(owner)) {
    remove()
    return
  }
  const known = (kit.options.github?.repos ?? []).includes(`${owner}/${repo}`.toLowerCase())
  const words = kit.options.words
  let kind = ''
  let label = ''
  let anchor: Element | null = null
  let number = 0
  let path = ''
  let line = 0
  let end = 0
  let title = ''
  if (!section) {
    kind = 'repo'
    label = words.ghOpen
    anchor = doc.querySelector('[data-testid="repo-header-actions"]')
  } else if ((section === 'pull' || section === 'issues') && /^\d+$/.test(rest[0] ?? '')) {
    kind = section === 'pull' ? 'pr' : 'issue'
    label = section === 'pull' ? words.ghReview : words.ghWork
    number = Number(rest[0])
    anchor = doc.querySelector('[class*="prc-PageHeader-Actions"]')
    title = (doc.querySelector('h1')?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 200)
  } else if (section === 'blob' && rest.length >= 2) {
    kind = 'file'
    label = words.ghOpenFile
    path = rest.slice(1).map(decodeURIComponent).join('/')
    const lines = /^#L(\d+)(?:-L(\d+))?$/.exec(doc.defaultView?.location.hash ?? '')
    line = lines ? Number(lines[1]) : 0
    end = lines?.[2] ? Number(lines[2]) : line
    const raw = doc.querySelector('[data-testid="raw-button"]')
    anchor = raw?.closest('[class*="ButtonGroup"]') ?? raw
  }
  if (!kind || !anchor) {
    remove()
    return
  }
  if (!known) {
    kind = 'clone'
    label = words.ghClone
  }
  const key = `${kind}:${owner}/${repo}:${number}:${path}:${line}:${end}`
  const here = old.length === 1 && old[0].getAttribute('data-forca-gh-open') === key
  if (here && (anchor.contains(old[0]) || anchor.previousElementSibling === old[0])) {
    return
  }
  remove()
  const button = doc.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.setAttribute('data-forca-gh-button', kind)
  const message: Record<string, string | number> = {
    type: 'github-open',
    kind,
    owner,
    repo,
    number,
    path,
    line,
    end,
    title
  }
  button.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    kit.send(message)
  })
  // The repo header is a list; the file page's buttons are a group the button goes before.
  let box: HTMLElement = button
  if (anchor.tagName === 'UL') {
    box = doc.createElement('li')
    box.append(button)
  }
  box.setAttribute('data-forca-gh-open', key)
  if (kind === 'file' || (kind === 'clone' && section === 'blob')) {
    anchor.before(box)
  } else {
    anchor.prepend(box)
  }
  kit.onUndo(() => box.remove())
}
