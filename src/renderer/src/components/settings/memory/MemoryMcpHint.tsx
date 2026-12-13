// How apps outside Orca (Claude Desktop, editors) use this memory: `orca memory mcp` as an MCP
// server. Copy puts the config an app's mcpServers list takes on the clipboard.
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

const CONFIG = JSON.stringify(
  { 'orca-memory': { command: 'orca', args: ['memory', 'mcp'] } },
  null,
  2
)

export function MemoryMcpHint(): React.JSX.Element {
  const t = useTranslate()
  const copy = (): void => {
    window.api.ui.writeClipboardText(CONFIG).then(
      () =>
        toast.success(
          t('settings.memory.mcp.copied', "Copied. Paste it into the app's mcpServers.")
        ),
      () => toast.error(t('settings.memory.mcp.copyFailed', 'Could not copy.'))
    )
  }
  return (
    <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
      <p className="min-w-0">
        {t(
          'settings.memory.mcp.hint',
          'Other apps, like Claude Desktop, can use this memory too: add `orca memory mcp` as an MCP server. Their saves pass the same checks.'
        )}
      </p>
      <Button size="xs" variant="outline" onClick={copy}>
        {t('settings.memory.mcp.copy', 'Copy setup')}
      </Button>
    </div>
  )
}
