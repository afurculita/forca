// Forca fork: languages the video panel translates transcripts into (fleet/plans/youtube.md,
// step 5). The menu shows each in its own name; the model is told the English one. The summary and
// "What viewers say" are written in the app's language.
import { getIntlLocale } from '@/i18n/i18n'

export type VideoLanguage = { code: string; english: string; native: string }

export const VIDEO_LANGUAGES: readonly VideoLanguage[] = [
  { code: 'en', english: 'English', native: 'English' },
  { code: 'ro', english: 'Romanian', native: 'Română' },
  { code: 'es', english: 'Spanish', native: 'Español' },
  { code: 'fr', english: 'French', native: 'Français' },
  { code: 'de', english: 'German', native: 'Deutsch' },
  { code: 'it', english: 'Italian', native: 'Italiano' },
  { code: 'pt', english: 'Portuguese', native: 'Português' },
  { code: 'nl', english: 'Dutch', native: 'Nederlands' },
  { code: 'pl', english: 'Polish', native: 'Polski' },
  { code: 'uk', english: 'Ukrainian', native: 'Українська' },
  { code: 'ru', english: 'Russian', native: 'Русский' },
  { code: 'tr', english: 'Turkish', native: 'Türkçe' },
  { code: 'ar', english: 'Arabic', native: 'العربية' },
  { code: 'hi', english: 'Hindi', native: 'हिन्दी' },
  { code: 'ja', english: 'Japanese', native: '日本語' },
  { code: 'ko', english: 'Korean', native: '한국어' },
  { code: 'zh', english: 'Chinese (Simplified)', native: '简体中文' }
]

export function videoLanguage(code: string | null): VideoLanguage | null {
  return VIDEO_LANGUAGES.find((language) => language.code === code) ?? null
}

/** The app's language as an English name ("Romanian"), for prompts. English when unknown. */
export function appLanguageName(): string {
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(getIntlLocale())
    return name && name.length <= 40 ? name : 'English'
  } catch {
    return 'English'
  }
}
