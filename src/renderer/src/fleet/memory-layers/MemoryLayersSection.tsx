// Forca fork: Settings → Memory's connected layers. Orca's memory stays the one source of truth; a
// layer (Mem0, Supermemory, Graphiti, Basic Memory, or any MCP server with a search tool) answers
// searches, gets every fact, or offers what it holds to the inbox.
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  MEMORY_LAYER_PRESET_IDS,
  memoryLayerPreset,
  type MemoryLayerPresetId
} from '../../../../shared/fleet/memory-layers/memory-layer-presets'
import type { MemoryLayerView } from '../../../../shared/fleet/memory-layers/memory-layer-state'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { GbrainSetupCard } from './GbrainSetupCard'
import { memoryLayersRpc, type MemoryLayersList } from './memory-layers-rpc'

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

const isPreset = (value: string): value is MemoryLayerPresetId =>
  MEMORY_LAYER_PRESET_IDS.some((id) => id === value)

function Toggle({
  label,
  checked,
  disabled,
  onChange
}: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}): React.JSX.Element {
  return (
    <label className="flex items-center gap-1.5">
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
      <span>{label}</span>
    </label>
  )
}

function LayerRow({
  layer,
  busy,
  run
}: {
  layer: MemoryLayerView
  busy: boolean
  run: (work: () => Promise<unknown>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const shown = (at: string): string =>
    new Date(at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
  const when = layer.lastMirrorAt ? shown(layer.lastMirrorAt) : null
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-border px-3 py-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-foreground">
          {layer.serverName === layer.presetName
            ? layer.serverName
            : `${layer.serverName} · ${layer.presetName}`}
        </span>
        <div className="flex gap-1.5">
          <Button
            size="xs"
            variant="ghost"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const checked = await memoryLayersRpc.check(layer.id)
                if (checked.error) {
                  toast.error(
                    t('settings.memory.layers.checkFailed', "{{name}} didn't start: {{error}}", {
                      name: layer.serverName,
                      error: checked.error
                    })
                  )
                } else if (checked.missing.length > 0) {
                  toast.error(
                    t('settings.memory.layers.checkMissing', '{{name}} lacks: {{tools}}', {
                      name: layer.serverName,
                      tools: checked.missing.join(', ')
                    })
                  )
                } else {
                  toast.success(
                    t('settings.memory.layers.checkOk', '{{name}} works.', {
                      name: layer.serverName
                    })
                  )
                }
              })
            }
          >
            {t('settings.memory.layers.check', 'Check')}
          </Button>
          {layer.canLearn ? (
            <Button
              size="xs"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const done = await memoryLayersRpc.learn(layer.id)
                  if (done.failed.length > 0) {
                    toast.error(done.failed.join('; '))
                  } else {
                    toast.success(
                      t('settings.memory.layers.learned', 'New facts in the inbox: {{count}}', {
                        count: done.queued
                      })
                    )
                  }
                })
              }
            >
              {t('settings.memory.layers.learnNow', 'Learn now')}
            </Button>
          ) : null}
          <Button
            size="xs"
            variant="ghost"
            disabled={busy}
            onClick={() => run(() => memoryLayersRpc.remove(layer.id))}
          >
            {t('settings.memory.layers.remove', 'Remove')}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
        <Toggle
          label={t('settings.memory.layers.recall', 'Recall')}
          checked={layer.recall}
          disabled={busy}
          onChange={(recall) => run(() => memoryLayersRpc.update(layer.id, { recall }))}
        />
        {layer.canMirror ? (
          <Toggle
            label={t('settings.memory.layers.mirror', 'Mirror')}
            checked={layer.mirror}
            disabled={busy}
            onChange={(mirror) => run(() => memoryLayersRpc.update(layer.id, { mirror }))}
          />
        ) : null}
        {layer.canLearn ? (
          <Toggle
            label={t('settings.memory.layers.learnDaily', 'Learn each day')}
            checked={layer.learn}
            disabled={busy}
            onChange={(learn) => run(() => memoryLayersRpc.update(layer.id, { learn }))}
          />
        ) : null}
        {layer.canMirror ? (
          <Select
            value={layer.scopes}
            onValueChange={(value) => {
              if (value === 'you' || value === 'all') {
                run(() => memoryLayersRpc.update(layer.id, { scopes: value }))
              }
            }}
          >
            <SelectTrigger
              size="xs"
              aria-label={t('settings.memory.layers.scopes', 'Which facts Mirror sends')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="you">
                {t('settings.memory.layers.scopesYou', 'Mirror only You')}
              </SelectItem>
              <SelectItem value="all">
                {t('settings.memory.layers.scopesAll', 'Mirror You and every project')}
              </SelectItem>
            </SelectContent>
          </Select>
        ) : null}
      </div>
      <p className="text-muted-foreground">
        {layer.mirror
          ? when
            ? t(
                'settings.memory.layers.mirroredAt',
                'Facts mirrored: {{count}}, last on {{when}}.',
                { count: layer.mirroredCount, when }
              )
            : t('settings.memory.layers.mirrored', 'Facts mirrored: {{count}}.', {
                count: layer.mirroredCount
              })
          : t('settings.memory.layers.notMirrored', 'Nothing is sent to it.')}
        {layer.lastLearnAt
          ? ` ${t('settings.memory.layers.lastLearned', 'Last learned {{when}}.', { when: shown(layer.lastLearnAt) })}`
          : ''}
      </p>
      {layer.lastError ? (
        <p className="text-destructive">
          {t('settings.memory.layers.lastError', 'Last error: {{error}}', {
            error: layer.lastError
          })}
        </p>
      ) : null}
    </div>
  )
}

