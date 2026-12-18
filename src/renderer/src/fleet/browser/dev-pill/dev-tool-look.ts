// Forca fork (fleet/plans/dev-pill.md, steps 3 and 4): each dev tool's short name and icon, for
// the pill's hover row and the "Dev: …" commands in ⌘K (which also has the panel, Stop, the
// terminal and the page check).
import {
  AppWindow,
  ArrowRightLeft,
  Cookie,
  Copy,
  Eraser,
  FileSliders,
  FlaskConical,
  Gauge,
  Globe,
  Link,
  ListChecks,
  ListTree,
  MonitorSmartphone,
  RotateCw,
  Route,
  ScrollText,
  Smartphone,
  Square,
  SquareTerminal,
  Users,
  Wrench,
  type LucideIcon
} from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import type { DevCommandId } from './dev-tools-model'

export const DEV_TOOL_ICONS: Record<DevCommandId, LucideIcon> = {
  panel: Wrench,
  restart: RotateCw,
  log: ScrollText,
  sizes: MonitorSmartphone,
  routes: Route,
  requests: ListTree,
  fakes: FlaskConical,
  api: ArrowRightLeft,
  states: Cookie,
  'two-users': Users,
  reset: Eraser,
  lighthouse: Gauge,
  headers: FileSliders,
  phone: Smartphone,
  public: Globe,
  'open-in': AppWindow,
  copy: Copy,
  stable: Link,
  stop: Square,
  terminal: SquareTerminal,
  check: ListChecks
}

export function devToolName(t: Translate, id: DevCommandId): string {
  switch (id) {
    case 'panel':
      return t('fleet.devTools.panel', 'Open dev panel')
    case 'restart':
      return t('fleet.devTools.restart', 'Restart server')
    case 'log':
      return t('fleet.devTools.log', 'Server log')
    case 'sizes':
      return t('fleet.devTools.sizes', 'Screen sizes')
    case 'routes':
      return t('fleet.devTools.routes', 'Go to route')
    case 'requests':
      return t('fleet.devTools.requests', 'Requests')
    case 'fakes':
      return t('fleet.devTools.fakes', 'Fake reply')
    case 'api':
      return t('fleet.devTools.api', 'Switch API')
    case 'states':
      return t('fleet.devTools.states', 'App states')
    case 'two-users':
      return t('fleet.devTools.twoUsers', 'Two users')
    case 'reset':
      return t('fleet.devTools.reset', 'Reset site')
    case 'lighthouse':
      return t('fleet.devTools.lighthouse', 'Lighthouse')
    case 'headers':
      return t('fleet.devTools.headers', 'Extra headers')
    case 'phone':
      return t('fleet.devTools.phone', 'Open on phone')
    case 'public':
      return t('fleet.devTools.public', 'Public link')
    case 'open-in':
      return t('fleet.devTools.openIn', 'Open in another browser')
    case 'copy':
      return t('fleet.devTools.copy', 'Copy address')
    case 'stable':
      return t('fleet.devTools.stable', 'Copy stable address')
    case 'stop':
      return t('fleet.devTools.stop', 'Stop server')
    case 'terminal':
      return t('fleet.devTools.terminal', 'Open server terminal')
    case 'check':
      return t('fleet.devTools.check', 'Check page after agent edits')
  }
}
