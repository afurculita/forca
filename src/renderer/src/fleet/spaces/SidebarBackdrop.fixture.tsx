import { defineFixture } from '../../component-fixtures/component-fixture'
import { SidebarBackdrop } from './SidebarBackdrop'
import { SIDEBAR_GROUP_LABEL, SIDEBAR_LIST, SIDEBAR_SECTION_LABEL } from './sidebar-look'

const ROWS = [
  'Forca Cloud: Orca sign-in with our relay',
  'URLs step 11: back/forward stores URLs',
  'Essential sites: GitHub pack'
]
const TABS = ['orca-tabs.html', 'Force spaces rooms chat tabs', 'Codex vs Forca research notes']

function Panel({ color, name }: { color: string; name: string }): React.JSX.Element {
  return (
    <div className="relative flex h-[640px] w-[280px] flex-col overflow-hidden rounded-xl border border-border bg-sidebar text-sidebar-foreground">
      <div className="relative isolate pt-1.5 pb-1">
        <SidebarBackdrop color={color} />
        <div className="flex items-center gap-2 px-3 pt-1.5 text-[14px] font-semibold">
          <span className="size-5 rounded-md" style={{ background: color }} />
          {name}
        </div>
        <div className="px-3.5 pt-1 text-[11.5px] text-muted-foreground">
          2 working · 5 done today
        </div>
        <div className="mx-3 mt-2 mb-1 h-8 rounded-lg border border-border bg-background/40 px-3 text-[12px] leading-8 text-muted-foreground">
          Start a task, open a URL or file…
        </div>
      </div>
      <div className="relative">
        <div className={SIDEBAR_SECTION_LABEL}>Work</div>
        <div className={SIDEBAR_LIST}>
          <div className={SIDEBAR_GROUP_LABEL}>Now</div>
          {ROWS.map((row) => (
            <div key={row} className="flex h-7 items-center gap-2 px-1.5 text-[12.5px]">
              <span className="size-1.5 rounded-full bg-amber-400" />
              <span className="truncate text-foreground/85">{row}</span>
            </div>
          ))}
        </div>
        <div className={SIDEBAR_SECTION_LABEL}>Tabs</div>
        <div className={SIDEBAR_LIST}>
          {TABS.map((tab) => (
            <div key={tab} className="flex h-7 items-center gap-2 px-1.5 text-[12.5px]">
              <span className="size-4 rounded border border-border" />
              <span className="truncate text-foreground/85">{tab}</span>
            </div>
          ))}
        </div>
        <div className={SIDEBAR_SECTION_LABEL}>Chats</div>
      </div>
    </div>
  )
}

export const colors = defineFixture({
  width: 900,
  render: () => (
    <div className="flex gap-4 p-4">
      <Panel color="#14b8a6" name="forca" />
      <Panel color="#8b5cf6" name="everseek" />
      <Panel color="#f97316" name="boxador" />
    </div>
  )
})
