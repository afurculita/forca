// No build step: Orca strips the types and compiles the JSX when the panel loads.
import {
  atom,
  Badge,
  Button,
  Callout,
  Collapsible,
  EmptyState,
  Heading,
  host,
  IconButton,
  Input,
  plugin,
  read,
  RelativeTime,
  Row,
  set,
  Spinner,
  Stack,
  Text,
  type PanelContext,
  type Tone
} from 'orca'
import type { DeploymentView, Health, ResourceView, ViewState, WorkspaceAppView } from './protocol'

const view = atom<ViewState | null>(null)
const notice = atom<{ tone: Tone; text: string } | null>(null)
const busy = atom<string | null>(null)
const filter = atom('filter', '')
const tokenDraft = atom('')
const urlDraft = atom('')

const HEALTH: Record<Health, { tone: Tone; label: string }> = {
  ok: { tone: 'success', label: 'running' },
  warn: { tone: 'warning', label: 'unhealthy' },
  down: { tone: 'danger', label: 'down' },
  deploying: { tone: 'accent', label: 'deploying' }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function act(key: string, work: () => Promise<string | void>): Promise<void> {
  set(busy, key)
  set(notice, null)
  try {
    const text = await work()
    if (text) {
      set(notice, { tone: 'success', text })
    }
  } catch (error) {
    set(notice, { tone: 'danger', text: errorText(error) })
  } finally {
    set(busy, null)
  }
}

const open = (url: string | null) => () => {
  if (url) {
    void host.call('shell.openExternal', { url })
  }
}

const deploy = (r: ResourceView) => () =>
  act(
    `deploy:${r.uuid}`,
    async () => `${r.name}: ${(await plugin.request('deploy', { uuid: r.uuid })).message}`
  )

const restart = (r: ResourceView) => () =>
  act(
    `restart:${r.uuid}`,
    async () =>
      `${r.name}: ${(await plugin.request('restart', { uuid: r.uuid, kind: r.kind })).message}`
  )

const pin = (uuid: string, linked: boolean) => () =>
  act(`pin:${uuid}`, async () => {
    set(view, await plugin.request('workspace.link', { uuid, linked }))
  })

const askAgent = (appUuid: string, deploymentUuid: string) => () =>
  act(
    `ask:${deploymentUuid}`,
    async () => (await plugin.request('agent.ask', { appUuid, deploymentUuid })).message
  )

const refresh = () => act('refresh', async () => set(view, await plugin.request('refresh')))

const saveToken = () =>
  act('token', async () => {
    set(
      view,
      await plugin.request('token.set', {
        token: read(tokenDraft),
        url: read(urlDraft) || undefined
      })
    )
    set(tokenDraft, '')
    return 'Token saved in the plugin’s encrypted store.'
  })

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(plugin.on('state.changed', (s) => set(view, s)))
  void plugin.request('state.get').then((s) => set(view, s))
}

function HealthBadge({ health }: { health: Health }) {
  return <Badge tone={HEALTH[health].tone}>{HEALTH[health].label}</Badge>
}

function DeploymentRow({ app, d }: { app: WorkspaceAppView; d: DeploymentView }) {
  const failed = d.status === 'failed'
  const tone: Tone = failed ? 'danger' : d.status === 'finished' ? 'success' : 'accent'
  return (
    <Stack gap="xs">
      <Row gap="xs" align="center">
        <Badge tone={tone}>{d.status.replace(/_/g, ' ')}</Badge>
        <Text size="xs" truncate>
          {d.message ?? 'No commit message'}
        </Text>
      </Row>
      <Text size="xs" muted>
        {d.commit ? `${d.commit} · ` : ''}
        <RelativeTime at={d.at} format="short" />
      </Text>
      {failed ? (
        <Row gap="xs">
          <Button
            size="xs"
            icon="agent"
            disabled={read(busy) !== null}
            onPress={askAgent(app.uuid, d.uuid)}
          >
            Ask an agent why
          </Button>
          {d.pageUrl ? (
            <Button size="xs" variant="ghost" icon="open-external" onPress={open(d.pageUrl)}>
              Deploy log
            </Button>
          ) : null}
        </Row>
      ) : null}
    </Stack>
  )
}

