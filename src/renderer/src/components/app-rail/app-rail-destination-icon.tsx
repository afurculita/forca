// Forca fork: the rail pages' icons, moved out of AppRail.tsx to make room for the Memory page.
// The list rows' icons, so the rail reads the same.
import {
  Blocks,
  BookOpen,
  Brain,
  CalendarClock,
  Files,
  Headphones,
  List,
  Smartphone,
  Target
} from 'lucide-react'
import type { AppRailDestinationId } from './app-rail-layout'

export function appRailDestinationIcon(
  id: AppRailDestinationId,
  size: number,
  strokeWidth?: number,
  className?: string
): React.ReactNode {
  const props = { size, strokeWidth, className, 'aria-hidden': true }
  switch (id) {
    case 'tasks':
      return <List {...props} />
    case 'memory':
      return <Brain {...props} />
    case 'calls':
      return <Headphones {...props} />
    case 'focus':
      return <Target {...props} />
    case 'automations':
      return <CalendarClock {...props} />
    case 'artifacts':
      return <Files {...props} />
    case 'skills':
      return <BookOpen {...props} />
    case 'plugins':
      return <Blocks {...props} />
    case 'mobile':
      return <Smartphone {...props} />
  }
}