function ConnectForm({
  servers,
  busy,
  run
}: {
  servers: MemoryLayersList['servers']
  busy: boolean
  run: (work: () => Promise<unknown>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [serverId, setServerId] = useState('')
  const [preset, setPreset] = useState<MemoryLayerPresetId>('mem0')
  const [tag, setTag] = useState('')
  const [searchTool, setSearchTool] = useState('')
  const [queryArg, setQueryArg] = useState('query')
  if (servers.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {t(
          'settings.memory.layers.noServers',
          'To connect a layer, first add its MCP server in Settings → MCP Servers. Mem0 and Supermemory are in its Memory list.'
        )}
      </p>
    )
  }
  const hint = memoryLayerPreset(preset).tagHint
  return (
    <form
      className="flex flex-wrap items-center gap-2 text-xs"
      onSubmit={(event) => {
        event.preventDefault()
        run(() =>
          memoryLayersRpc.connect({
            serverId,
            preset,
            tag: tag.trim() || null,
            ...(preset === 'custom'
              ? { searchTool: searchTool.trim(), queryArg: queryArg.trim() }
              : {})
          })
        )
      }}
    >
      <Select value={serverId} onValueChange={setServerId}>
        <SelectTrigger
          size="xs"
          aria-label={t('settings.memory.layers.server', 'MCP server')}
          className="min-w-[140px]"
        >
          <SelectValue placeholder={t('settings.memory.layers.server', 'MCP server')} />
        </SelectTrigger>
        <SelectContent position="popper">
          {servers.map((server) => (
            <SelectItem key={server.id} value={server.id}>
              {server.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={preset}
        onValueChange={(value) => {
          if (isPreset(value)) {
            setPreset(value)
          }
        }}
      >
        <SelectTrigger size="xs" aria-label={t('settings.memory.layers.kind', 'Kind of layer')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {MEMORY_LAYER_PRESET_IDS.map((id) => (
            <SelectItem key={id} value={id}>
              {memoryLayerPreset(id).name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {preset === 'custom' ? (
        <>
          <Input
            className="h-7 w-36"
            value={searchTool}
            onChange={(event) => setSearchTool(event.target.value)}
            placeholder={t('settings.memory.layers.searchTool', 'Search tool name')}
            aria-label={t('settings.memory.layers.searchTool', 'Search tool name')}
          />
          <Input
            className="h-7 w-28"
            value={queryArg}
            onChange={(event) => setQueryArg(event.target.value)}
            placeholder={t('settings.memory.layers.queryArg', 'Words argument')}
            aria-label={t('settings.memory.layers.queryArg', 'Words argument')}
          />
        </>
      ) : (
        <Input
          className="h-7 w-56"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          placeholder={hint}
          aria-label={hint}
        />
      )}
      <Button
        size="xs"
        variant="outline"
        type="submit"
        disabled={busy || !serverId || (preset === 'custom' && !searchTool.trim())}
      >
        {t('settings.memory.layers.connect', 'Connect')}
      </Button>
    </form>
  )
}

export function MemoryLayersSection(): React.JSX.Element {
  const t = useTranslate()
  const [list, setList] = useState<MemoryLayersList | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setList(await memoryLayersRpc.list())
    } catch (error) {
      toast.error(errorText(error))
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const run = (work: () => Promise<unknown>): void => {
    setBusy(true)
    work()
      .catch((error: unknown) => toast.error(errorText(error)))
      .finally(() => {
        setBusy(false)
        void refresh()
      })
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="text-xs text-muted-foreground">
        <p className="font-medium text-foreground">
          {t('settings.memory.layers.title', 'Connected memory layers')}
        </p>
        <p>
          {t(
            'settings.memory.layers.intro',
            "Orca's memory stays the source of truth. A layer can answer searches (Recall), get every fact Orca saves (Mirror), or put what it holds into the inbox (Learn). Nothing leaves this computer until you turn Mirror on."
          )}
        </p>
      </div>
      {list?.layers.map((layer) => (
        <LayerRow key={layer.id} layer={layer} busy={busy} run={run} />
      ))}
      {list && !list.layers.some((layer) => layer.preset === 'gbrain') ? (
        <GbrainSetupCard busy={busy} run={run} />
      ) : null}
      {list ? <ConnectForm servers={list.servers} busy={busy} run={run} /> : null}
    </section>
  )
}
