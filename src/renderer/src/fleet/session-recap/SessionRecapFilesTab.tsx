// Forca fork: the recap panel's Files tab: every changed file, grouped by folder or by agent.
import { useState } from 'react'
import type React from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import { useTranslate } from '@/i18n/use-translate'
import { sessionRecapShownPath } from '../../../../shared/fleet/session-recap/session-recap-text'
import {
  SESSION_RECAP_MAIN_AGENT,
  type SessionRecapFacts,
  type SessionRecapFile
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { SessionRecapFileRow } from './SessionRecapDetails'
import { SessionRecapHeading, SessionRecapLineCounts } from './SessionRecapParts'

type Grouping = 'folder' | 'agent'

function groupFiles(
  facts: SessionRecapFacts,
  grouping: Grouping,
  root: string | null,
  mainName: string
): [string, SessionRecapFile[]][] {
  const groups = new Map<string, SessionRecapFile[]>()
  const add = (key: string, file: SessionRecapFile): void => {
    groups.set(key, [...(groups.get(key) ?? []), file])
  }
  for (const file of facts.files) {
    if (grouping === 'folder') {
      const shown = sessionRecapShownPath(file.path, root)
      const slash = shown.lastIndexOf('/')
      add(slash === -1 ? './' : shown.slice(0, slash + 1), file)
      continue
    }
    for (const agent of file.agents) {
      const name =
        agent === SESSION_RECAP_MAIN_AGENT
          ? mainName
          : (facts.agents.find((entry) => entry.id === agent)?.name ?? agent)
      add(name, file)
    }
  }
  return Array.from(groups)
}

export function SessionRecapFilesTab({ facts }: { facts: SessionRecapFacts }): React.JSX.Element {
  const t = useTranslate()
  const root = useNativeChatFileOpen()?.worktreePath ?? null
  const [grouping, setGrouping] = useState<Grouping>('folder')
  if (facts.files.length === 0) {
    return (
      <div className="text-[12.5px] text-muted-foreground">
        {t('fleet.sessionRecap.noFiles', 'No files changed yet.')}
      </div>
    )
  }
  const groups = groupFiles(facts, grouping, root, t('fleet.sessionRecap.mainAgent', 'Main agent'))
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
        {t('fleet.sessionRecap.groupBy', 'Group by')}
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          value={grouping}
          onValueChange={(value) => (value === 'folder' || value === 'agent') && setGrouping(value)}
        >
          <ToggleGroupItem value="folder">
            {t('fleet.sessionRecap.byFolder', 'Folder')}
          </ToggleGroupItem>
          <ToggleGroupItem value="agent">
            {t('fleet.sessionRecap.byAgent', 'Agent')}
          </ToggleGroupItem>
        </ToggleGroup>
        <span className="ms-auto">
          <SessionRecapLineCounts added={facts.added} removed={facts.removed} />
        </span>
      </div>
      {groups.map(([name, files]) => (
        <section key={name}>
          <SessionRecapHeading>{name}</SessionRecapHeading>
          <ul className="m-0 flex list-none flex-col p-0">
            {files.map((file) => (
              <SessionRecapFileRow key={file.path} file={file} facts={facts} root={root} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
