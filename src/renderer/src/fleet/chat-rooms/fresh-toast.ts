import { toast } from 'sonner'

const lastToast = new Map<string, string | number>()

/**
 * Shows a toast in place of the last one of the same kind: a new one each time, since reusing one
 * id while the last one fades out keeps its buttons moving under the pointer.
 */
export function freshToast(kind: string, show: () => string | number): void {
  const last = lastToast.get(kind)
  if (last !== undefined) {
    toast.dismiss(last)
  }
  lastToast.set(kind, show())
}
