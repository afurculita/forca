import { GitBranch } from 'lucide-react'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { FOCUS_RING } from './new-tab-ui'
import type { ProjectLinkKind, ProjectLinkProvider, ProjectLinks } from './project-links'

export function providerName(provider: ProjectLinkProvider): string {
  switch (provider) {
    case 'github':
      return 'GitHub'
    case 'gitlab':
      return 'GitLab'
    case 'bitbucket':
      return 'Bitbucket'
    case 'gitea':
      return 'Gitea'
  }
}

export function projectLinkLabel(
  kind: ProjectLinkKind,
  provider: ProjectLinkProvider,
  branch: string | null,
  t: Translate
): string {
  switch (kind) {
    case 'repository':
      return t('fleet.browserNewTab.link.repository', 'Repository')
    case 'pulls':
      return provider === 'gitlab'
        ? t('fleet.browserNewTab.link.mergeRequests', 'Merge requests')
        : t('fleet.browserNewTab.link.pulls', 'Pull requests')
    case 'issues':
      return t('fleet.browserNewTab.link.issues', 'Issues')
    case 'actions':
      return provider === 'github' || provider === 'gitea'
        ? t('fleet.browserNewTab.link.actions', 'Actions')
        : t('fleet.browserNewTab.link.pipelines', 'Pipelines')
    case 'releases':
      return t('fleet.browserNewTab.link.releases', 'Releases')
    case 'branch':
      return t('fleet.browserNewTab.link.branch', 'Branch {{branch}}', { branch: branch ?? '' })
  }
}

/** One line of text links built from the git remote: no counts, no network call. */
export function ProjectLinksLine({
  links,
  branch,
  onOpenUrl
}: {
  links: ProjectLinks
  branch: string | null
  onOpenUrl: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <nav
      aria-label={t('fleet.browserNewTab.projectLinks', 'Project links')}
      className="flex flex-wrap items-center gap-0.5 px-1.5 pt-1.5 text-xs text-muted-foreground"
    >
      <span className="mx-1 inline-flex min-w-0 items-center gap-1.5 text-muted-foreground/80">
        <GitBranch className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate font-mono">{links.repoPath}</span>
      </span>
      {links.links.map((link) => (
        <button
          key={link.kind}
          type="button"
          title={link.url}
          onClick={() => onOpenUrl(link.url)}
          className={cn(
            'rounded-md px-1.5 py-0.5 hover:bg-accent hover:text-foreground',
            FOCUS_RING
          )}
        >
          {projectLinkLabel(link.kind, links.provider, branch, t)}
        </button>
      ))}
    </nav>
  )
}
