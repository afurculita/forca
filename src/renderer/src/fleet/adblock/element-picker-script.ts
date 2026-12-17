// Forca fork: the "Block an element" picker that runs inside the page (fleet/plans/adblock.md,
// step 5). Hover highlights an element, a click picks it, "Around it" and "Inside" widen or narrow
// the pick, and Block hides it at once and answers with a CSS selector for it. Its UI lives in a
// closed shadow root, so the page's styles and scripts can't reach it.

export type PickerLabels = {
  hint: string
  around: string
  inside: string
  block: string
  cancel: string
  /** "{{count}} elements" */
  count: string
}

export type PickerResult = { selector: string; count: number }

/** Runs in the page. Self-contained: it is sent to the page as text. */
function runPicker(labels: PickerLabels): Promise<PickerResult | null> {
  return new Promise((resolve) => {
    const stable = (name: string): boolean =>
      name.length > 0 && name.length <= 40 && /^[a-zA-Z_][\w-]*$/.test(name) && !/\d{4,}/.test(name)
    const unique = (selector: string): boolean => {
      try {
        return document.querySelectorAll(selector).length === 1
      } catch {
        return false
      }
    }
    const partFor = (element: Element): string => {
      if (element.id && stable(element.id)) {
        return `#${CSS.escape(element.id)}`
      }
      const classes = Array.from(element.classList).filter(stable).slice(0, 2)
      let part = element.localName + classes.map((name) => `.${CSS.escape(name)}`).join('')
      const parent = element.parentElement
      if (classes.length === 0 && parent) {
        const same = Array.from(parent.children).filter(
          (child) => child.localName === element.localName
        )
        if (same.length > 1) {
          part += `:nth-of-type(${same.indexOf(element) + 1})`
        }
      }
      return part
    }
    // Short when it can be: the element's own id or classes, then a path up to an id or to <body>.
    const selectorFor = (element: Element): string => {
      const parts: string[] = []
      let current: Element | null = element
      while (current && current !== document.body && current !== document.documentElement) {
        const part = partFor(current)
        parts.unshift(part)
        const selector = parts.join(' > ')
        if (part.startsWith('#') || (parts.length > 1 && unique(selector))) {
          return selector
        }
        if (parts.length === 1 && part.includes('.') && unique(selector)) {
          return selector
        }
        current = current.parentElement
      }
      return parts.join(' > ')
    }
    const matches = (selector: string): Element[] => {
      try {
        return Array.from(document.querySelectorAll(selector))
      } catch {
        return []
      }
    }

    const host = document.createElement('forca-element-picker')
    host.style.cssText =
      'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;'
    const root = host.attachShadow({ mode: 'closed' })
    root.innerHTML = `<style>
      .box { position: fixed; pointer-events: none; background: rgba(239, 68, 68, 0.16);
        outline: 2px solid rgb(239, 68, 68); border-radius: 3px; }
      .bar { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%);
        pointer-events: auto; display: flex; gap: 6px; align-items: center;
        font: 12px/1.4 -apple-system, system-ui, sans-serif; color: #f9fafb;
        background: rgba(24, 24, 27, 0.94); padding: 8px 10px; border-radius: 10px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28); max-width: min(760px, calc(100vw - 32px)); }
      .what { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 340px;
        font-family: ui-monospace, Menlo, monospace; opacity: 0.85; }
      button { all: unset; cursor: pointer; padding: 3px 9px; border-radius: 6px;
        background: rgba(255, 255, 255, 0.12); white-space: nowrap; }
      button:hover { background: rgba(255, 255, 255, 0.2); }
      button[disabled] { opacity: 0.35; cursor: default; }
      .block { background: rgb(220, 38, 38); }
      .block:hover { background: rgb(239, 68, 68); }
    </style><div class="box" hidden></div><div class="bar">
      <span class="what"></span>
      <button data-act="around" disabled></button><button data-act="inside" disabled></button>
      <button data-act="block" class="block" disabled></button><button data-act="cancel"></button>
    </div>`
    const box = root.querySelector<HTMLElement>('.box')!
    const what = root.querySelector<HTMLElement>('.what')!
    const button = (act: string): HTMLButtonElement =>
      root.querySelector<HTMLButtonElement>(`[data-act="${act}"]`)!
    button('around').textContent = labels.around
    button('inside').textContent = labels.inside
    button('block').textContent = labels.block
    button('cancel').textContent = labels.cancel
    what.textContent = labels.hint
    document.documentElement.append(host)

    let hovered: Element | null = null
    let picked: Element | null = null
    const narrower: Element[] = []

    const outline = (element: Element | null): void => {
      if (!element) {
        box.hidden = true
        return
      }
      const rect = element.getBoundingClientRect()
      Object.assign(box.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`
      })
      box.hidden = false
    }
    const showPick = (): void => {
      if (!picked) {
        return
      }
      const selector = selectorFor(picked)
      const count = matches(selector).length
      what.textContent =
        count > 1 ? `${selector} · ${labels.count.replace('{{count}}', String(count))}` : selector
      what.title = selector
      outline(picked)
      const parent = picked.parentElement
      button('around').disabled =
        !parent || parent === document.body || parent === document.documentElement
      button('inside').disabled = narrower.length === 0
      button('block').disabled = false
    }
    const fromPage = (event: Event): boolean => !event.composedPath().includes(host)
    const onMove = (event: MouseEvent): void => {
      if (picked) {
        return
      }
      const target = document.elementFromPoint(event.clientX, event.clientY)
      hovered = target && target !== host ? target : null
      outline(hovered)
    }
    // The page never sees the clicks that pick, so links don't open and menus don't toggle.
    const swallow = (event: Event): void => {
      if (fromPage(event)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }
    const onClick = (event: MouseEvent): void => {
      if (!fromPage(event)) {
        return
      }
      swallow(event)
      const target = document.elementFromPoint(event.clientX, event.clientY) ?? hovered
      if (target && target !== host && target !== document.documentElement) {
        picked = target
        narrower.length = 0
        showPick()
      }
    }
    const finish = (result: PickerResult | null): void => {
      document.removeEventListener('mousemove', onMove, true)
      document.removeEventListener('click', onClick, true)
      for (const type of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick']) {
        document.removeEventListener(type, swallow, true)
      }
      document.removeEventListener('keydown', onKey, true)
      host.remove()
      resolve(result)
    }
    const act = (name: string | undefined): void => {
      if (name === 'cancel') {
        finish(null)
      } else if (name === 'around' && picked && !button('around').disabled) {
        narrower.push(picked)
        picked = picked.parentElement ?? picked
        showPick()
      } else if (name === 'inside' && narrower.length > 0) {
        picked = narrower.pop() ?? picked
        showPick()
      } else if (name === 'block' && picked) {
        const selector = selectorFor(picked)
        const found = matches(selector)
        // Hidden now; the saved rule hides it on every later visit.
        for (const element of found) {
          ;(element as HTMLElement).style?.setProperty('display', 'none', 'important')
        }
        finish({ selector, count: found.length })
      }
    }
    // Keys: Esc cancels, ↑ widens (Around it), ↓ narrows (Inside), Enter blocks.
    const KEYS: Record<string, string> = {
      Escape: 'cancel',
      ArrowUp: 'around',
      ArrowDown: 'inside',
      Enter: 'block'
    }
    const onKey = (event: KeyboardEvent): void => {
      const name = KEYS[event.key]
      if (name) {
        event.preventDefault()
        event.stopImmediatePropagation()
        act(name)
      }
    }
    root.addEventListener('click', (event) => {
      act((event.target as HTMLElement).closest('button')?.dataset.act)
    })
    document.addEventListener('mousemove', onMove, true)
    document.addEventListener('click', onClick, true)
    for (const type of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick']) {
      document.addEventListener(type, swallow, true)
    }
    document.addEventListener('keydown', onKey, true)
  })
}

/** The picker as a script for `webview.executeJavaScript`. */
export function elementPickerScript(labels: PickerLabels): string {
  return `(${runPicker.toString()})(${JSON.stringify(labels)})`
}
