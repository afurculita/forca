// One composer for every agent. Delivery is a file in the workspace plus a one-line message, so
// Claude Code, Codex and any other CLI get the same instructions, locally or on a remote host.
import {
  DESIGN_DEVICE_WIDTH,
  DESIGN_SYSTEM_FILE,
  DESIGN_WORK_DIR,
  designDir,
  designEntryRelativePath,
  designManifestRelativePath,
  designRunBriefRelativePath,
  type DesignKind,
  type DesignManifest
} from '../../../../../shared/fleet/design/design-artifact'
import { DESIGN_CRAFT_FILES } from '../craft/design-craft-files'

export type DesignRunMode = 'create' | 'revise' | 'build'

export type DesignRunInput = {
  slug: string
  manifest: DesignManifest
  mode: DesignRunMode
  /** The user's brief or change request, verbatim. */
  request: string
  hasDesignSystem: boolean
  /** The page already holds a design (a later round, or a chat visual turned into a design). */
  startsFromExistingPage: boolean
}

export type ComposedDesignRun = {
  briefPath: string
  brief: string
  message: string
  round: number
}

const CRAFT_PATH = `${DESIGN_WORK_DIR}/craft`

const KIND_RULES: Record<DesignKind, string[]> = {
  prototype: [
    'A responsive web page. It must work at 390, 820 and 1280 px wide with no sideways scroll.',
    'Compose real sections for the brief. Avoid the stock hero → features → pricing → FAQ → CTA order unless the brief asks for it.'
  ],
  mobile: [
    `A phone app designed at ${DESIGN_DEVICE_WIDTH.phone} px wide. Show each screen as its own <section data-fd-id="screen-…"> stacked vertically, with a small caption above each.`,
    'Respect phone ergonomics: 44 px tap targets, thumb-reachable primary actions, safe-area padding.'
  ],
  deck: [
    'A slide deck. Each slide is <section class="slide" data-fd-id="slide-N"> at a 16:9 ratio (1280×720 design size), stacked vertically with scroll-snap.',
    'Left/right arrow keys move between slides. Put speaker notes in <aside class="notes"> inside each slide, hidden on screen.',
    'One idea per slide. Large type. No walls of bullets.'
  ]
}

function layer(title: string, lines: string[]): string {
  return [`## ${title}`, '', ...lines].join('\n')
}

function quoteBlock(text: string): string {
  return text
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
}

/** Layers go stable-first so a provider's prompt cache reuses them across rounds. */
export function composeDesignRun(input: DesignRunInput): ComposedDesignRun {
  const { slug, manifest, mode, request } = input
  const round = (manifest.rounds.at(-1)?.n ?? 0) + 1
  const entry = designEntryRelativePath(slug)
  const manifestPath = designManifestRelativePath(slug)
  const briefPath = designRunBriefRelativePath(slug)
  const craftList = DESIGN_CRAFT_FILES.map(
    (file) => `- \`${CRAFT_PATH}/${file.name}\`: ${file.use}`
  )

  const charter = layer('Role and output', [
    `You are designing "${manifest.title}" inside Forca. The design lives in \`${designDir(slug)}/\`.`,
    `Write the whole design as ONE self-contained file: \`${entry}\` (inline CSS and JS; no build step; no CDN scripts; web fonts from Google Fonts only).`,
    'Put every colour, font, size step, spacing step and radius in CSS custom properties on `:root`, and use them everywhere. Forca shows these variables as live tweak controls.',
    'Give every section and every important element a stable `data-fd-id` (kebab-case, unique, kept across rounds). Forca pins comments to them.',
    'For images, use labelled placeholder blocks (`<div class="ph-img" data-label="…">` styled with a soft gradient), never stock photo URLs.',
    'Write real, specific copy for this product. No lorem ipsum, no "Feature one", no invented metrics.'
  ])

  const discovery = layer('Ask first, only when it matters', [
    'If an answer would clearly change the design (audience, brand, key content), ask at most 3 short questions and stop. Otherwise do not ask: pick sensible defaults and list them as assumptions at the end.'
  ])

  const brand = layer(
    'Brand',
    input.hasDesignSystem
      ? [
          `Read \`${DESIGN_SYSTEM_FILE}\` (and \`tokens.css\` next to it, if present) before designing. It is the brand contract: use its colours, type and shapes. Do not invent off-brand values.`
        ]
      : [
          'This project has no design system yet. Choose ONE clear visual direction that fits the brief (name it in your summary) and define its tokens on `:root`.'
        ]
  )

  const craft = layer('Craft rules', [
    'Read these before you start. The anti-slop rules are hard rules.',
    ...craftList
  ])

  const kind = layer(`Kind: ${manifest.kind}`, KIND_RULES[manifest.kind])

  const check = layer('Check before you finish', [
    'Re-read your file and fix: sideways scroll at 390 px, text contrast under 4.5:1, tap targets under 44 px, any anti-slop rule broken, missing `data-fd-id` on sections.'
  ])

  const finish = layer('Finish', [
    `Append \`{ "n": ${round}, "at": "<ISO time>", "request": "<one line>" }\` to \`rounds\` in \`${manifestPath}\`. Keep the other fields.`,
    'Reply with three short lines: what you made, your assumptions, and one thing worth trying next.'
  ])

  const task =
    mode === 'build'
      ? layer('This round: build it for real', [
          `The approved design is \`${entry}\`. Implement it in this project's real code.`,
          "Find the app's stack, routes and components first. Reuse existing components and the project's own tokens; do not paste the design's HTML.",
          'Keep the design file unchanged. When done, list the files you changed and anything you could not match.',
          ...(request.trim() ? ['', 'Notes from the user:', quoteBlock(request)] : [])
        ])
      : layer(`This round: ${mode === 'create' ? 'first design' : `round ${round}`}`, [
          ...(input.startsFromExistingPage
            ? [
                `\`${entry}\` already holds a page. Start from it: ${mode === 'create' ? 'turn it into a proper design that follows the rules above' : 'change only what the request asks and keep everything else'}.`
              ]
            : []),
          'The request below is from the user:',
          '',
          quoteBlock(request)
        ])

  const layers =
    mode === 'build'
      ? [charter.split('\n')[0] ?? '', brand, task]
      : [charter, discovery, brand, craft, kind, check, finish, task]

  const brief = [`# Forca Design run: ${manifest.title}`, '', layers.join('\n\n'), ''].join('\n')
  const message =
    mode === 'build'
      ? `Forca Design: build "${manifest.title}" in the real code. Read \`${briefPath}\` and follow it exactly.`
      : `Forca Design round ${round} for \`${designDir(slug)}/\`. Read \`${briefPath}\` and follow it exactly.`
  return { briefPath, brief, message, round }
}
