import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SettingsSwitchRow } from '@/components/settings/form-controls/SettingsFormControls'
import type { LinkAppsInstalled } from '../../../../../shared/fleet/link-routing'
import { useLinkRouting, type SmartRoutes } from '../link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 4): Settings › Links › Open in their apps. One
 * switch per app; a missing app says so, and its links stay in Forca.
 */

type AppRow = {
  key: keyof SmartRoutes
  app: keyof LinkAppsInstalled | null
  label: string
  description: string
}

function useInstalledApps(): LinkAppsInstalled | null {
  const [installed, setInstalled] = useState<LinkAppsInstalled | null>(null)
  useEffect(() => {
    let live = true
    void window.api.fleet?.linkRouting
      .installedApps()
      .then((found) => {
        if (live) {
          setInstalled(found)
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  return installed
}

export function LinkAppsGroup({
  entry,
  open = true,
  action = null
}: {
  entry: { targetSectionId: string; title: string; description: string }
  /** Folded, only the heading shows (Settings › Links folds technical groups away). */
  open?: boolean
  action?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const smart = useLinkRouting((state) => state.smart)
  const setSmart = useLinkRouting((state) => state.setSmart)
  const installed = useInstalledApps()
  const missing = t(
    'fleet.linkRouting.apps.missing',
    'Not installed, so these links stay in Forca.'
  )
  const rows: AppRow[] = [
    {
      key: 'zoomApp',
      app: 'zoom',
      label: t('fleet.linkRouting.apps.zoom', 'Zoom meetings in Zoom'),
      description: t(
        'fleet.linkRouting.apps.zoomDescription',
        'Joins with the passcode in the link.'
      )
    },
    {
      key: 'meetBrowser',
      app: null,
      label: t('fleet.linkRouting.apps.meet', 'Google Meet in your other browser'),
      description: t(
        'fleet.linkRouting.apps.meetDescription',
        'Meet has no Mac app. Your other browser already has your Google sign-in, camera and microphone.'
      )
    },
    {
      key: 'figmaApp',
      app: 'figma',
      label: t('fleet.linkRouting.apps.figma', 'Figma files in Figma'),
      description: t(
        'fleet.linkRouting.apps.figmaDescription',
        'Design files, boards and prototypes, at the frame the link points to.'
      )
    },
    {
      key: 'slackApp',
      app: 'slack',
      label: t('fleet.linkRouting.apps.slack', 'Slack messages in Slack'),
      description: t(
        'fleet.linkRouting.apps.slackDescription',
        'Messages, channels and people of workspaces signed in to the Slack app. The App Store Slack keeps its list private, so its links stay here.'
      )
    }
  ]
  return (
    <SettingsGroup
      id={entry.targetSectionId}
      title={entry.title}
      description={entry.description}
      action={action}
    >
      {(open ? rows : []).map((row) => {
        const absent = row.app !== null && installed !== null && !installed[row.app]
        return (
          <SettingsSwitchRow
            key={row.key}
            label={row.label}
            description={absent ? missing : row.description}
            checked={smart[row.key] && !absent}
            disabled={absent}
            onChange={() => setSmart(row.key, !smart[row.key])}
          />
        )
      })}
    </SettingsGroup>
  )
}
