import { basename, dirname, isAbsolute, join } from 'node:path'
import {
  loopbackTargetPort,
  targetHostName,
  walkDirectives,
  type ConfigDirective,
  type ProxyRule
} from './proxy-rules'

// Forca fork (LOCAL-255): reads nginx config text into site rules, for the dev badge on pages that
// a local nginx serves. Pure: the caller reads the files; nothing here touches the disk.

const MAX_INCLUDE_DEPTH = 8
// Blocks whose `server` entries are not web sites.
const NOT_SITES = new Set(['stream', 'mail', 'upstream', 'server', 'types', 'map'])

function tokenize(text: string): string[] {
  const tokens: string[] = []
  let current = ''
  let inVariable = false
  const flush = (): void => {
    if (current) {
      tokens.push(current)
      current = ''
    }
  }
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i)
    if ((char === '"' || char === "'") && current === '') {
      let value = ''
      let j = i + 1
      for (; j < text.length && text.charAt(j) !== char; j++) {
        // nginx unescapes only quotes and backslashes; `\d` in a regex stays as written.
        const next = text.charAt(j + 1)
        const escaped = text.charAt(j) === '\\' && (next === char || next === '\\')
        value += escaped ? text.charAt(++j) : text.charAt(j)
      }
      tokens.push(value)
      i = j
    } else if (char === '#' && current === '') {
      while (i < text.length && text.charAt(i) !== '\n') {
        i++
      }
    } else if (char === '{' && current.endsWith('$')) {
      inVariable = true
      current += char
    } else if (char === '}' && inVariable) {
      inVariable = false
      current += char
    } else if (char === ';' || char === '{' || char === '}') {
      flush()
      tokens.push(char)
    } else if (/\s/.test(char)) {
      flush()
    } else {
      current += char
    }
  }
  flush()
  return tokens
}

/** nginx config text as a tree. Unbalanced braces end the tree early instead of failing. */
export function parseNginx(text: string): ConfigDirective[] {
  const tokens = tokenize(text)
  let index = 0
  const readBlock = (): ConfigDirective[] => {
    const directives: ConfigDirective[] = []
    let words: string[] = []
    while (index < tokens.length) {
      const token = tokens[index++] ?? ''
      if (token === '}') {
        return directives
      }
      if (token === ';' || token === '{') {
        const [name = '', ...args] = words
        words = []
        directives.push({ name, args, block: token === '{' ? readBlock() : null })
      } else {
        words.push(token)
      }
    }
    return directives
  }
  return readBlock()
}

/** `servers/*` as a regex over full paths. Like glob(3), `*` does not match a leading dot. */
export function includeGlob(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|\\]/g, '\\$&')
  const source = escaped.replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')
  const hidden = basename(pattern).startsWith('.') ? '' : '(?!.*/\\.[^/]*$)'
  return new RegExp(`^${hidden}${source}$`)
}

export function hasGlob(pattern: string): boolean {
  return /[*?[]/.test(pattern)
}

/** Absolute include path: nginx reads relative includes from its config folder. */
export function includePath(pattern: string, confDir: string): string {
  return isAbsolute(pattern) ? pattern : join(confDir, pattern)
}

/** The `include` patterns in one file's text, so the caller knows which files to read next. */
export function nginxIncludePatterns(text: string): string[] {
  return [...walkDirectives(parseNginx(text))]
    .filter((directive) => directive.name === 'include' && directive.args[0])
    .map((directive) => directive.args[0] ?? '')
}

type Located = { name: string; args: string[]; block: Located[] | null; file: string }

function expandIncludes(
  file: string,
  files: ReadonlyMap<string, string>,
  confDir: string,
  depth: number
): Located[] {
  const expand = (directives: ConfigDirective[]): Located[] =>
    directives.flatMap((directive): Located[] => {
      if (directive.name === 'include' && directive.args[0] && depth < MAX_INCLUDE_DEPTH) {
        const target = includePath(directive.args[0], confDir)
        const glob = hasGlob(target) ? includeGlob(target) : null
        const matches = [...files.keys()]
          .filter((key) => (glob ? glob.test(key) : key === target))
          .sort()
        return matches.flatMap((match) => expandIncludes(match, files, confDir, depth + 1))
      }
      return [{ ...directive, file, block: directive.block ? expand(directive.block) : null }]
    })
  return expand(parseNginx(files.get(file) ?? ''))
}

function listenPort(args: readonly string[]): number | null {
  const [address = '', ...flags] = args
  if (address.startsWith('unix:')) {
    return null
  }
  if (/^\d{1,5}$/.test(address)) {
    return Number(address)
  }
  const port = /:(\d{1,5})$/.exec(address)
  if (port) {
    return Number(port[1])
  }
  return flags.includes('ssl') ? 443 : 80
}

function firstProxyPass(block: readonly ConfigDirective[]): string | null {
  for (const directive of walkDirectives(block)) {
    if (directive.name === 'proxy_pass' && directive.args[0]) {
      return directive.args[0]
    }
  }
  return null
}

/** The `proxy_pass` of `location /`, or the server's first one when it has no `location /`. */
function serverTarget(block: readonly ConfigDirective[]): string | null {
  const root = block.find(
    (directive) =>
      directive.name === 'location' && directive.args.length === 1 && directive.args[0] === '/'
  )
  return firstProxyPass(root?.block ?? block)
}

function upstreamPorts(tree: readonly ConfigDirective[]): Map<string, number> {
  const ports = new Map<string, number>()
  for (const directive of walkDirectives(tree, new Set(['stream']))) {
    if (directive.name !== 'upstream' || !directive.block || !directive.args[0]) {
      continue
    }
    for (const server of directive.block) {
      const port = server.name === 'server' ? loopbackTargetPort(server.args[0] ?? '') : null
      if (port !== null) {
        ports.set(directive.args[0].toLowerCase(), port)
        break
      }
    }
  }
  return ports
}

/**
 * The site rules of the nginx config at `entry` (its `nginx.conf`), with `include` files taken
 * from `files` by path. Only `http` sites count; `stream` and `mail` proxies are left out.
 */
export function nginxRules(entry: string, files: ReadonlyMap<string, string>): ProxyRule[] {
  const tree = expandIncludes(entry, files, dirname(entry), 0)
  const upstreams = upstreamPorts(tree)
  const rules: ProxyRule[] = []
  const visit = (directives: readonly Located[]): void => {
    for (const directive of directives) {
      if (directive.name === 'server' && directive.block) {
        rules.push(siteRule(directive.block, directive.file, upstreams))
      } else if (directive.block && !NOT_SITES.has(directive.name)) {
        visit(directive.block)
      }
    }
  }
  visit(tree)
  return rules
}

function siteRule(
  block: readonly ConfigDirective[],
  file: string,
  upstreams: ReadonlyMap<string, number>
): ProxyRule {
  const listens = block.filter((directive) => directive.name === 'listen')
  const ports = listens.length
    ? listens.map((directive) => listenPort(directive.args)).filter((port) => port !== null)
    : [80]
  const names = block
    .filter((directive) => directive.name === 'server_name')
    .flatMap((directive) => directive.args)
  const target = serverTarget(block)
  return {
    names: names.length ? names : [''],
    ports: [...new Set(ports)],
    defaultServer: listens.some((directive) =>
      directive.args.some((arg) => arg === 'default_server' || arg === 'default')
    ),
    upstreamPort:
      target === null
        ? null
        : (loopbackTargetPort(target) ?? upstreams.get(targetHostName(target)) ?? null),
    file
  }
}
