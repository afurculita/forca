import { useEffect, useState } from 'react'
import type React from 'react'
import { ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import {
  CHAT_TITLE_PRESETS,
  CHAT_TITLE_PRESET_LABELS,
  type ChatNamingApi,
  type ChatNamingConfig,
  type ChatNamingProjectChoice,
  type ChatTitlePreset
} from '../../../../shared/fleet/chat-naming/chat-naming-style'

const DEFAULT = 'default'
const isPreset = (value: string): value is ChatTitlePreset =>
  (CHAT_TITLE_PRESETS as readonly string[]).includes(value)

/** Forca fork: title style presets and the later rename, with a choice per project. Desktop only. */
export function ForcaChatNamingStyle({
  onPresetChosen
}: {
  /** Runs when the user picks a title style, so naming can be turned on. */
  onPresetChosen?: () => void
}): React.JSX.Element | null {
  const api = isWebClientLocation() ? undefined : window.api?.fleet?.chatNaming
  const repos = useAppStoreKey('repos')
  return api ? (
    <ChatNamingStyleSettings api={api} repos={repos} onPresetChosen={onPresetChosen} />
  ) : null
}

export function ChatNamingStyleSettings({
  api,
  repos,
  defaultShowProjects = false,
  onPresetChosen
}: {
  api: ChatNamingApi
  defaultShowProjects?: boolean
  onPresetChosen?: () => void
  repos: readonly Pick<Repo, 'id' | 'path' | 'displayName'>[]
}): React.JSX.Element | null {
  const [config, setConfig] = useState<ChatNamingConfig | null>(null)
  const [showProjects, setShowProjects] = useState(defaultShowProjects)

  useEffect(() => {
    let live = true
    void api.get().then((loaded) => live && setConfig(loaded))
    return () => {
      live = false
    }
  }, [api])

  if (!config) {
    return null
  }
  const save = (next: ChatNamingConfig) => {
    const previous = config
    setConfig(next)
    api
      .set(next)
      .then(setConfig)
      .catch(() => {
        setConfig(previous)
        toast.error('Could not save the chat title style.')
      })
  }
  const setProject = (repoId: string, choice: ChatNamingProjectChoice) => {
    const projects = { ...config.projects }
    if (choice.preset === undefined && choice.renameAfterTurns === undefined) {
      delete projects[repoId]
    } else {
      projects[repoId] = choice
    }
    save({ ...config, projects })
  }
  const customized = Object.keys(config.projects).length
  const sortedRepos = [...repos].sort((a, b) => a.displayName.localeCompare(b.displayName))

  return (
    <div className="pb-2">
      <SettingsRow
        label="Title style"
        description={`${CHAT_TITLE_PRESET_LABELS[config.preset].hint}. Claude Haiku writes titles unless you pick a naming agent below. Picking a style turns chat naming on.`}
        control={
          <PresetSelect
            value={config.preset}
            onChange={(preset) => {
              if (preset !== DEFAULT) {
                save({ ...config, preset })
                onPresetChosen?.()
              }
            }}
          />
        }
      />
      <SettingsSwitchRow
        label="Rename after a few messages"
        description="At the 3rd message, the naming agent writes a new title from the whole conversation. Each new recap summary updates the title too."
        checked={config.renameAfterTurns}
        onChange={() => save({ ...config, renameAfterTurns: !config.renameAfterTurns })}
      />
      <button
        type="button"
        className="flex items-center gap-1 py-2 text-sm text-muted-foreground hover:text-foreground"
        onClick={() => setShowProjects((open) => !open)}
        aria-expanded={showProjects}
      >
        <ChevronRight
          className={`size-3.5 transition-transform ${showProjects ? 'rotate-90' : ''}`}
        />
        Per project{customized ? ` (${customized} changed)` : ''}
      </button>
      {showProjects ? (
        <div className="space-y-1 pl-5">
          {sortedRepos.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">No projects yet.</p>
          ) : null}
          {sortedRepos.map((repo) => {
            const choice = config.projects[repo.id] ?? {}
            return (
              <div key={repo.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                <span className="min-w-0 truncate text-sm" title={repo.path}>
                  {repo.displayName}
                </span>
                <div className="flex items-center gap-2">
                  <PresetSelect
                    value={choice.preset ?? DEFAULT}
                    defaultLabel={`Default (${CHAT_TITLE_PRESET_LABELS[config.preset].label})`}
                    ariaLabel={`Title style for ${repo.displayName}`}
                    onChange={(preset) => {
                      setProject(repo.id, {
                        ...choice,
                        preset: preset === DEFAULT ? undefined : preset
                      })
                      if (preset !== DEFAULT) {
                        onPresetChosen?.()
                      }
                    }}
                  />
                  <Select
                    value={
                      choice.renameAfterTurns === undefined
                        ? DEFAULT
                        : choice.renameAfterTurns
                          ? 'on'
                          : 'off'
                    }
                    onValueChange={(value) =>
                      setProject(repo.id, {
                        ...choice,
                        renameAfterTurns: value === DEFAULT ? undefined : value === 'on'
                      })
                    }
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-[200px]"
                      aria-label={`Rename after a few messages for ${repo.displayName}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" align="end">
                      <SelectItem value={DEFAULT}>
                        {`Rename: default (${config.renameAfterTurns ? 'on' : 'off'})`}
                      </SelectItem>
                      <SelectItem value="on">Rename: on</SelectItem>
                      <SelectItem value="off">Rename: off</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function PresetSelect({
  value,
  onChange,
  defaultLabel,
  ariaLabel = 'Title style'
}: {
  value: ChatTitlePreset | typeof DEFAULT
  onChange: (value: ChatTitlePreset | typeof DEFAULT) => void
  defaultLabel?: string
  ariaLabel?: string
}): React.JSX.Element {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (next === DEFAULT || isPreset(next)) {
          onChange(next)
        }
      }}
    >
      <SelectTrigger size="sm" className="w-[150px]" aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {defaultLabel ? <SelectItem value={DEFAULT}>{defaultLabel}</SelectItem> : null}
        {CHAT_TITLE_PRESETS.map((preset) => (
          <SelectItem key={preset} value={preset}>
            {CHAT_TITLE_PRESET_LABELS[preset].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
