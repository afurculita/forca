// Forca fork: Settings pages for the fork's own sections. Upstream's sidebar lists only sections
// that belong to a page in settings-pages.ts, so without these the sections are hidden.
type FleetSettingsPage = {
  id: string
  group: 'agents' | 'workspace' | 'app'
  titleKey: string
  titleDefault: string
  members: readonly string[]
}

export const FLEET_SETTINGS_PAGES: readonly FleetSettingsPage[] = [
  {
    id: 'memory',
    group: 'agents',
    titleKey: 'settings.memory.title',
    titleDefault: 'Memory',
    members: ['memory']
  },
  {
    id: 'workspaces',
    group: 'workspace',
    titleKey: 'fleet.spaces.settings.title',
    titleDefault: 'Spaces',
    members: ['workspaces']
  },
  {
    id: 'links',
    group: 'app',
    titleKey: 'fleet.linkRouting.settings.title',
    titleDefault: 'Links',
    members: ['links']
  },
  {
    id: 'video',
    group: 'app',
    titleKey: 'fleet.video.settings.title',
    titleDefault: 'Video',
    members: ['video']
  },
  {
    id: 'command-box',
    group: 'app',
    titleKey: 'fleet.commandBox.settings.title',
    titleDefault: 'Command box',
    members: ['command-box']
  }
]
