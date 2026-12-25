import type { AppState } from '@/store/types'
import type { Worktree } from '../../../../shared/worktree/types'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { WorktreeCardPrDisplay } from '@/components/sidebar/workspace-card/review/worktree-card-pr-display'
import { getWorktreeReviewCacheKeys } from '@/components/sidebar/workspace-card/review/worktree-card-pr-derivation'
import { resolveWorktreeCardReview } from '@/components/sidebar/workspace-card/review/worktree-card-review-resolution'
import {
  getCardReviewReferenceRequest,
  pickCurrentCardReview
} from '@/components/sidebar/workspace-card/review/worktree-card-current-review'

/** The PR state a workspace card shows, or null when it shows none. Kept here after upstream dropped it (#80113). */
export function selectWorktreeCardReviewState(
  state: Pick<AppState, 'hostedReviewCache' | 'prCache' | 'settings'>,
  worktree: Worktree,
  repo: Repo | undefined
): WorktreeCardPrDisplay['state'] | null {
  const { hostedReviewCacheKey, prCacheKey } = getWorktreeReviewCacheKeys(
    worktree,
    repo,
    state.settings
  )
  const { prDisplay, prDisplayFetchedAt } = resolveWorktreeCardReview(
    worktree,
    hostedReviewCacheKey ? state.hostedReviewCache[hostedReviewCacheKey] : undefined,
    prCacheKey ? state.prCache?.[prCacheKey] : undefined
  )
  const request = getCardReviewReferenceRequest(worktree, repo, prDisplay)
  return (
    pickCurrentCardReview(
      prDisplay,
      prDisplayFetchedAt,
      request,
      request ? state.hostedReviewCache[request.key] : undefined
    )?.state ?? null
  )
}
