import type { BrowserLoadFailureKind } from '../../../../../shared/browser/navigation/browser-load-failure'

// Forca fork: playful lines for the browser error page. English only, like the rest of the fork's fun copy.
const QUIPS: Record<BrowserLoadFailureKind, string[]> = {
  dns: [
    'DNS looked everywhere. Even under the couch cushions.',
    'This address is on no map. Not even the treasure kind.',
    'The phone book of the internet has no page for this name.',
    'Somewhere, a DNS server is shrugging very hard.',
    'Maybe the site exists in a parallel universe. Ours says no.'
  ],
  refused: [
    'The server saw us coming and locked the door.',
    'Knock knock. Nobody home, and they are not pretending.',
    'Connection refused. It is not you, it is the server. Probably.',
    'The port said "new phone, who dis?"'
  ],
  'not-running': [
    'Your dev server is taking a nap. Wake it up?',
    'Nothing listens on this port. It is very quiet in here.',
    'The server has left the building. Or never came in.',
    'npm run dev, the ancient spell, has not been cast yet.'
  ],
  offline: [
    'The internet left. It did not say where.',
    'You are offline. Great time to stretch, or play a game below.',
    'All the tubes are empty. Check the Wi-Fi.',
    'Your packets are packed but have nowhere to go.'
  ],
  timeout: [
    'The server is thinking really, really hard.',
    'We waited. And waited. Then we stopped waiting.',
    'This site moves at the speed of a sleepy snail.',
    'Still loading… just kidding, it gave up.'
  ],
  reset: [
    'The connection hung up mid-sentence. Rude.',
    'Someone tripped over the internet cable.',
    'The line went dead. Try again, it might pick up.'
  ],
  'route-down': [
    'The SSH tunnel caved in. Nobody was hurt.',
    'Your remote host is out of reach. Like a cat on a shelf.'
  ],
  blocked: [
    'An extension stepped in front of this page like a bouncer.',
    'Blocked. Your ad blocker takes its job very seriously.'
  ],
  other: [
    'Something broke. The internet is held together with tape.',
    'This page went on an adventure and did not come back.',
    'Error. The kind with no fun backstory. Sorry.'
  ]
}

export function quipsFor(kind: BrowserLoadFailureKind): string[] {
  return QUIPS[kind]
}

/** A stable start index, so the joke does not change on every render. */
export function quipSeed(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

/** What Chromium's net error codes mean, in plain words. */
const CODE_MEANINGS: Record<number, string> = {
  [-2]: 'A general failure. Chromium could not say more.',
  [-3]: 'The load was stopped, usually by a new navigation.',
  [-7]: 'The request ran out of time.',
  [-20]: 'An extension or content blocker cancelled the request.',
  [-21]: 'The network changed while loading (Wi-Fi or VPN switched).',
  [-100]: 'The server closed the connection.',
  [-101]: 'The connection was reset, often by a firewall or a crash.',
  [-102]: 'The server is there, but nothing accepts connections on this port.',
  [-103]: 'The connection was aborted on this side.',
  [-104]: 'The connection attempt failed.',
  [-105]: 'The name has no DNS record. The site may not exist, or the name has a typo.',
  [-106]: 'This computer has no network connection.',
  [-109]: 'The address cannot be reached from this network.',
  [-118]: 'Connecting took too long. The host may be down or firewalled.',
  [-120]: 'The SOCKS proxy failed to connect.',
  [-130]: 'The proxy refused or failed the connection.',
  [-137]: 'The DNS lookup itself failed (resolver problem).',
  [-324]: 'The server sent back nothing at all.'
}

export function codeMeaning(code: number): string | null {
  return CODE_MEANINGS[code] ?? null
}
