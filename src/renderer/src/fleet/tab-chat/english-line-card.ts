// Forca fork: the small card the English line shows just above the shell prompt, and the
// "English" mark at the end of a line that will be read as English (fleet/plans/tab-chat.md,
// step 4). Plain DOM inside the xterm element, so it goes away with the terminal.
import type { Terminal } from '@xterm/xterm'
import { translate } from '@/i18n/i18n'

export type EnglishLineView =
  | { kind: 'idle' }
  | { kind: 'thinking' }
  | { kind: 'command'; explain: string; risky: boolean; armed: boolean }
  | { kind: 'task'; summary: string }
  | { kind: 'failed'; message: string }

const CARD_CLASS =
  'pointer-events-auto absolute z-20 flex max-w-[min(560px,calc(100%-16px))] flex-col gap-1 rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md'
const BADGE_CLASS =
  'pointer-events-none absolute z-20 rounded-full border bg-popover px-1.5 text-[10px] leading-4 text-muted-foreground'
const HINT_CLASS = 'text-[11px] text-muted-foreground'

type RowBox = { top: number; height: number; left: number; cursorLeft: number; maxLeft: number }

/** Where the cursor row sits inside the xterm element, in pixels. */
function cursorRowBox(terminal: Terminal, host: HTMLElement): RowBox | null {
  const screen = host.querySelector('.xterm-screen')
  if (!screen || terminal.rows === 0) {
    return null
  }
  const hostRect = host.getBoundingClientRect()
  const screenRect = screen.getBoundingClientRect()
  const height = screenRect.height / terminal.rows
  return {
    top: screenRect.top - hostRect.top + terminal.buffer.active.cursorY * height,
    height,
    left: screenRect.left - hostRect.left,
    // Two cells after the cursor, kept inside the terminal.
    cursorLeft:
      screenRect.left -
      hostRect.left +
      (terminal.buffer.active.cursorX + 2) * (screenRect.width / Math.max(1, terminal.cols)),
    maxLeft: screenRect.right - hostRect.left
  }
}

function line(text: string, className = ''): HTMLDivElement {
  const element = document.createElement('div')
  element.className = className
  element.textContent = text
  return element
}

export type EnglishLineCardActions = { commandOnly: () => void; handToAgent: () => void }

function actionButton(label: string, onClick: () => void, primary: boolean): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = primary
    ? 'rounded border border-transparent bg-primary px-1.5 py-0.5 text-[11px] text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
    : 'rounded border px-1.5 py-0.5 text-[11px] hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
  button.textContent = label
  button.onclick = () => onClick()
  return button
}

export type EnglishLineCard = {
  show(view: EnglishLineView, actions: EnglishLineCardActions): void
  showBadge(visible: boolean): void
}

export function createEnglishLineCard(terminal: Terminal): EnglishLineCard {
  let card: HTMLDivElement | null = null
  let badge: HTMLDivElement | null = null

  const host = (): HTMLElement | null => terminal.element ?? null

  const place = (element: HTMLElement, above: boolean): void => {
    const target = host()
    const box = target ? cursorRowBox(terminal, target) : null
    if (!target || !box) {
      return
    }
    if (element.parentElement !== target) {
      target.append(element)
    }
    if (!above) {
      element.style.top = `${box.top + (box.height - element.offsetHeight) / 2}px`
      element.style.left = `${Math.min(box.cursorLeft, box.maxLeft - element.offsetWidth - 8)}px`
      return
    }
    element.style.left = `${box.left + 8}px`
    // Above the prompt when there is room, else just under it.
    const top =
      box.top > element.offsetHeight + 8
        ? box.top - element.offsetHeight - 4
        : box.top + box.height + 4
    element.style.top = `${top}px`
  }

  return {
    show(view, actions) {
      if (view.kind === 'idle') {
        card?.remove()
        card = null
        return
      }
      card ??= document.createElement('div')
      card.className = CARD_CLASS
      card.dataset.testid = 'english-line-card'
      card.dataset.state = view.kind
      // Keep xterm from starting a selection under the card.
      card.onmousedown = (event) => event.stopPropagation()
      card.replaceChildren()
      if (view.kind === 'thinking') {
        card.append(
          line(`✦ ${translate('fleet.tabChat.english.thinking', 'Turning this into a command…')}`)
        )
      } else if (view.kind === 'command') {
        if (view.explain) {
          card.append(line(view.explain))
        }
        if (view.risky) {
          card.classList.add('border-amber-500/60')
          card.append(
            line(
              view.armed
                ? translate('fleet.tabChat.english.armed', 'Press ↵ again to run · esc clear')
                : translate(
                    'fleet.tabChat.english.risky',
                    'Careful: this can delete or change things. Press ↵ twice to run.'
                  ),
              'text-[11px] text-amber-600 dark:text-amber-400'
            )
          )
        } else {
          card.append(line(translate('fleet.tabChat.english.run', '↵ run · esc clear'), HINT_CLASS))
        }
      } else if (view.kind === 'task') {
        card.append(
          line(translate('fleet.tabChat.english.task', 'This needs several steps.'), 'font-medium'),
          line(view.summary)
        )
        const buttons = document.createElement('div')
        buttons.className = 'flex flex-wrap gap-1.5'
        buttons.append(
          actionButton(
            translate('fleet.tabChat.english.handToAgent', 'Hand to agent'),
            actions.handToAgent,
            true
          ),
          actionButton(
            translate('fleet.tabChat.english.commandOnly', 'Just give me a command'),
            actions.commandOnly,
            false
          )
        )
        card.append(
          buttons,
          line(translate('fleet.tabChat.english.close', 'esc close'), HINT_CLASS)
        )
      } else {
        card.append(
          line(view.message),
          line(translate('fleet.tabChat.english.close', 'esc close'), HINT_CLASS)
        )
      }
      place(card, true)
    },
    showBadge(visible) {
      if (!visible) {
        badge?.remove()
        badge = null
        return
      }
      if (!badge) {
        badge = line(`✦ ${translate('fleet.tabChat.english.badge', 'English')}`, BADGE_CLASS)
        badge.dataset.testid = 'english-line-badge'
      }
      place(badge, false)
    }
  }
}
