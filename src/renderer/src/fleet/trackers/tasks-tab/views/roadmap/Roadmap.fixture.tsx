import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import { RoadmapBody } from '../RoadmapView'
import type { RoadmapLayout, RoadmapPrefs } from './roadmap-layout'
import { seededRoadmap } from './roadmap-fixture-data'

const SEEDED = seededRoadmap()

function Frame({ layout, narrow }: { layout: RoadmapLayout; narrow: boolean }) {
  const [prefs, setPrefs] = useState<RoadmapPrefs>({ layout, board: 'all', list: 'open' })
  return (
    <div className="bg-background text-foreground">
      <RoadmapBody
        roadmap={SEEDED.roadmap}
        tasks={SEEDED.tasks}
        prefs={prefs}
        narrow={narrow}
        onPrefs={(change) => setPrefs((current) => ({ ...current, ...change }))}
        onOpen={() => undefined}
        onMove={() => undefined}
        newGoal={(kind) => (
          <Button variant={kind === 'feature' ? 'ghost' : 'outline'} size="xs">
            <Plus />
            {kind === 'feature' ? 'Feature' : 'Plan'}
          </Button>
        )}
      />
    </div>
  )
}

export const board = defineFixture({
  width: 1100,
  render: () => <Frame layout="board" narrow={false} />
})

export const list = defineFixture({
  width: 1000,
  render: () => <Frame layout="list" narrow={false} />
})

export const narrowList = defineFixture({
  width: 520,
  render: () => <Frame layout="board" narrow />
})
