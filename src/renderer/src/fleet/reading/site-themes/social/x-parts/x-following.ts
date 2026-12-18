// Forca fork: Following that stays (fleet/plans/essential-sites.md, "X reading tools", FOR-457).
// The engine opens home on Following once per visit; this part also switches back when X itself
// moves home to For you (no pointer press on For you and no key on the tabs within a second), and
// sorts Following by newest first.
//
// Both follow Control Panel for Twitter (insin/control-panel-for-twitter, v5, script.js):
// `defaultToFollowing` clicks Following when For you is selected but the person did not pick it
// (`wasForYouTabSelected`), and `defaultFollowingToRecent` flips `enableRanking: true` to false in
// the variables of X's HomeLatestTimeline requests (`forceRecentFollowing`, `patchFollowingUrl`,
// `patchFollowingBody`), through wrapped `XMLHttpRequest` and `fetch`. CPFT can also pick "Recent"
// in X's own Following menu, but only once the person opens that menu; doing it ourselves means
// opening X's menu on screen. Changing one flag in one request type shows nothing and touches no
// control, so that is what this does. It stops once the person picks a sort in X's menu, and undo
// puts the page's own `fetch` and `XMLHttpRequest` back. A page script runs after load, so the very
// first Following page of a fresh load can still come ranked; later loads and pages come newest
// first. Goes to the page as source text: self-contained, no imports or outside names.
import type { SocialKit } from '../social-types'

type FollowingWindow = Window & {
  /** The home tab seen on the last look: 'following', 'for-you' or 'other'. */
  __forcaXTab?: string
  /** When the person last pressed For you or a key on the tabs. */
  __forcaXTabPress?: number
  /** The person picked a sort in X's Following menu: leave it. */
  __forcaXUserSorted?: boolean
}

