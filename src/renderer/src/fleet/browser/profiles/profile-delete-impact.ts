export type ProfileDeleteImpactInput = {
  profileId: string
  /** Projects and the profile each one picked in Project settings. */
  projects: readonly { name: string; profileId: string | null | undefined }[]
  /** Workspaces and the profile each one picked in Forca. */
  workspaces: readonly { name: string; profileId: string }[]
  /** Profile of every open local tab. */
  openTabProfileIds: readonly string[]
  /** The profile new tabs use when nothing else is set. */
  defaultForNewTabs: string | null
}

/** Plain lines saying what changes when a profile is deleted, so nothing happens by surprise. */
export function profileDeleteImpact(input: ProfileDeleteImpactInput): string[] {
  const lines: string[] = []
  if (input.defaultForNewTabs === input.profileId) {
    lines.push('New tabs go back to the Default profile.')
  }
  for (const project of input.projects) {
    if (project.profileId === input.profileId) {
      lines.push(`Project ${project.name} goes back to the Browser setting.`)
    }
  }
  for (const workspace of input.workspaces) {
    if (workspace.profileId === input.profileId) {
      lines.push(`Workspace ${workspace.name} goes back to its project default.`)
    }
  }
  const tabs = input.openTabProfileIds.filter((id) => id === input.profileId).length
  if (tabs > 0) {
    lines.push(
      `${tabs} open tab${tabs === 1 ? '' : 's'} will reload in ${tabs === 1 ? 'its' : 'their'} project default.`
    )
  }
  if (lines.length === 0) {
    lines.push('Nothing uses this profile right now.')
  }
  return lines
}
