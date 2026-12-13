// Deny rules as Codex's own execpolicy rules (`prefix_rule(..., decision = "forbidden")`), which
// Codex checks before every command in every mode, Full access too. Codex drops every rules file
// it can't parse, so only plain words are written and anything else is left out.
import { parseAgentRule } from './agent-rules-match'

export const CODEX_AGENT_RULES_FILE = 'forca-agent-rules.rules'

/** A word Codex tokenizes as itself and Starlark quotes with no escape. */
const PLAIN_TOKEN = /^[A-Za-z0-9._/:=@,+%~^-]+$/

/** The command words a deny rule starts with, or null when Codex can't express the rule. */
export function codexForbiddenPattern(rule: string): string[] | null {
  const parsed = parseAgentRule(rule)
  if (!parsed || parsed.kind !== 'shell' || parsed.content === null) {
    return null
  }
  const prefix = parsed.content.replace(/(?::\*| \*)$/, '').trim()
  const tokens = prefix.split(/[ \t]+/).filter(Boolean)
  return tokens.length > 0 && tokens.every((token) => PLAIN_TOKEN.test(token)) ? tokens : null
}

/** The rules file for these deny rules, or null when none can be written. */
export function codexForbiddenRulesText(denyRules: readonly string[]): string | null {
  const lines: string[] = []
  const seen = new Set<string>()
  for (const rule of denyRules) {
    const tokens = codexForbiddenPattern(rule)
    const key = tokens?.join(' ')
    if (!tokens || !key || seen.has(key)) {
      continue
    }
    seen.add(key)
    const pattern = tokens.map((token) => `"${token}"`).join(', ')
    lines.push(
      `prefix_rule(pattern = [${pattern}], decision = "forbidden", justification = "Blocked by a Forca rule (${key}). Ask the user if you need it.")`
    )
  }
  if (lines.length === 0) {
    return null
  }
  return [
    '# Written by Forca from its agent rules (Settings > Agents > Rules for all agents).',
    '# Forca rewrites this file; change the rules there.',
    ...lines,
    ''
  ].join('\n')
}
