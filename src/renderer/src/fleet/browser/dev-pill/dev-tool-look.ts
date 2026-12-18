// Forca fork (fleet/plans/dev-pill.md, steps 3 and 4): each dev tool's short name and icon, for
// the pill's hover row and the "Dev: …" commands in ⌘K.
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
  ListTree,
  MonitorSmartphone,
  RotateCw,
  Route,
  ScrollText,
  Smartphone,
  Users,
  type LucideIcon
} from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import type { DevToolId } from './dev-tools-model'

export const DEV_TOOL_ICONS: Record<DevToolId, LucideIcon> = {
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
  stable: Link
}

export function devToolName(t: Translate, id: DevToolId): string {
  switch (id) {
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
  }
}
