// Prints the Google Search page script with default options, for real-check.mjs.
import { GOOGLE_TOOL_DEFAULTS } from '../../../src/renderer/src/fleet/reading/site-themes/google/google-guest-types'
import { googleScript } from '../../../src/renderer/src/fleet/reading/site-themes/google/google-script'

console.log(
  googleScript({
    off: false,
    tools: { ...GOOGLE_TOOL_DEFAULTS },
    hidden: [],
    words: {
      hid: 'Hid {{site}}',
      undo: 'Undo',
      hiddenCount: '{{count}} hidden',
      show: 'Show',
      hideSite: 'Hide {{site}}'
    }
  })
)