export function xFollowing(doc: Document, kit: SocialKit): void {
  const win: FollowingWindow | null = doc.defaultView
  if (!win || !kit.options.tools.followingFirst) {
    return
  }
  const forYouSelector =
    '[role="tab"][data-pinned-timeline="for-you"], nav div[role="tablist"] > div:first-child > [role="tab"]'
  kit.once('x-following', () => {
    kit.listen(doc, 'pointerdown', (event) => {
      if (event.target instanceof Element && event.target.closest(forYouSelector)) {
        win.__forcaXTabPress = Date.now()
      }
    })
    kit.listen(doc, 'keydown', (event) => {
      if (event.target instanceof Element && event.target.closest('[role="tab"]')) {
        win.__forcaXTabPress = Date.now()
      }
    })
    kit.listen(doc, 'click', (event) => {
      if (event.target instanceof Element && event.target.closest('[role="menuitemradio"]')) {
        win.__forcaXUserSorted = true
      }
    })

    // Newest first: enableRanking false on HomeLatestTimeline (CPFT `forceRecentFollowing`).
    const isFollowingRequest = (url: string): boolean => {
      try {
        const request = new URL(url, win.location.origin)
        return (
          ['x.com', 'twitter.com', 'api.x.com', 'api.twitter.com'].includes(request.hostname) &&
          /^\/(?:i\/api\/)?graphql\/[^/]+\/HomeLatestTimeline(?:Query)?$/.test(request.pathname)
        )
      } catch {
        return false
      }
    }
    const recent = (variables: unknown): boolean => {
      if (typeof variables !== 'object' || variables === null) {
        return false
      }
      if (Reflect.get(variables, 'enableRanking') !== true) {
        return false
      }
      Reflect.set(variables, 'enableRanking', false)
      return true
    }
    let active = true
    const forcing = (): boolean => active && !win.__forcaXUserSorted
    const patchUrl = (url: string): string => {
      if (!forcing() || !isFollowingRequest(url)) {
        return url
      }
      try {
        const request = new URL(url, win.location.origin)
        const variables: unknown = JSON.parse(request.searchParams.get('variables') ?? '')
        if (!recent(variables)) {
          return url
        }
        request.searchParams.set('variables', JSON.stringify(variables))
        return request.href
      } catch {
        return url
      }
    }
    const patchBody = (body: string): string => {
      try {
        const data: unknown = JSON.parse(body)
        const variables: unknown =
          typeof data === 'object' && data !== null ? Reflect.get(data, 'variables') : null
        return recent(variables) ? JSON.stringify(data) : body
      } catch {
        return body
      }
    }

    const proto = typeof XMLHttpRequest === 'undefined' ? null : XMLHttpRequest.prototype
    const realOpen = proto?.open
    const realSend = proto?.send
    const posts = new WeakSet<XMLHttpRequest>()
    const open = function (this: XMLHttpRequest, ...args: unknown[]): void {
      const method = String(args[0]).toUpperCase()
      const url = String(args[1])
      if (method === 'GET') {
        args[1] = patchUrl(url)
      } else if (method === 'POST' && isFollowingRequest(url)) {
        posts.add(this)
      }
      if (realOpen) {
        Reflect.apply(realOpen, this, args)
      }
    }
    const send = function (this: XMLHttpRequest, ...args: unknown[]): void {
      const body = args[0]
      if (posts.has(this) && typeof body === 'string' && forcing()) {
        args[0] = patchBody(body)
      }
      if (realSend) {
        Reflect.apply(realSend, this, args)
      }
    }
    if (proto && realOpen && realSend) {
      Reflect.set(proto, 'open', open)
      Reflect.set(proto, 'send', send)
    }
    const realFetch = win.fetch
    const fetchNewest = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const request = input instanceof Request ? input : null
      const url = request ? request.url : String(input)
      const method = String(init?.method ?? request?.method ?? 'GET').toUpperCase()
      if (method === 'GET') {
        const patched = patchUrl(url)
        if (patched !== url) {
          return realFetch.call(win, request ? new Request(patched, request) : patched, init)
        }
      } else if (
        method === 'POST' &&
        typeof init?.body === 'string' &&
        forcing() &&
        isFollowingRequest(url)
      ) {
        return realFetch.call(win, input, { ...init, body: patchBody(init.body) })
      }
      return realFetch.call(win, input, init)
    }
    if (typeof realFetch === 'function') {
      win.fetch = fetchNewest
    }
    kit.onUndo(() => {
      // Put back the page's own functions; if something wrapped ours since, ours just passes on.
      active = false
      if (proto && proto.open === open && proto.send === send) {
        Reflect.set(proto, 'open', realOpen)
        Reflect.set(proto, 'send', realSend)
      }
      if (win.fetch === fetchNewest) {
        win.fetch = realFetch
      }
    })
  })

  if (win.location.pathname !== '/home') {
    win.__forcaXTab = undefined
    return
  }
  const isOn = (tab: Element | null): boolean =>
    tab?.getAttribute('aria-selected') === 'true' || tab?.getAttribute('data-state') === 'active'
  const following =
    doc.querySelector('[role="tab"][data-pinned-timeline="following"]') ??
    doc.querySelector('nav div[role="tablist"] > div:nth-child(2) > [role="tab"]')
  const forYou =
    doc.querySelector('[role="tab"][data-pinned-timeline="for-you"]') ??
    doc.querySelector('nav div[role="tablist"] > div:first-child > [role="tab"]')
  const now = isOn(following) ? 'following' : isOn(forYou) ? 'for-you' : 'other'
  const was = win.__forcaXTab
  win.__forcaXTab = now
  // X moved home to For you by itself: back to Following (CPFT `defaultToFollowing`).
  if (
    was === 'following' &&
    now === 'for-you' &&
    Date.now() - (win.__forcaXTabPress ?? 0) > 1000 &&
    following instanceof HTMLElement
  ) {
    following.click()
    win.__forcaXTab = 'following'
  }
}
