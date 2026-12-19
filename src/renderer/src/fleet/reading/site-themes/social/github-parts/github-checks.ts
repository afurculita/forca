// Forca fork: a pull request's checks on its tab row (fleet/plans/essential-sites.md, step 7,
// FOR-401). Reads the checks summary GitHub keeps on the page (`[data-testid="mini-status"]`,
// "1 failing check", "3 in progress checks", "25 successful checks"; read live on 2026-12-19) and
// sends the state when it changes ('none' off a pull request, or with the switch off). Goes to the
// page as source text: self-contained.
import type { SocialPart } from '../social-types'

type ChecksWindow = Window & { __forcaGithubChecks?: string }

export const githubChecks: SocialPart = (doc, kit) => {
  const win: ChecksWindow | null = doc.defaultView
  if (!win) {
    return
  }
  let state = 'none'
  if (kit.options.tools.checks && /^\/[^/]+\/[^/]+\/pull\/\d+/.test(win.location.pathname)) {
    const box = doc.querySelector('[data-testid="mini-status"]')
    const text = (box?.textContent ?? '').toLowerCase()
    const ids = Array.from(box?.querySelectorAll('[data-testid^="checks-progress-"]') ?? []).map(
      // "checks-progress-success": only the part after the prefix says the state.
      (el) => (el.getAttribute('data-testid') ?? '').slice('checks-progress-'.length)
    )
    if (ids.some((id) => /fail|error|cancel/.test(id)) || /failing|failed|errored/.test(text)) {
      state = 'bad'
    } else if (
      ids.some((id) => /pending|in.?progress|queued|waiting|running/.test(id)) ||
      /in progress|pending|queued|expected|not completed|haven.t completed/.test(text)
    ) {
      state = 'run'
    } else if (ids.some((id) => /success/.test(id)) || /successful|passed/.test(text)) {
      state = 'ok'
    }
  }
  if (win.__forcaGithubChecks !== state) {
    win.__forcaGithubChecks = state
    kit.send({ type: 'checks', state })
  }
}
