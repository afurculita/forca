/**
 * Forca fork (fleet/plans/link-routing-next.md, step 6): more things Forca knows for sure about a
 * link, read from its address alone. A preview deploy names its branch or pull request; a task
 * link names its task; a sign-in return looks like a callback or a magic link. Pure, so it is easy
 * to test; route-sure-more.ts finds the workspace.
 */

function parse(href: string): URL | null {
  if (!URL.canParse(href)) {
    return null
  }
  const url = new URL(href)
  return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
}

/** A branch as preview hosts write it: lowercase, anything else a dash. */
export function branchSlug(branch: string): string {
  return branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * What a preview address names. `exact`: the branch slug is the whole part; `prefix`: the slug
 * starts the part and more follows (Vercel adds the team after the branch).
 */
export type PreviewName =
  | { kind: 'branch'; text: string; match: 'exact' | 'prefix' }
  | { kind: 'pr'; number: number }

export function previewName(href: string): PreviewName | null {
  const url = parse(href)
  if (!url) {
    return null
  }
  const host = url.hostname.toLowerCase()
  const labels = host.split('.')
  const first = labels[0] ?? ''
  if (host.endsWith('.vercel.app')) {
    // <project>-git-<branch>-<team>.vercel.app
    const at = first.indexOf('-git-')
    return at > 0 ? { kind: 'branch', text: first.slice(at + 5), match: 'prefix' } : null
  }
  if (host.endsWith('.netlify.app')) {
    // deploy-preview-42--site.netlify.app, or <branch>--site.netlify.app
    const [left] = first.split('--')
    if (!first.includes('--') || !left) {
      return null
    }
    const pr = /^deploy-preview-(\d+)$/.exec(left)
    return pr
      ? { kind: 'pr', number: Number(pr[1]) }
      : { kind: 'branch', text: left, match: 'exact' }
  }
  if (host.endsWith('.pages.dev') && labels.length === 4) {
    // <branch>.<project>.pages.dev; Cloudflare cuts the branch at 28 letters.
    return { kind: 'branch', text: first, match: first.length >= 28 ? 'prefix' : 'exact' }
  }
  return null
}

/** True when this preview name is that branch. */
export function previewIsBranch(name: PreviewName, branch: string): boolean {
  if (name.kind !== 'branch') {
    return false
  }
  const slug = branchSlug(branch)
  if (!slug) {
    return false
  }
  return name.match === 'exact'
    ? name.text === slug
    : name.text === slug || name.text.startsWith(`${slug}-`) || slug.startsWith(name.text)
}

/**
 * The task a link points to, the same however the tracker writes its address: an Asana task id,
 * a Linear or Jira issue key, else the address itself without `#` and a trailing slash.
 */
export function taskKey(href: string): string | null {
  const url = parse(href)
  if (!url) {
    return null
  }
  const host = url.hostname.toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'app.asana.com') {
    // /0/<project>/<task>, /0/<project>/<task>/f, or /1/<ws>/project/<p>/task/<task>
    const named = parts.indexOf('task')
    const id = named !== -1 ? parts[named + 1] : parts.findLast((part) => /^\d{6,}$/.test(part))
    return id ? `asana:${id}` : null
  }
  const issue = parts.indexOf(host === 'linear.app' ? 'issue' : 'browse')
  const key = issue !== -1 ? parts[issue + 1] : undefined
  if (key && /^[a-z][a-z0-9]*-\d+$/i.test(key)) {
    return host === 'linear.app' ? `linear:${key.toUpperCase()}` : `${host}:${key.toUpperCase()}`
  }
  return `url:${host}${url.pathname.replace(/\/+$/, '')}${url.search}`
}

/** A Linear issue key as a task key, for a workspace's linked Linear issue. */
export function linearTaskKey(identifier: string): string {
  return `linear:${identifier.toUpperCase()}`
}

const SIGN_IN_PARTS = new Set([
  'callback',
  'oauth',
  'oauth2',
  'auth',
  'login',
  'signin',
  'sign-in',
  'magic',
  'magic-link',
  'magiclink',
  'verify',
  'confirm',
  'sso',
  'saml'
])

/** True for an OAuth callback or a magic sign-in link: the end of a sign-in you started. */
export function isSignInReturn(href: string): boolean {
  const url = parse(href)
  if (!url) {
    return false
  }
  const query = url.searchParams
  if ((query.has('code') && query.has('state')) || query.has('magic_link')) {
    return true
  }
  const path = url.pathname.toLowerCase().split(/[/_.]+/)
  const named = path.some((part) => SIGN_IN_PARTS.has(part))
  const carriesToken = ['token', 'code', 'otp', 'ticket'].some((name) => query.has(name))
  return named && (carriesToken || path.includes('callback') || path.includes('magic-link'))
}

// Second-level suffixes, so `app.acme.co.uk` and `acme.co.uk` count as one site.
const TWO_PART_SUFFIXES = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'co.jp',
  'com.br',
  'co.nz'
])

/** The site a host belongs to: `app.acme.com` and `acme.com` are both `acme.com`. */
export function siteOfHost(host: string): string {
  const labels = host
    .toLowerCase()
    .replace(/^www\./, '')
    .split('.')
  const lastTwo = labels.slice(-2).join('.')
  return TWO_PART_SUFFIXES.has(lastTwo) ? labels.slice(-3).join('.') : lastTwo
}
