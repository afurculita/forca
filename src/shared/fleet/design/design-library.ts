// The Designs list on the Artifacts page: every design folder across this window's workspaces.
import type { DirEntry } from '../../file-listing/directory-entry'
import { isDesignFolderName, type DesignKind, type DesignManifest } from './design-artifact'

export type DesignListing = {
  /** Worktree id or folder-workspace key, as the editor uses it. */
  workspaceId: string
  workspaceName: string
  slug: string
  manifest: DesignManifest
}

/** Design slugs among the entries of a workspace's `design/` folder. */
export function designSlugsInFolder(entries: readonly DirEntry[]): string[] {
  return entries
    .filter((entry) => entry.isDirectory && isDesignFolderName(entry.name))
    .map((entry) => entry.name)
}

/** When the design last changed: its newest round, else when it was made. */
export function designUpdatedAt(manifest: DesignManifest): string {
  return manifest.rounds.at(-1)?.at ?? manifest.createdAt
}

/** Newest first; ties by title so the order stays stable between scans. */
export function sortDesignListings(listings: readonly DesignListing[]): DesignListing[] {
  return [...listings].sort((a, b) => {
    const byTime = designUpdatedAt(b.manifest).localeCompare(designUpdatedAt(a.manifest))
    return byTime !== 0 ? byTime : a.manifest.title.localeCompare(b.manifest.title)
  })
}

/** Designs whose title, workspace or folder name holds the query, of one kind when given. */
export function filterDesignListings(
  listings: readonly DesignListing[],
  query: string,
  kind: DesignKind | null
): DesignListing[] {
  const needle = query.trim().toLowerCase()
  return listings.filter(
    (listing) =>
      (kind === null || listing.manifest.kind === kind) &&
      (needle === '' ||
        [listing.manifest.title, listing.workspaceName, listing.slug].some((text) =>
          text.toLowerCase().includes(needle)
        ))
  )
}
