// Forca fork: starter ideas on the first-bot screen. A card only fills in the name, purpose and
// look; everything stays editable. None needs a connected app, so the bot can start right away.
import type { BotMascotId } from '../../../../shared/bot-avatar'

export type FirstBotStarter = {
  id: string
  group: 'everyday' | 'work'
  name: string
  /** One sentence: what the bot is for. It becomes the first line of the bot's SOUL.md. */
  purpose: string
  mascot: BotMascotId
  color: string
}

export const FIRST_BOT_STARTERS: readonly FirstBotStarter[] = [
  {
    id: 'inbox-helper',
    group: 'everyday',
    name: 'Inbox Helper',
    purpose:
      'Sorts what lands in my inbox, drafts the replies I owe, and reminds me what is waiting on me.',
    mascot: 'E1',
    color: '#b3dbf4'
  },
  {
    id: 'trip-planner',
    group: 'everyday',
    name: 'Trip Planner',
    purpose: 'Plans my trips: routes, places to stay, day-by-day ideas, and a packing list.',
    mascot: 'G1',
    color: '#c5dfb5'
  },
  {
    id: 'personal-organizer',
    group: 'everyday',
    name: 'Personal Organizer',
    purpose:
      'Keeps my to-dos, errands and plans in one tidy list and helps me pick what to do next.',
    mascot: 'M1',
    color: '#f6e3a1'
  },
  {
    id: 'writing-partner',
    group: 'everyday',
    name: 'Writing Partner',
    purpose: 'Helps me write and edit emails, posts and documents in my own voice.',
    mascot: 'J1',
    color: '#f4c4cf'
  },
  {
    id: 'learning-coach',
    group: 'everyday',
    name: 'Learning Coach',
    purpose: 'Explains new topics in plain words, quizzes me, and keeps a study plan going.',
    mascot: 'O1',
    color: '#c9b8e8'
  },
  {
    id: 'code-reviewer',
    group: 'work',
    name: 'Code Reviewer',
    purpose:
      'Reviews my code changes for bugs, risky edits and missing tests, and explains each finding simply.',
    mascot: 'A1',
    color: '#b5e3d8'
  },
  {
    id: 'release-notes',
    group: 'work',
    name: 'Release Notes',
    purpose: 'Turns my recent changes into clear release notes that users can read.',
    mascot: 'D1',
    color: '#f8cfa8'
  }
]

/** The fields a starter fills in on the screen. */
export type FirstBotDraft = {
  name: string
  purpose: string
  mascot: BotMascotId | null
  color: string | null
  starterId: string | null
}

/** A name that lets Create work in one click, before the user picks a starter. */
export const FIRST_BOT_DEFAULT_NAME = 'Sidekick'

export const EMPTY_FIRST_BOT_DRAFT: FirstBotDraft = {
  name: FIRST_BOT_DEFAULT_NAME,
  purpose: '',
  mascot: null,
  color: null,
  starterId: null
}

export function starterDraft(starter: FirstBotStarter): FirstBotDraft {
  return {
    name: starter.name,
    purpose: starter.purpose,
    mascot: starter.mascot,
    color: starter.color,
    starterId: starter.id
  }
}

/** The starter the fields still match, so a card stays picked only until the user edits it away. */
export function matchingStarterId(draft: FirstBotDraft): string | null {
  const starter = FIRST_BOT_STARTERS.find((entry) => entry.id === draft.starterId)
  return starter && starter.name === draft.name.trim() && starter.purpose === draft.purpose.trim()
    ? starter.id
    : null
}
