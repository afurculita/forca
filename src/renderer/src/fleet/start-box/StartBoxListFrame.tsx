// Forca fork (fleet/plans/start-box-results.md): stands in for the "+" menu's frame when the menu
// body draws into the Start box's sidebar list. It takes the frame's props and draws only the body.
import React from 'react'
import type { NewTabMenuContent } from '@/components/tab-bar/menu-fit/NewTabMenuContent'

export function StartBoxListFrame({
  children
}: React.ComponentProps<typeof NewTabMenuContent>): React.JSX.Element {
  return <>{children}</>
}
