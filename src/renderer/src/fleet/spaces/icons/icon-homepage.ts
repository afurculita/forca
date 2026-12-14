// Forca fork: a project's website, read from its manifest or README, for its favicon.
import { isJsonObject } from '../../../../../shared/fleet/spaces-icons/icon-ai-pick'

// Code hosts, package registries and badge services: their favicon is theirs, not the project's.
const NOT_THE_PROJECT_SITE = [
  'github.com',
  'githubusercontent.com',
  'github.io/badges',
  'gitlab.com',
  'bitbucket.org',
  'npmjs.com',
  'npmjs.org',
  'pypi.org',
  'crates.io',
  'docs.rs',
  'shields.io',
  'badgen.net',
  'travis-ci.org',
  'travis-ci.com',
  'circleci.com',
  'codecov.io',
  'coveralls.io',
  'opensource.org',
  'choosealicense.com',
  'creativecommons.org',
  'semver.org',
  'keepachangelog.com',
  'conventionalcommits.org',
  'img.shields.io',
  'vercel.com',
  'netlify.com',
  'deploy.workers.cloudflare.com',
  'youtube.com',
  'youtu.be',
  'twitter.com',
  'x.com',
  'discord.gg',
  'discord.com',
  'nodejs.org',
  'python.org',
  'rust-lang.org',
  'reactjs.org',
  'react.dev',
  'nextjs.org',
  'vitejs.dev',
  'typescriptlang.org',
  'developer.mozilla.org',
  'wikipedia.org',
  'example.com'
]

/** An http(s) website that belongs to the project, as a URL; null for anything else. */
export function projectWebsite(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null
  }
  const trimmed = raw.trim()
  if (!/^https?:\/\//i.test(trimmed)) {
    return null
  }
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase()
  if (
    !host.includes('.') ||
    host === 'localhost' ||
    /^[\d.]+$/.test(host) ||
    host.endsWith('.local') ||
    NOT_THE_PROJECT_SITE.some((site) => {
      const [siteHost] = site.split('/')
      return host === siteHost || host.endsWith(`.${siteHost}`)
    })
  ) {
    return null
  }
  return url.toString()
}

export type PackageJsonFacts = { homepage: string | null; description: string }

export function readPackageJson(text: string): PackageJsonFacts {
  try {
    const parsed: unknown = JSON.parse(text.replace(/^﻿/, ''))
    if (!isJsonObject(parsed)) {
      return { homepage: null, description: '' }
    }
    const record = parsed
    return {
      homepage: projectWebsite(record.homepage),
      description: typeof record.description === 'string' ? record.description.trim() : ''
    }
  } catch {
    return { homepage: null, description: '' }
  }
}

type TomlFacts = { homepage: string | null; description: string }

/** `key = "value"` lines of a TOML file, by section; enough for homepage and description. */
function tomlStrings(text: string): Map<string, string> {
  const values = new Map<string, string>()
  let section = ''
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    const header = /^\[([^\]]+)\]$/.exec(line)
    if (header) {
      section = header[1].trim().toLowerCase()
      continue
    }
    const pair = /^([A-Za-z0-9_.-]+|"[^"]+")\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(line)
    if (pair) {
      const key = pair[1].replace(/"/g, '').toLowerCase()
      values.set(`${section}.${key}`, pair[2] ?? pair[3] ?? '')
    }
  }
  return values
}

/** Cargo.toml `[package] homepage`, then pyproject `[project.urls]` Homepage or poetry's homepage. */
export function readTomlManifest(text: string): TomlFacts {
  const values = tomlStrings(text)
  const homepage =
    [
      'package.homepage',
      'project.urls.homepage',
      'project.urls.home',
      'project.urls.website',
      'project.urls.documentation',
      'tool.poetry.homepage',
      'project.homepage'
    ]
      .map((key) => projectWebsite(values.get(key)))
      .find((url): url is string => url !== null) ?? null
  const description =
    values.get('package.description') ??
    values.get('project.description') ??
    values.get('tool.poetry.description') ??
    ''
  return { homepage, description: description.trim() }
}

/** The first link in the README that is the project's own site, not a badge or code host. */
export function readmeWebsite(readme: string): string | null {
  for (const match of readme.matchAll(/https?:\/\/[^\s<>()[\]"'`]+/gi)) {
    const url = projectWebsite(match[0].replace(/[.,;:!?*_]+$/, ''))
    if (url && !/\.(png|jpe?g|gif|svg|webp|ico)(\?|$)/i.test(url)) {
      return url
    }
  }
  return null
}
