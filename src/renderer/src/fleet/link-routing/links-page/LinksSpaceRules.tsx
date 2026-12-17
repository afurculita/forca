import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { useTranslate } from '@/i18n/use-translate'
import type { LinkRule } from '../link-rules'
import { AddRuleForm } from '../settings/AddRuleForm'
import { LinksRuleRow } from './LinksRuleRow'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): a space on the Links page. What Forca
 * already knows sends links here with no rule; then the rules that send links here, and a form to
 * add one.
 */

const WORKTREE_KEYS = ['worktreesByRepo'] as const

/** "PR #3, #5 · issue #12": what the space's workspaces are linked to, as one stable string. */
function useLinkedText(workspaceIds: readonly string[]): string {
  return useAppStoreFields(WORKTREE_KEYS, (state) => {
    const ids = new Set(workspaceIds)
    const worktrees = Object.values(selectWorktreesByRepo(state))
      .flat()
      .filter((worktree) => ids.has(worktree.id))
    const prs = worktrees.flatMap((worktree) => (worktree.linkedPR ? [worktree.linkedPR] : []))
    const issues = worktrees.flatMap((worktree) =>
      worktree.linkedIssue ? [worktree.linkedIssue] : []
    )
    return [
      prs.length ? `PR ${prs.map((number) => `#${number}`).join(', ')}` : '',
      issues.length ? `#${issues.join(', #')}` : ''
    ]
      .filter(Boolean)
      .join(' · ')
  })
}

export function LinksSpaceRules({
  spaceId,
  workspaceIds,
  isRepo,
  rules,
  hidden
}: {
  spaceId: string
  /** A project's space (not a folder group): links to its repo come here. */
  isRepo: boolean
  workspaceIds: readonly string[]
  rules: readonly LinkRule[]
  hidden: ReadonlyMap<string, LinkRule>
}): React.JSX.Element {
  const t = useTranslate()
  const linked = useLinkedText(workspaceIds)
  const knows = [
    t('fleet.linkRouting.page.workspaces', '{{count}} workspaces', {
      count: workspaceIds.length,
      defaultValue_one: '{{count}} workspace'
    }),
    isRepo ? t('fleet.linkRouting.page.repoLinks', 'links to its repo') : '',
    linked
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <div>
      <p data-testid="fleet-links-knows" className="py-1 text-[13px] text-muted-foreground">
        {t('fleet.linkRouting.page.knows', 'Forca knows: {{things}}', { things: knows })}
      </p>
      {rules.length > 0 ? (
        <ul>
          {rules.map((rule) => (
            <LinksRuleRow key={rule.id} rule={rule} hiddenBy={hidden.get(rule.id) ?? null} />
          ))}
        </ul>
      ) : null}
      <AddRuleForm fixedTarget={`space:${spaceId}`} />
    </div>
  )
}
