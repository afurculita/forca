// Forca fork: code links open the local file (fleet/plans/essential-sites.md, step 7, FOR-401). A
// plain click on a file link (…/blob/<ref>/<path>#L10-L20) in what people write on GitHub (a
// comment, a README, a pull request's text), for a repo Forca has, opens that file at those lines
// in Forca's editor. GitHub's own file lists and trees stay links. With a modifier key the link
// does what it always does. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const githubLinks: SocialPart = (doc, kit) => {
  if (!kit.options.tools.localLinks) {
    return
  }
  kit.once('local-links', () => {
    kit.listen(doc, 'click', (event) => {
      if (!(event instanceof MouseEvent) || event.button !== 0) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }
      const target = event.target instanceof Element ? event.target : null
      const link = target?.closest('.markdown-body a[href]')
      if (!(link instanceof HTMLAnchorElement) || link.hostname !== 'github.com') {
        return
      }
      const [owner = '', repo = '', section = '', ref = '', ...rest] = link.pathname
        .split('/')
        .filter(Boolean)
      if (section !== 'blob' || !ref || rest.length === 0) {
        return
      }
      if (!(kit.options.github?.repos ?? []).includes(`${owner}/${repo}`.toLowerCase())) {
        return
      }
      const lines = /^#L(\d+)(?:-L(\d+))?$/.exec(link.hash)
      const line = lines ? Number(lines[1]) : 0
      event.preventDefault()
      event.stopImmediatePropagation()
      kit.send({
        type: 'github-open',
        kind: 'file',
        owner,
        repo,
        number: 0,
        path: rest.map(decodeURIComponent).join('/'),
        line,
        end: lines?.[2] ? Number(lines[2]) : line,
        title: ''
      })
    })
  })
}
