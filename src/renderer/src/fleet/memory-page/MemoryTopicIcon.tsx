// Forca fork: a topic's icon on the Memory page, in the text's own color.
import { createElement } from 'react'
import { memoryTopicIcon } from './memory-page-look'

export function MemoryTopicIcon({
  id,
  className
}: {
  id: string
  className?: string
}): React.JSX.Element {
  return createElement(memoryTopicIcon(id), { className, 'aria-hidden': true })
}
