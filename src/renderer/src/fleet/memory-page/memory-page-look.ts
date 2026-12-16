// Forca fork: how the Memory page draws topics and kinds: an icon and a tone each, so the
// same topic looks the same in its card, its panel and search results.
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
import type { BotMemoryKind } from '../../../../shared/bot-memory-line-kinds'

type Tone = 1 | 2 | 3 | 4 | 5
export type MemoryTopicLook = { icon: LucideIcon; tone: Tone | null }

const TOPICS: Record<string, MemoryTopicLook> = {
  profile: { icon: User, tone: 1 },
  'working-style': { icon: MessageSquare, tone: 2 },
  rules: { icon: Shield, tone: 5 },
  'tools-setup': { icon: Wrench, tone: 3 },
  career: { icon: Briefcase, tone: 4 },
  life: { icon: Sun, tone: 2 },
  health: { icon: Heart, tone: 5 },
  money: { icon: Wallet, tone: 3 },
  family: { icon: Users, tone: 4 },
  unsorted: { icon: Inbox, tone: null },
  conventions: { icon: Shield, tone: 5 },
  lessons: { icon: Lightbulb, tone: 3 },
  facts: { icon: Hash, tone: null },
  decisions: { icon: Scale, tone: 2 }
}

export function memoryTopicLook(id: string): MemoryTopicLook {
  return TOPICS[id] ?? { icon: Hash, tone: 1 }
}

// The theme's accent colors of distinct hue (its chart colors are shades of one): blue, green,
// amber, violet, red.
const INKS: Record<Tone, string> = {
  1: 'var(--callout-note)',
  2: 'var(--status-success)',
  3: 'var(--status-warning)',
  4: 'var(--callout-important)',
  5: 'var(--destructive)'
}

export function memoryInk(tone: Tone): string {
  return INKS[tone]
}

/** A soft tinted surface with the tone's ink, or the muted look for no tone. */
export function memoryToneStyle(tone: Tone | null): React.CSSProperties {
  return tone
    ? { background: `color-mix(in srgb, ${INKS[tone]} 16%, transparent)`, color: INKS[tone] }
    : { background: 'var(--muted)', color: 'var(--muted-foreground)' }
}

const KIND_TONE: Record<BotMemoryKind, Tone | null> = {
  rule: 5,
  preference: 1,
  decision: 2,
  lesson: 3,
  fact: null
}

export function memoryKindTone(kind: BotMemoryKind | null): Tone | null {
  return kind ? KIND_TONE[kind] : null
}