function WorkspaceApp({ app }: { app: WorkspaceAppView }) {
  const working = read(busy) !== null
  return (
    <Stack gap="xs">
      <Row gap="xs" align="center" justify="between">
        <Text weight="semibold" truncate>
          {app.name}
        </Text>
        <HealthBadge health={app.health} />
      </Row>
      {app.domain ? (
        <Text size="xs" muted truncate>
          {app.domain}
        </Text>
      ) : null}
      <Row gap="xs" wrap>
        {app.kind === 'application' ? (
          <Button
            size="xs"
            icon="rocket"
            disabled={working || app.health === 'deploying'}
            onPress={deploy(app)}
          >
            Deploy
          </Button>
        ) : null}
        <Button
          size="xs"
          variant="outline"
          icon="refresh"
          disabled={working}
          onPress={restart(app)}
        >
          Restart
        </Button>
        <Button
          size="xs"
          variant="ghost"
          icon="file-text"
          disabled={!app.logsUrl}
          onPress={open(app.logsUrl)}
        >
          Logs
        </Button>
        <Button
          size="xs"
          variant="ghost"
          icon="open-external"
          disabled={!app.domain}
          onPress={open(app.domain ? `https://${app.domain}` : null)}
        >
          Open
        </Button>
        <IconButton
          size="xs"
          variant="ghost"
          icon={app.linked ? 'close' : 'link'}
          label={app.linked ? 'Unpin from this workspace' : 'Pin to this workspace'}
          onPress={pin(app.uuid, !app.linked)}
        />
      </Row>
      {app.deployments.length > 0 ? (
        <Stack gap="xs">
          {app.deployments.map((d) => (
            <DeploymentRow key={d.uuid} app={app} d={d} />
          ))}
        </Stack>
      ) : null}
    </Stack>
  )
}

function ResourceRow({ r, pinned }: { r: ResourceView; pinned: boolean }) {
  const working = read(busy) !== null
  return (
    <Row gap="xs" align="center" justify="between">
      <Row gap="xs" align="center">
        <HealthBadge health={r.health} />
        <Text size="sm" truncate>
          {r.name}
        </Text>
        <Text size="xs" muted>
          {r.detail}
        </Text>
      </Row>
      <Row gap="none">
        {r.kind === 'application' ? (
          <IconButton
            size="xs"
            variant="ghost"
            icon="rocket"
            label={`Deploy ${r.name}`}
            disabled={working || r.health === 'deploying'}
            onPress={deploy(r)}
          />
        ) : null}
        <IconButton
          size="xs"
          variant="ghost"
          icon="refresh"
          label={`Restart ${r.name}`}
          disabled={working}
          onPress={restart(r)}
        />
        <IconButton
          size="xs"
          variant="ghost"
          icon="open-external"
          label="Open in Coolify"
          disabled={!r.pageUrl}
          onPress={open(r.logsUrl ?? r.pageUrl)}
        />
        {r.kind === 'application' ? (
          <IconButton
            size="xs"
            variant="ghost"
            icon={pinned ? 'close' : 'link'}
            label={pinned ? 'Unpin from this workspace' : 'Pin to this workspace'}
            onPress={pin(r.uuid, !pinned)}
          />
        ) : null}
      </Row>
    </Row>
  )
}

function Setup({ s }: { s: ViewState }) {
  return (
    <Stack gap="sm">
      <Callout tone="warning" title="Connect Coolify" icon="plug">
        {s.config.error ?? 'Coolify needs an API token with the read and deploy abilities.'}
      </Callout>
      <Input
        label="API token"
        type="password"
        value={read(tokenDraft)}
        onChange={(v) => set(tokenDraft, v)}
        onSubmit={saveToken}
      />
      <Input
        label="Coolify address"
        placeholder={s.config.url}
        value={read(urlDraft)}
        onChange={(v) => set(urlDraft, v)}
      />
      <Button
        icon="check"
        disabled={!read(tokenDraft).trim() || read(busy) !== null}
        onPress={saveToken}
      >
        Save token
      </Button>
    </Stack>
  )
}

