// Forca fork: a "Clear all" pill under the toast stack once two or more toasts are open, so a burst
// of toasts (only three show at a time) closes in one click.
import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

const SHOW_FROM = 2
// The pill's height plus a gap; the stack moves up by this while the pill shows.
const PILL_SPACE = '2.25rem'
const OPEN_TOAST = '[data-sonner-toast]:not([data-removed="true"])'

function useOpenToastCount(wrapperRef: RefObject<HTMLElement | null>): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) {
      return
    }
    // Counted from the page: sonner's own toast list misses toasts that time out.
    const read = (): void => setCount(wrapper.querySelectorAll(OPEN_TOAST).length)
    read()
    const observer = new MutationObserver(read)
    observer.observe(wrapper, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-removed']
    })
    return () => observer.disconnect()
  }, [wrapperRef])
  return count
}

export function useToastClearAll(
  wrapperRef: RefObject<HTMLElement | null>,
  offset: { bottom: string; left: string }
): { offset: { bottom: string; left: string }; pill: ReactNode } {
  const t = useTranslate()
  const count = useOpenToastCount(wrapperRef)
  if (count < SHOW_FROM) {
    return { offset, pill: null }
  }
  return {
    offset: { ...offset, bottom: `calc(${offset.bottom} + ${PILL_SPACE})` },
    pill: (
      <Button
        variant="secondary"
        size="xs"
        data-toast-clear-all=""
        className="fixed z-[47] shadow-sm"
        style={{ bottom: offset.bottom, left: offset.left }}
        onClick={() => toast.dismiss()}
      >
        {t('fleet.toasts.clearAll', 'Clear all ({{count}})', { count })}
      </Button>
    )
  }
}
