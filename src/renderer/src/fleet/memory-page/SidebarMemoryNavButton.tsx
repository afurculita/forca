// Forca fork: "Memory" in the sidebar, under Tasks, while shared memory is on and the rail is off.
import { Brain } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { selectAppRailVisible } from '@/components/app-rail/app-rail-layout'
import { SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from '@/components/sidebar/chrome/sidebar-nav-controls'
import { openMemoryPage } from './memory-page-open'

export function SidebarMemoryNavButton(): React.JSX.Element | null {
  const t = useTranslate()
  const on = useAppStoreKey('settings', (settings) => settings?.experimentalSharedMemory === true)
  const active = useAppStoreKey('activeView') === 'memory'
  // With the rail on, Memory is a rail button, as Tasks and Skills are.
  const railShown = useAppStoreFields(['settings', 'appRailIntroStage'], selectAppRailVisible)
  if (!on || railShown) {
    return null
  }
  return (
    <button
      type="button"
      onClick={() => openMemoryPage()}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium tracking-tight transition-colors',
        active
          ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground'
          : 'text-worktree-sidebar-foreground/60 hover:bg-worktree-sidebar-foreground/8'
      )}
    >
      <Brain
        className={cn('size-4 shrink-0', !active && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)}
        strokeWidth={active ? 2.25 : 1.75}
      />
      <span className="flex-1">{t('fleet.memoryPage.title', 'Memory')}</span>
    </button>
  )
}
