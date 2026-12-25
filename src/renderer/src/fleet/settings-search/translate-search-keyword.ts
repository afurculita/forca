import { searchKeywords } from '@/components/settings/search/settings-search-keywords'

/** One keyword, localized and in English: the (key, fallback) form upstream dropped (#80113). */
export function translateSearchKeyword(key: string, fallback: string): string[] {
  return searchKeywords([[key, fallback]])
}
