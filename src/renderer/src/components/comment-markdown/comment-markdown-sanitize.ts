import { defaultUrlTransform, type Options as MarkdownOptions } from 'react-markdown'
import { jiraImageReference } from '../../../../shared/jira/jira-attachment-image'
// Forca fork: keep forca:// links (FOR-426).
import { keepsForcaHref } from '@/fleet/forca-url/links/forca-markdown-link'

export function isTrustedCompactImageSrc(src: string | undefined): src is string {
  if (!src) {
    return false
  }
  const normalized = src.trim().toLowerCase()
  return (
    jiraImageReference(src) !== null ||
    normalized.startsWith('blob:') ||
    /^data:image\/(?:png|jpe?g|gif|webp);base64,/.test(normalized)
  )
}

type UrlTransform = NonNullable<MarkdownOptions['urlTransform']>

export const commentMarkdownUrlTransform: UrlTransform = (value, key, node) => {
  if (key === 'src' && node?.tagName === 'img' && isTrustedCompactImageSrc(value)) {
    return value
  }
  // Forca fork: a forca:// link that names a place stays a link (FOR-426).
  if (key === 'href' && keepsForcaHref(value)) {
    return value
  }
  return defaultUrlTransform(value)
}
