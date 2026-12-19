// Forca fork: who hides read receipts (tracking pictures) in mail (fleet/plans/essential-sites.md,
// step 6, FOR-400). Gmail loads a mail's pictures through its proxy, with the real address after
// "#": the ad blocker's request hook stops a known tracker there before it loads, and the Gmail
// page script names it on the mail. Patterns follow Ugly Email and PixelBlock.
export type GmailTracker = { name: string; pattern: string }

export const GMAIL_TRACKERS: readonly GmailTracker[] = [
  {
    name: 'Mailchimp',
    pattern: 'list-manage\\.com/track/open|mailchimp\\.com/track|mandrillapp\\.com/track/open'
  },
  {
    name: 'HubSpot',
    pattern: 'hubspotemail\\.net|track\\.hubspot\\.com|hubspot\\.com/__ptq|/e2t/o/'
  },
  { name: 'SendGrid', pattern: 'sendgrid\\.net/wf/open|/wf/open\\?' },
  { name: 'Mailtrack', pattern: 'mailtrack\\.io' },
  { name: 'Mixmax', pattern: 'track\\.mixmax\\.com|mixmax\\.com/api/track' },
  { name: 'Yesware', pattern: 't\\.yesware\\.com|yesware\\.com/t/' },
  { name: 'Streak', pattern: 'mailfoogae\\.appspot\\.com' },
  { name: 'Superhuman', pattern: 'r\\.superhuman\\.com' },
  { name: 'Brevo', pattern: 'sendibt\\d?\\.com|sendibm\\d?\\.com|/tr/op/' },
  { name: 'Customer.io', pattern: 'customeriomail\\.com/e/o/' },
  { name: 'Klaviyo', pattern: 'trk\\.klaviyomail\\.com|klaviyo\\.com/open' },
  { name: 'Salesforce', pattern: 'exacttarget\\.com/.*open|/open\\.aspx' },
  { name: 'Marketo', pattern: 'mktdns\\.com|/trk\\?t=' },
  { name: 'Intercom', pattern: 'via\\.intercom\\.io|intercom-mail\\.com/.*open' },
  { name: 'LinkedIn', pattern: 'linkedin\\.com/emimp/' },
  { name: 'Amazon SES', pattern: 'awstrack\\.me/I0/' },
  { name: 'Postmark', pattern: 'pstmrk\\.it/open' }
]

const COMPILED = GMAIL_TRACKERS.map((tracker) => ({
  name: tracker.name,
  test: new RegExp(tracker.pattern, 'i')
}))

/** The tracker behind a Gmail proxy picture address, or null. */
export function gmailProxiedTracker(url: string): string | null {
  const hash = url.indexOf('#')
  if (hash === -1) {
    return null
  }
  let host = ''
  try {
    host = new URL(url.slice(0, hash)).hostname
  } catch {
    return null
  }
  if (!host.endsWith('.googleusercontent.com')) {
    return null
  }
  const real = url.slice(hash + 1)
  return COMPILED.find((tracker) => tracker.test.test(real))?.name ?? null
}
