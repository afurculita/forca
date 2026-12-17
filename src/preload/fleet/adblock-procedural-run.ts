// Forca fork: runs uBlock's procedural hiding rules on a page (fleet/plans/adblock.md, LOCAL-338).
// Each rule picks elements step by step (a CSS selector, then "with this text", "its parent"…),
// then hides, removes or restyles them. The page preload runs it again as the page changes.
import {
  adblockPairMatcher,
  adblockTextMatcher,
  type AdblockProceduralRule,
  type AdblockProceduralStep
} from '../../shared/fleet/adblock/adblock-procedural'

/** Marks elements a rule hid; one user stylesheet rule hides them all. */
export const ADBLOCK_HIDE_ATTR = 'forca-adblock-hide'
/** Marks elements a `:style()` rule restyles, by the rule's number. */
export const ADBLOCK_STYLE_ATTR = 'forca-adblock-style'

const UPWARD_MAX = 256

function siblingsAfter(element: Element, onlyNext: boolean): Element[] {
  const found: Element[] = []
  for (let next = element.nextElementSibling; next; next = next.nextElementSibling) {
    found.push(next)
    if (onlyNext) {
      break
    }
  }
  return found
}

/** A CSS step after another step: `> .child`, `+ .next`, `~ .later`, ` .inside`, or a filter. */
function cssAfter(arg: string, elements: Element[]): Element[] {
  const trimmed = arg.trim()
  const combinator = trimmed[0]
  if (combinator === '+' || combinator === '~') {
    const rest = trimmed.slice(1).trim()
    return elements.flatMap((element) =>
      siblingsAfter(element, combinator === '+').filter((sibling) => sibling.matches(rest))
    )
  }
  if (combinator === '>' || /^\s/.test(arg)) {
    return elements.flatMap((element) => [...element.querySelectorAll(`:scope ${trimmed}`)])
  }
  return elements.filter((element) => element.matches(trimmed))
}

function byXpath(arg: string, contexts: Node[], doc: Document): Element[] {
  const found: Element[] = []
  for (const context of contexts) {
    const result = doc.evaluate(arg, context, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null)
    for (let index = 0; index < result.snapshotLength; index += 1) {
      const node = result.snapshotItem(index)
      if (node instanceof Element) {
        found.push(node)
      }
    }
  }
  return found
}

function upward(arg: string, elements: Element[]): Element[] {
  const count = /^\d+$/.test(arg.trim()) ? Number(arg.trim()) : null
  return elements.flatMap((element) => {
    if (count === null) {
      const found = element.parentElement?.closest(arg)
      return found ? [found] : []
    }
    if (count < 1 || count > UPWARD_MAX) {
      return []
    }
    let found: Element | null = element
    for (let step = 0; step < count && found; step += 1) {
      found = found.parentElement
    }
    return found ? [found] : []
  })
}

function byCss(step: AdblockProceduralStep, elements: Element[], view: Window): Element[] {
  const pair = adblockPairMatcher(step.arg, ':')
  if (!pair) {
    return []
  }
  const pseudo =
    step.type === 'matches-css-before'
      ? '::before'
      : step.type === 'matches-css-after'
        ? '::after'
        : null
  const at = step.arg.indexOf(':')
  const property = (at === -1 ? step.arg : step.arg.slice(0, at)).trim()
  if (!property.startsWith('/')) {
    // A named property is read directly; only a /regex/ name looks through them all.
    return elements.filter((element) =>
      pair.value(view.getComputedStyle(element, pseudo).getPropertyValue(property))
    )
  }
  return elements.filter((element) => {
    const style = view.getComputedStyle(element, pseudo)
    for (let index = 0; index < style.length; index += 1) {
      const property = style.item(index)
      if (pair.name(property) && pair.value(style.getPropertyValue(property))) {
        return true
      }
    }
    return false
  })
}

function byAttr(arg: string, elements: Element[]): Element[] {
  const pair = adblockPairMatcher(arg, '=')
  return pair
    ? elements.filter((element) =>
        [...element.attributes].some((attr) => pair.name(attr.name) && pair.value(attr.value))
      )
    : []
}

