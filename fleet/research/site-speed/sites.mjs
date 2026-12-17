// Forca fork: the essential sites measured by run.mjs (fleet/plans/essential-sites.md, step 1, LOCAL-395).
// Signed-out pages: both browsers start with no cookies, so Gmail, Facebook, Instagram and X show
// their sign-in or landing page. forca-live.mjs measures signed-in pages in the running Forca.

export const SITES = [
  { key: 'google', url: 'https://www.google.com/search?q=web+browser' },
  { key: 'youtube', url: 'https://www.youtube.com/' },
  { key: 'youtube-watch', url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' },
  { key: 'wikipedia', url: 'https://en.wikipedia.org/wiki/Web_browser' },
  { key: 'gmail', url: 'https://mail.google.com/mail/' },
  { key: 'facebook', url: 'https://www.facebook.com/' },
  { key: 'instagram', url: 'https://www.instagram.com/' },
  { key: 'x', url: 'https://x.com/' },
  { key: 'reddit', url: 'https://www.reddit.com/r/programming/' },
  { key: 'github', url: 'https://github.com/electron/electron' }
]

// Google and YouTube show a consent page to a new EU browser. This cookie answers "reject all",
// so both browsers measure the real page.
export const CONSENT_COOKIES = [
  { url: 'https://www.google.com', domain: '.google.com', name: 'SOCS', value: 'CAI' },
  { url: 'https://www.youtube.com', domain: '.youtube.com', name: 'SOCS', value: 'CAI' }
]

// Runs inside the page. Times are in ms from the start of the navigation.
export const METRICS_JS = `(async () => {
  const nav = performance.getEntriesByType('navigation')[0] || {}
  const paint = performance.getEntriesByName('first-contentful-paint')[0]
  let lcp = null
  try {
    lcp = await new Promise((resolve) => {
      let last = null
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) last = e.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      setTimeout(() => resolve(last), 50)
    })
  } catch {}
  const res = performance.getEntriesByType('resource')
  const bytes = res.reduce((s, r) => s + (r.transferSize || 0), 0) + (nav.transferSize || 0)
  return {
    url: location.href,
    ttfb: nav.responseStart ?? null,
    fcp: paint ? paint.startTime : null,
    lcp,
    dcl: nav.domContentLoadedEventEnd ?? null,
    load: nav.loadEventEnd ?? null,
    requests: res.length,
    kb: Math.round(bytes / 1024),
    protocol: nav.nextHopProtocol ?? null
  }
})()`
