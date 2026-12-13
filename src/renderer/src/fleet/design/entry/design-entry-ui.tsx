import { PenTool } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { TabBarCreateRowItem } from '@/components/tab-bar/create-menu/tab-bar-create-row-item'
import type { NativeChatVisualOwner } from '@/components/native-chat/media/visuals/native-chat-visual-owner'
import { newDesignInActiveWorkspace, openChatVisualAsDesign } from './design-entry-actions'

/** The + menu's "New Design" row; it travels with New Markdown, like other file types. */
export function fleetDesignCreateMenuRows(iconClass: string): TabBarCreateRowItem[] {
  return [
    {
      id: 'forca:new-design',
      label: 'New Design',
      icon: <PenTool className={iconClass} />,
      run: () => void newDesignInActiveWorkspace()
    }
  ]
}

/** Toolbar button above a chat visual: keep it in the workspace as a design artifact. */
export function OpenChatVisualAsDesignButton({
  owner,
  file,
  title
}: {
  owner: NativeChatVisualOwner
  file: string
  title: string | null
}): React.JSX.Element {
  const label = 'Open as design'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon-xs"
          aria-label={label}
          onClick={() => void openChatVisualAsDesign(owner, file, title)}
        >
          <PenTool />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
