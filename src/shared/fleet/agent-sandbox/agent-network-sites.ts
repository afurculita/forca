// Forca fork: which websites a sandboxed agent may reach when "Limit websites" is on
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). Pure.
// Site patterns follow Codex's network proxy (see NOTICE): `example.com` is that host only,
// `*.example.com` its subdomains only, `**.example.com` both. A bare `*` is refused.

/** Package registries and GitHub, for every agent. */
export const AGENT_NETWORK_DEFAULT_SITES: readonly string[] = [
  'registry.npmjs.org',
  'registry.yarnpkg.com',
  'repo.yarnpkg.com',
  'nodejs.org',
  'pypi.org',
  'files.pythonhosted.org',
  'crates.io',
  'static.crates.io',
  'index.crates.io',
  'proxy.golang.org',
  'sum.golang.org',
  'rubygems.org',
  'index.rubygems.org',
  'github.com',
  'api.github.com',
  'codeload.github.com',
  '*.githubusercontent.com'
]

const ANTHROPIC = ['**.anthropic.com', '**.claude.ai', '**.claude.com']
const OPENAI = ['api.openai.com', 'auth.openai.com']
const GOOGLE = [
  'generativelanguage.googleapis.com',
  'cloudcode-pa.googleapis.com',
  'daily-cloudcode-pa.googleapis.com',
  'aiplatform.googleapis.com',
  'oauth2.googleapis.com',
  'www.googleapis.com',
  'play.googleapis.com',
  'accounts.google.com'
]
// Agents that let the user pick any model provider get the common providers' API hosts.
const MODEL_PROVIDERS = [
  ...ANTHROPIC,
  ...OPENAI,
  'generativelanguage.googleapis.com',
  'openrouter.ai',
  'api.x.ai',
  'api.mistral.ai',
  'api.deepseek.com',
  'api.groq.com',
  'api.together.xyz',
  'api.fireworks.ai',
  'models.dev'
]

/** Each agent's own API and sign-in hosts. Best effort: a missing one can be added by hand. */
const AGENT_SITES: Record<string, readonly string[]> = {
  claude: ANTHROPIC,
  'claude-agent-teams': ANTHROPIC,
  gemini: GOOGLE,
  antigravity: GOOGLE,
  opencode: ['**.opencode.ai', ...MODEL_PROVIDERS],
  opencode2: ['**.opencode.ai', ...MODEL_PROVIDERS],
  amp: ['**.ampcode.com'],
  copilot: ['**.githubcopilot.com'],
  cursor: ['**.cursor.sh', '**.cursor.com'],
  droid: ['**.factory.ai'],
  kimi: ['api.moonshot.ai', 'api.moonshot.cn', '**.kimi.com'],
  'qwen-code': [
    'dashscope.aliyuncs.com',
    'dashscope-intl.aliyuncs.com',
    'chat.qwen.ai',
    'portal.qwen.ai'
  ],
  grok: ['**.x.ai'],
  'mistral-vibe': ['**.mistral.ai'],
  aug: ['**.augmentcode.com'],
  devin: ['**.devin.ai'],
  kiro: [
    '**.kiro.dev',
    'q.us-east-1.amazonaws.com',
    'codewhisperer.us-east-1.amazonaws.com',
    'oidc.us-east-1.amazonaws.com'
  ],
  cline: ['**.cline.bot', ...MODEL_PROVIDERS],
  kilo: ['**.kilocode.ai', ...MODEL_PROVIDERS],
  codebuff: ['**.codebuff.com', ...MODEL_PROVIDERS],
  freebuff: ['**.codebuff.com', ...MODEL_PROVIDERS]
}

/** The agent's own hosts; an agent Forca doesn't know gets the common model providers. */
export function agentNetworkAgentSites(agent: string | null): readonly string[] {
  return (agent ? AGENT_SITES[agent] : undefined) ?? MODEL_PROVIDERS
}

// Words in a chat agent's command line, mapped to the agent they start.
const LAUNCH_WORDS: [RegExp, string][] = [
  [
    /^(claude|claude-code)(\.(js|mjs|cjs|exe))?$|@anthropic-ai|claude-agent-acp|claude-code-acp/,
    'claude'
  ],
  [/^gemini$|@google\/gemini-cli/, 'gemini'],
  [/^(antigravity|agy)$/, 'antigravity'],
  [/^opencode$|opencode-ai/, 'opencode'],
  [/^amp$|@sourcegraph\/amp/, 'amp'],
  [/^copilot$|@github\/copilot/, 'copilot'],
  [/^cursor-agent$/, 'cursor'],
  [/^droid$/, 'droid'],
  [/^kimi$/, 'kimi'],
  [/^qwen$|@qwen-code/, 'qwen-code'],
  [/^grok$/, 'grok'],
  [/^vibe(-acp)?$/, 'mistral-vibe'],
  [/^auggie$|@augmentcode/, 'aug'],
  [/^devin$/, 'devin'],
  [/^kiro-cli$/, 'kiro'],
  [/^cline$/, 'cline'],
  [/^(kilo|kilocode)$/, 'kilo'],
  [/^codebuff$/, 'codebuff']
]

