import type { Translate } from '@/i18n/use-translate'
import { HANDOFF_APP_NAMES } from './link-handoff'
import type { LinkRuleMatch } from './link-rules'
import type { LinkReason } from './link-route-types'

/**
 * A rule's "when" in words: `linear.app/acme`, `contains "asana"`, `is https://…`,
 * `from Slack, window has "payments"`.
 */
export function ruleMatchText(t: Translate, match: LinkRuleMatch): string {
  switch (match.kind) {
    case 'site':
      return match.value
    case 'contains':
      return t('fleet.linkRouting.match.containsText', 'contains "{{value}}"', {
        value: match.value
      })
    case 'exact':
      return t('fleet.linkRouting.match.exactText', 'is {{value}}', { value: match.value })
    case 'sender-app':
      return t('fleet.linkRouting.match.senderAppText', 'from {{app}}', { app: match.name })
    case 'sender-title':
      return t('fleet.linkRouting.match.senderTitleText', 'from {{app}}, window has "{{value}}"', {
        app: match.name,
        value: match.value
      })
  }
}

/** Why a link went where it went, in one short line. */
export function linkReasonText(t: Translate, reason: LinkReason): string {
  switch (reason.clue) {
    case 'open-tab':
      return t('fleet.linkRouting.why.openTab', 'It was already open here')
    case 'dev-server':
      return t(
        'fleet.linkRouting.why.devServer',
        'This workspace runs the server on port {{port}}',
        {
          port: reason.port
        }
      )
    case 'agent':
      return reason.agent
        ? t('fleet.linkRouting.why.agentNamed', '{{agent}} printed this link here', {
            agent: reason.agent
          })
        : t('fleet.linkRouting.why.agent', 'An agent printed this link here')
    case 'pr':
      return t('fleet.linkRouting.why.pr', 'This workspace has PR #{{number}}', {
        number: reason.number
      })
    case 'mr':
      return t('fleet.linkRouting.why.mr', 'This workspace has MR !{{number}}', {
        number: reason.number
      })
    case 'issue':
      return t('fleet.linkRouting.why.issue', 'This workspace has issue #{{number}}', {
        number: reason.number
      })
    case 'branch':
      return t('fleet.linkRouting.why.branch', 'This workspace is on {{branch}}', {
        branch: reason.branch
      })
    case 'repo':
      return t('fleet.linkRouting.why.repo', 'A link to {{repo}}', { repo: reason.repo })
    case 'rule':
      return reason.rule.source === 'learned'
        ? t('fleet.linkRouting.why.learnedRule', 'Learned from your moves: {{rule}}', {
            rule: ruleMatchText(t, reason.rule.match)
          })
        : t('fleet.linkRouting.why.rule', 'Your rule: {{rule}}', {
            rule: ruleMatchText(t, reason.rule.match)
          })
    case 'last-link':
      return t('fleet.linkRouting.why.lastLink', 'Where the last link went')
    case 'app':
      return t('fleet.linkRouting.why.app', '{{app}} links open in the {{app}} app', {
        app: HANDOFF_APP_NAMES[reason.app]
      })
    case 'meeting':
      return t(
        'fleet.linkRouting.why.meeting',
        'Meet calls open in your other browser, where your camera and sign-in already work'
      )
    case 'meeting-event':
      return t(
        'fleet.linkRouting.why.meetingEvent',
        'Notes for “{{title}}”, which names {{space}}',
        {
          title: reason.title,
          space: reason.space
        }
      )
    case 'preview':
      return reason.number !== null
        ? t('fleet.linkRouting.why.previewPr', 'A preview of PR #{{number}}, linked here', {
            number: reason.number
          })
        : t('fleet.linkRouting.why.previewBranch', 'A preview of {{branch}}, this branch', {
            branch: reason.branch ?? ''
          })
    case 'task':
      return t('fleet.linkRouting.why.task', 'This workspace is linked to {{task}}', {
        task: reason.task
      })
    case 'sign-in':
      return t(
        'fleet.linkRouting.why.signIn',
        'A sign-in for {{site}}, back where you have it open',
        { site: reason.site }
      )
  }
}
