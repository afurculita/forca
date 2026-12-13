// Path rules (`Edit(src/**)`, `Read(//etc/**)`) as Claude Code reads them: `//` starts an absolute
// path, `~/` the home folder, and anything else the folder the agent runs in. Pure string work, so
// the renderer can use it too; Windows paths read with forward slashes and a lower-case drive.

/** Forward slashes, a lower-case drive letter, no `.` or `..` segments, no trailing slash. */
export function normalizeRulePath(path: string): string {
  const slashed = path.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, drive: string) => {
    return `${drive.toLowerCase()}:`
  })
  const absolute = slashed.startsWith('/')
  const out: string[] = []
  for (const segment of slashed.split('/')) {
    if (segment === '' || segment === '.') {
      continue
    }
    if (segment === '..') {
      out.pop()
      continue
    }
    out.push(segment)
  }
  return `${absolute ? '/' : ''}${out.join('/')}`
}

function isAbsolute(path: string): boolean {
  return path.startsWith('/') || path.startsWith('\\') || /^[A-Za-z]:[\\/]/.test(path)
}

/** A call's path made absolute against where the agent runs; null when it can't be. */
export function absoluteRulePath(
  path: string,
  cwd: string | null,
  home: string | null
): string | null {
  if (isAbsolute(path)) {
    return normalizeRulePath(path)
  }
  if (path === '~' || path.startsWith('~/')) {
    return home ? normalizeRulePath(`${home}/${path.slice(1)}`) : null
  }
  return cwd ? normalizeRulePath(`${cwd}/${path}`) : null
}

/** A rule's pattern made absolute; null when it needs a folder this call doesn't have. */
export function absoluteRulePattern(
  pattern: string,
  cwd: string | null,
  home: string | null
): string | null {
  if (pattern.startsWith('//')) {
    return normalizeRulePath(pattern.slice(1))
  }
  if (pattern === '~' || pattern.startsWith('~/')) {
    return home ? normalizeRulePath(`${home}/${pattern.slice(1)}`) : null
  }
  if (!cwd) {
    return null
  }
  // A bare name (`.env`, `*.pem`) matches at any depth, as in .gitignore.
  const relative = pattern.replace(/^\.?\//, '')
  return normalizeRulePath(relative.includes('/') ? `${cwd}/${relative}` : `${cwd}/**/${relative}`)
}

const REGEX_SPECIAL = /[.+^${}()|[\]\\]/g

/** `**` crosses folders, `*` and `?` stay inside one. */
export function globToRegExp(glob: string): RegExp {
  let source = ''
  for (let index = 0; index < glob.length; index++) {
    const char = glob[index]
    if (char === '*' && glob[index + 1] === '*') {
      const slash = glob[index + 2] === '/'
      source += slash ? '(?:.*/)?' : '.*'
      index += slash ? 2 : 1
    } else if (char === '*') {
      source += '[^/]*'
    } else if (char === '?') {
      source += '[^/]'
    } else {
      source += char.replace(REGEX_SPECIAL, '\\$&')
    }
  }
  return new RegExp(`^${source}$`)
}

/** True when the pattern names the path or a folder it sits in. */
export function rulePathMatches(pattern: string, path: string): boolean {
  const regex = globToRegExp(pattern)
  for (let current = path; current;) {
    if (regex.test(current)) {
      return true
    }
    const cut = current.lastIndexOf('/')
    if (cut <= 0) {
      return false
    }
    current = current.slice(0, cut)
  }
  return false
}