/** The agent a chat launch starts, from its command and first args; null when unknown. */
export function agentNetworkKindFromLaunch(
  command: string,
  args: readonly string[]
): string | null {
  for (const part of [command, ...args.slice(0, 4)]) {
    const name = part.split('/').pop()?.toLowerCase() ?? ''
    for (const [pattern, agent] of LAUNCH_WORDS) {
      if (pattern.test(name) || (part.includes('/') && pattern.test(part.toLowerCase()))) {
        return agent
      }
    }
  }
  return null
}

const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

/** A host as the proxy compares it: lower case, no trailing dot, no IPv6 brackets. */
export function normalizeAgentNetworkHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/\.$/, '')
    .replace(/^\[(.*)\]$/, '$1')
}

export type SitePatternResult = { ok: true; site: string } | { ok: false }

/**
 * A site the user typed, cleaned (`https://Example.com/x` becomes `example.com`), or refused:
 * a bare `*`, a wildcard anywhere but the front, or something that isn't a host name.
 */
export function normalizeSitePattern(input: string): SitePatternResult {
  let text = input.trim().toLowerCase()
  text = text.replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
  text = text
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '')
  const wildcard = text.startsWith('**.') ? '**.' : text.startsWith('*.') ? '*.' : ''
  const domain = text.slice(wildcard.length)
  if (IPV4.test(domain)) {
    const ok = !wildcard && domain.split('.').every((part) => Number(part) <= 255)
    return ok ? { ok: true, site: domain } : { ok: false }
  }
  const labels = domain.split('.')
  // A wildcard needs at least a name and a top-level domain under it, so `*.com` is refused.
  if (labels.length < (wildcard ? 2 : 1) || !labels.every((label) => LABEL.test(label))) {
    return { ok: false }
  }
  return { ok: true, site: `${wildcard}${domain}` }
}

/** True when `host` (already normalized) is covered by `site`. */
export function siteMatchesHost(site: string, host: string): boolean {
  if (site.startsWith('**.')) {
    const domain = site.slice(3)
    return host === domain || host.endsWith(`.${domain}`)
  }
  if (site.startsWith('*.')) {
    return host.endsWith(site.slice(1))
  }
  return host === site
}

const WEB_FETCH_DOMAIN = /^WebFetch\(domain:([^)]+)\)$/

/** The sites phase-1 rules name with `WebFetch(domain:x)`; Claude's `*.x` means subdomains. */
export function webFetchRuleSites(rules: readonly string[]): string[] {
  const sites: string[] = []
  for (const rule of rules) {
    const match = WEB_FETCH_DOMAIN.exec(rule.trim())
    const site = match?.[1] ? normalizeSitePattern(match[1]) : null
    if (site?.ok) {
      sites.push(site.site)
    }
  }
  return sites
}

export type AgentNetworkLists = {
  /** Sites this session may reach. */
  allow: readonly string[]
  /** Sites it may never reach; a deny wins over an allow. */
  deny: readonly string[]
}

export type AgentNetworkDecision = 'allow' | 'denied-by-rule' | 'not-allowed'

/** Whether a session may connect to `host` by name. The resolved address is checked apart. */
export function decideAgentNetworkHost(
  lists: AgentNetworkLists,
  rawHost: string
): AgentNetworkDecision {
  const host = normalizeAgentNetworkHost(rawHost)
  if (!host) {
    return 'not-allowed'
  }
  if (lists.deny.some((site) => siteMatchesHost(site, host))) {
    return 'denied-by-rule'
  }
  return lists.allow.some((site) => siteMatchesHost(site, host)) ? 'allow' : 'not-allowed'
}

/** A closed port: with no filter port known, the agent gets no internet rather than all of it. */
const NO_PROXY_PORT = 9
const LOCAL_HOSTS = 'localhost,127.0.0.1,::1'

/** The proxy variables for one filtered launch. Lower-case too (curl reads only `http_proxy`);
 *  Node's own fetch reads them only with NODE_USE_ENV_PROXY. */
export function agentNetworkProxyEnv(token: string, port: number | null): [string, string][] {
  const http = `http://${token}:x@127.0.0.1:${port ?? NO_PROXY_PORT}`
  const socks = `socks5h://${token}:x@127.0.0.1:${port ?? NO_PROXY_PORT}`
  const pairs: [string, string][] = [
    ['HTTP_PROXY', http],
    ['HTTPS_PROXY', http],
    ['ALL_PROXY', socks],
    ['NO_PROXY', LOCAL_HOSTS]
  ]
  return [
    ...pairs,
    ...pairs.map(([key, value]): [string, string] => [key.toLowerCase(), value]),
    ['NODE_USE_ENV_PROXY', '1']
  ]
}