function applyStep(
  step: AdblockProceduralStep,
  current: Element[] | null,
  doc: Document
): Element[] | null {
  if (step.type === 'matches-path') {
    // A page test: the rule goes on (still from the whole page when it starts with this) or stops.
    const matcher = adblockTextMatcher(step.arg)
    const path = `${doc.location?.pathname ?? ''}${doc.location?.search ?? ''}`
    return matcher?.(path) ? current : []
  }
  if (step.type === 'css-selector') {
    return current === null
      ? [...doc.querySelectorAll(step.arg.trim())]
      : cssAfter(step.arg, current)
  }
  if (step.type === 'xpath') {
    return byXpath(step.arg, current ?? [doc], doc)
  }
  // A rule that starts with a test looks at every element, as uBlock's `*` does.
  const elements = current ?? [...doc.querySelectorAll('*')]
  switch (step.type) {
    case 'has-text': {
      const matcher = adblockTextMatcher(step.arg)
      return matcher ? elements.filter((element) => matcher(element.textContent ?? '')) : []
    }
    case 'min-text-length': {
      const least = Number(step.arg)
      return Number.isFinite(least)
        ? elements.filter((element) => (element.textContent ?? '').length >= least)
        : []
    }
    case 'matches-attr':
      return byAttr(step.arg, elements)
    case 'upward':
      return upward(step.arg, elements)
    default:
      return doc.defaultView ? byCss(step, elements, doc.defaultView) : []
  }
}

/** The elements a rule picks now; none when any step can't run (a bad selector, say). */
export function adblockProceduralMatches(rule: AdblockProceduralRule, doc: Document): Element[] {
  try {
    let current: Element[] | null = null
    for (const step of rule.steps) {
      const next = applyStep(step, current, doc)
      if (next === null) {
        continue
      }
      current = [...new Set(next)]
      if (current.length === 0) {
        return []
      }
    }
    return current ?? []
  } catch {
    return []
  }
}

function removeAttrs(element: Element, arg: string): void {
  const matcher = adblockTextMatcher(arg, true)
  // A copy: removing changes the live list.
  for (const attr of Array.from(element.attributes)) {
    if (matcher?.(attr.name)) {
      element.removeAttribute(attr.name)
    }
  }
}

/**
 * Runs the rules once and returns how many elements they changed. `addCss` adds a user
 * stylesheet rule (the preload's webFrame.insertCSS); it is called once per rule that needs one.
 */
export function createAdblockProceduralRunner(
  rules: AdblockProceduralRule[],
  doc: Document,
  addCss: (css: string) => void
): () => number {
  const styled = new Set<number>()
  let hideAdded = false
  return () => {
    let changed = 0
    rules.forEach((rule, index) => {
      for (const element of adblockProceduralMatches(rule, doc)) {
        const { action } = rule
        if (action.type === 'hide') {
          if (!hideAdded) {
            hideAdded = true
            addCss(`[${ADBLOCK_HIDE_ATTR}]{display:none!important}`)
          }
          if (element.hasAttribute(ADBLOCK_HIDE_ATTR)) {
            continue
          }
          element.setAttribute(ADBLOCK_HIDE_ATTR, '')
        } else if (action.type === 'style') {
          if (!styled.has(index)) {
            styled.add(index)
            addCss(`[${ADBLOCK_STYLE_ATTR}~="${index}"]{${action.arg}}`)
          }
          const marks = (element.getAttribute(ADBLOCK_STYLE_ATTR) ?? '').split(' ').filter(Boolean)
          if (marks.includes(String(index))) {
            continue
          }
          element.setAttribute(ADBLOCK_STYLE_ATTR, [...marks, index].join(' '))
        } else if (action.type === 'remove') {
          element.remove()
        } else if (action.type === 'remove-attr') {
          removeAttrs(element, action.arg)
        } else {
          element.classList.remove(...action.arg.split('|').filter(Boolean))
        }
        changed += 1
      }
    })
    return changed
  }
}
