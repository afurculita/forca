import { defineFixture } from '../../component-fixtures/component-fixture'
import { Button } from '@/components/ui/button'
import { ForcaCommandCards } from './ForcaCommandCards'
import { commandBackground, commandChild } from './command-cards-fixture-data'
import { seedCommandOutput } from './use-command-output'

const now = Date.now()
const background = commandBackground([
  commandChild({
    id: 'build',
    providerId: 'fixture-build',
    description: 'Build Forca Mac app',
    firstObservedAt: now - 4 * 60_000 - 12_000
  }),
  commandChild({
    id: 'e2e',
    providerId: 'fixture-e2e',
    description: 'Run spaces e2e tests',
    firstObservedAt: now - 95_000
  }),
  commandChild({
    id: 'lint',
    providerId: 'fixture-lint',
    description: 'Lint renderer',
    membership: 'settled',
    outcome: 'succeeded',
    firstObservedAt: now - 3 * 60_000,
    settledAt: now - 60_000
  })
])
seedCommandOutput(
  'fixture-build',
  [
    '> forca@1.4.311 build:fleet',
    'vite v7.1.0 building for production...',
    '✓ 4210 modules transformed.',
    'out/renderer/index.html            1.21 kB',
    'out/renderer/assets/index-Bx2.js   8,412.55 kB',
    '  • electron-builder  version=26.0.12 os=darwin',
    '  • packaging       platform=darwin arch=arm64 electron=39.2.0',
    '  • signing         file=Forca.app identityName=Developer ID Application'
  ].join('\n')
)
seedCommandOutput(
  'fixture-e2e',
  'Running 6 tests using 1 worker\n  ✓ spaces-dock.spec.ts:12 opens a space (2.1s)\n  ✓ spaces.spec.ts:40 adds a folder (3.4s)'
)
seedCommandOutput('fixture-lint', 'Found 0 warnings and 0 errors.')

function cards(openIds?: ReadonlySet<string>) {
  return (
    <div className="[--chat-content-max-width:44rem]">
      <ForcaCommandCards
        sessionId="fixture"
        target={{ kind: 'local' }}
        backgroundTasks={background}
        isVisible
        openIds={openIds}
        // The chat passes its own Stop; this one looks the same.
        stopSlot={() => (
          <Button type="button" variant="outline" size="xs">
            Stop
          </Button>
        )}
      />
    </div>
  )
}

export const collapsed = defineFixture({ width: 820, render: () => cards() })
export const expanded = defineFixture({ width: 820, render: () => cards(new Set(['build'])) })
