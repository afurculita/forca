import React, { useState } from 'react'
import { WandSparkles } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { FindIconsDialog } from './FindIconsDialog'

/**
 * Forca fork: "Find icons" opens the icon review for projects without an icon. Self-contained, so
 * any surface (Settings › Spaces, the All spaces sheet) adds it with one line.
 */
export function FindIconsButton({
  variant = 'outline',
  size = 'sm',
  className
}: {
  variant?: React.ComponentProps<typeof Button>['variant']
  size?: React.ComponentProps<typeof Button>['size']
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
        data-forca-find-icons-button
      >
        <WandSparkles />
        {t('fleet.spaces.icons.button', 'Find icons')}
      </Button>
      <FindIconsDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