export default function Panel() {
  const s = read(view)
  if (!s) {
    return <Spinner label="Loading Coolify" />
  }
  const n = read(notice)
  const q = read(filter).trim().toLowerCase()
  const pinned = new Set((s.workspace?.apps ?? []).filter((a) => a.linked).map((a) => a.uuid))
  const projects = s.projects
    .map((p) => ({
      ...p,
      resources: q
        ? p.resources.filter((r) =>
            `${p.name} ${r.name} ${r.domain ?? ''}`.toLowerCase().includes(q)
          )
        : p.resources
    }))
    .filter((p) => p.resources.length > 0)
  const total = s.projects.reduce((sum, p) => sum + p.resources.length, 0)
  return (
    <Stack gap="md">
      <Row justify="between" align="center">
        <Heading>Coolify</Heading>
        <Row gap="xs" align="center">
          {s.deploying.length > 0 ? <Badge tone="accent">deploying</Badge> : null}
          {s.unhealthy > 0 ? <Badge tone="warning">{s.unhealthy} unhealthy</Badge> : null}
          <IconButton
            icon="refresh"
            label="Refresh"
            variant="ghost"
            disabled={read(busy) !== null}
            onPress={refresh}
          />
        </Row>
      </Row>
      {n ? <Callout tone={n.tone}>{n.text}</Callout> : null}
      {!s.config.ok && s.config.error ? <Setup s={s} /> : null}
      {!s.config.ok && !s.config.error ? <Spinner label="Connecting to Coolify" /> : null}
      {s.error ? (
        <Callout tone="danger" title="Coolify did not answer" icon="error">
          {s.error}
        </Callout>
      ) : null}
      {s.config.ok && s.workspace ? (
        <Stack gap="sm">
          <Text size="xs" muted weight="medium">
            {`This workspace · ${s.workspace.repo ?? s.workspace.name}${s.workspace.branch ? ` @ ${s.workspace.branch}` : ''}${s.workspace.subfolder ? ` · ${s.workspace.subfolder}` : ''}`}
          </Text>
          {s.workspace.note ? (
            <Text size="sm" muted>
              {s.workspace.note}
            </Text>
          ) : null}
          {s.workspace.apps.map((app) => (
            <WorkspaceApp key={app.uuid} app={app} />
          ))}
        </Stack>
      ) : null}
      {s.config.ok ? (
        <Stack gap="sm">
          <Input
            label="Filter"
            labelHidden
            type="search"
            placeholder={`Filter ${total} resources by name or domain`}
            value={read(filter)}
            onChange={(v) => set(filter, v)}
          />
          {projects.length === 0 && s.refreshedAt ? (
            <EmptyState title="Nothing matches" icon="search" />
          ) : null}
          {projects.map((p) => (
            <Collapsible
              key={p.uuid + p.environment}
              title={`${p.name}${p.environment && p.environment !== 'production' ? ` (${p.environment})` : ''} · ${p.resources.length}`}
              defaultOpen={q !== '' || p.resources.some((r) => r.health !== 'ok')}
            >
              <Stack gap="xs">
                {p.resources.map((r) => (
                  <ResourceRow key={r.uuid} r={r} pinned={pinned.has(r.uuid)} />
                ))}
              </Stack>
            </Collapsible>
          ))}
        </Stack>
      ) : null}
      <Text size="xs" muted>
        {s.refreshedAt ? (
          <>
            Updated <RelativeTime at={s.refreshedAt} format="short" />
            {s.config.source === '1password'
              ? ' · token from 1Password'
              : s.config.source === 'plugin'
                ? ' · token in plugin store'
                : ''}
          </>
        ) : (
          'Not loaded yet'
        )}
      </Text>
    </Stack>
  )
}
