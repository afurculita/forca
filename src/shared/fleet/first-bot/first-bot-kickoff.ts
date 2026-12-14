// Forca fork: the first turn of a bot made on the "Meet your first bot" screen. It greets its owner
// and offers three first tasks to pick from, instead of the usual one-line greeting. The screen marks
// the bot with a template id this module owns; the catalog doesn't know it, so nothing else changes.
import { BOT_CREATED_KICKOFF } from '../../bot-created-kickoff'
import { SUPPORTED_UI_LOCALES, type SupportedUiLocale } from '../../i18n/ui-locale'

export const FIRST_BOT_TEMPLATE_ID = 'forca-first-bot'
const LOCALE_SEPARATOR = '@'

function supportedLocale(locale: string | undefined): SupportedUiLocale | null {
  return SUPPORTED_UI_LOCALES.find((supported) => supported === locale) ?? null
}

/** The id the screen sends as `fromTemplate`, with the app's language when it is one Forca has. */
export function firstBotTemplateId(locale?: string): string {
  const supported = supportedLocale(locale)
  return supported
    ? `${FIRST_BOT_TEMPLATE_ID}${LOCALE_SEPARATOR}${supported}`
    : FIRST_BOT_TEMPLATE_ID
}

export function isFirstBotTemplateId(id: string | undefined): boolean {
  return id === FIRST_BOT_TEMPLATE_ID || !!id?.startsWith(FIRST_BOT_TEMPLATE_ID + LOCALE_SEPARATOR)
}

/** "German" for `de`; the bot is told in English which language to write in. */
function languageName(locale: SupportedUiLocale): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) ?? locale
  } catch {
    return locale
  }
}

/** The first turn for a bot marked by the first-bot screen; null for any other bot. */
export function firstBotKickoff(templateId: string | undefined): string | null {
  if (!isFirstBotTemplateId(templateId)) {
    return null
  }
  const locale = supportedLocale(templateId?.slice(FIRST_BOT_TEMPLATE_ID.length + 1))
  const language = locale ? languageName(locale) : null
  return [
    `${BOT_CREATED_KICKOFF} Your owner just made you on Forca's welcome screen: you are their first bot.`,
    'This message is your setup, in place of the usual one-sentence greeting. Run no commands and read no files; a tool that asks your owner a question is fine.',
    [
      '- Say hello in one short line.',
      '- In one more line, say what you can help with, from your purpose.',
      '- Then offer three first tasks that fit your purpose: each a few words (under 40 characters), each something you can start right now with nothing to connect or install.',
      '- If you have a tool that asks your owner a question with answer options, use it once: ask what to start with, give the three tasks as the options, and leave room for their own answer. Otherwise list the three as 1, 2 and 3, and say they can reply with a number or their own idea.',
      language
        ? `- Write all of it in ${language}, the language of your owner's Forca.`
        : "- Write in the language your owner's messages use; until they write, English."
    ].join('\n')
  ].join('\n\n')
}
