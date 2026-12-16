// Forca fork: each topic's icon, so a topic looks the same in its card, its column and search
// results. Icons stay neutral: color on this page means state (waiting, added, removed), never a topic.
import {
  Briefcase,
  Hash,
  Heart,
  Inbox,
  Lightbulb,
  type LucideIcon,
  MessageSquare,
  Scale,
  Shield,
  Sun,
  User,
  Users,
  Wallet,
  Wrench
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  profile: User,
  'working-style': MessageSquare,
  rules: Shield,
  'tools-setup': Wrench,
  career: Briefcase,
  life: Sun,
  health: Heart,
  money: Wallet,
  family: Users,
  unsorted: Inbox,
  conventions: Shield,
  lessons: Lightbulb,
  facts: Hash,
  decisions: Scale
}

export function memoryTopicIcon(id: string): LucideIcon {
  return ICONS[id] ?? Hash
}
