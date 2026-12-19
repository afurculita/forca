// Forca fork: builds the Facebook, Instagram, X and Reddit page script (fleet/plans/essential-sites.md,
// step 4, LOCAL-398) and reads the messages it sends back.
import { readFacebookPage } from './social-facebook'
import { socialInGuest } from './social-guest'
import { readInstagramPage } from './social-instagram'
import { readRedditPage } from './social-reddit'
import { readGmailPage } from './social-gmail'
import { GMAIL_PARTS } from './gmail-parts/gmail-parts'
import { readGithubPage } from './social-github'
import { GITHUB_PARTS } from './github-parts/github-parts'
import {
  SOCIAL_MESSAGE_PREFIX,
  type SocialMessage,
  type SocialOptions,
  type SocialSite
} from './social-types'
import { readXPage } from './social-x'
import { X_PARTS } from './x-parts/x-parts'
import { REDDIT_PARTS } from './reddit-parts/reddit-parts'

const PARTS: Record<SocialSite, string> = {
  facebook: '[]',
  instagram: '[]',
  x: `[${X_PARTS.map((part) => part.toString()).join(',\n')}]`,
  reddit: `[${REDDIT_PARTS.map((part) => part.toString()).join(',\n')}]`,
  gmail: `[${GMAIL_PARTS.map((part) => part.toString()).join(',\n')}]`,
  github: `[${GITHUB_PARTS.map((part) => part.toString()).join(',\n')}]`
}

const READERS: Record<SocialSite, string> = {
  facebook: readFacebookPage.toString(),
  instagram: readInstagramPage.toString(),
  x: readXPage.toString(),
  reddit: readRedditPage.toString(),
  gmail: readGmailPage.toString(),
  github: readGithubPage.toString()
}

export function socialScript(options: SocialOptions): string {
  return `(function () {
try { return (${socialInGuest.toString()})(document, ${JSON.stringify(options)}, ${READERS[options.site]}, ${PARTS[options.site]}) } catch (error) { return 0 }
})()`
}

/** The message a console line carries, or null when the line is not one or is malformed. */
export function readSocialMessage(line: string): SocialMessage | null {
  if (!line.startsWith(SOCIAL_MESSAGE_PREFIX)) {
    return null
  }
  let value: unknown
  try {
    value = JSON.parse(line.slice(SOCIAL_MESSAGE_PREFIX.length))
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return null
  }
  const count = 'count' in value && typeof value.count === 'number' ? value.count : null
  const okCount = count !== null && Number.isInteger(count) && count >= 0 && count < 100_000
  if ((value.type === 'folded' || value.type === 'thread' || value.type === 'unread') && okCount) {
    return { type: value.type, count }
  }
  if (value.type === 'read-thread') {
    return { type: 'read-thread' }
  }
  const url = 'url' in value && typeof value.url === 'string' ? value.url : ''
  if (value.type === 'beside' && /^https?:\/\//i.test(url)) {
    return { type: 'beside', url }
  }
  const id = 'id' in value && typeof value.id === 'string' ? value.id : ''
  const at = 'at' in value && typeof value.at === 'number' ? value.at : -1
  if (value.type === 'seen' && /^\d{1,25}$/.test(id) && at >= 0) {
    return { type: 'seen', id, at }
  }
  const visit = 'visit' in value && typeof value.visit === 'string' ? value.visit : ''
  if (value.type === 'visit' && /^[a-z0-9-]{1,40}$/.test(visit)) {
    return { type: 'visit', visit }
  }
  const thread = 'thread' in value && typeof value.thread === 'string' ? value.thread : ''
  if (value.type === 'reddit-visit' && /^[a-z0-9]{3,12}$/.test(thread)) {
    return { type: 'reddit-visit', thread }
  }
  const old = 'old' in value ? value.old : null
  if (value.type === 'reddit-site' && (old === 0 || old === 1)) {
    return { type: 'reddit-site', old: old === 1 }
  }
  if (value.type === 'checks' && 'state' in value) {
    const state = value.state
    if (state === 'ok' || state === 'bad' || state === 'run' || state === 'none') {
      return { type: 'checks', state }
    }
  }
  if (value.type === 'github-open') {
    return readGithubOpen(value)
  }
  return null
}

const GITHUB_NAME = /^[A-Za-z0-9_.-]{1,100}$/
const GITHUB_KINDS = ['repo', 'pr', 'issue', 'file', 'clone'] as const

/** "Open in Forca" from a GitHub page: names GitHub allows, a file path inside the repo. */
function readGithubOpen(value: object): SocialMessage | null {
  const field = (name: string): unknown => (name in value ? Reflect.get(value, name) : undefined)
  const kind = GITHUB_KINDS.find((candidate) => candidate === field('kind'))
  const owner = field('owner')
  const repo = field('repo')
  const whole = (name: string): number => {
    const n = field(name)
    return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 10_000_000 ? n : -1
  }
  const number = whole('number')
  const line = whole('line')
  const end = whole('end')
  const path = field('path')
  const title = field('title')
  if (
    !kind ||
    typeof owner !== 'string' ||
    typeof repo !== 'string' ||
    !GITHUB_NAME.test(owner) ||
    !GITHUB_NAME.test(repo) ||
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    number < 0 ||
    line < 0 ||
    end < 0 ||
    typeof path !== 'string' ||
    path.length > 500 ||
    path.split('/').some((part) => part === '..' || part === '.') ||
    path.startsWith('/') ||
    typeof title !== 'string'
  ) {
    return null
  }
  if ((kind === 'pr' || kind === 'issue') && number === 0) {
    return null
  }
  if (kind === 'file' && !path) {
    return null
  }
  return {
    type: 'github-open',
    kind,
    owner,
    repo,
    number,
    path,
    line,
    end: Math.max(end, line),
    title: title.slice(0, 200)
  }
}
