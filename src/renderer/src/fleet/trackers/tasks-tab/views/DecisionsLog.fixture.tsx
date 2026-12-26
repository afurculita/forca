import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { DecisionsLog } from './DecisionsLog'
import {
  FIXTURE_CHATS,
  FIXTURE_GOALS,
  FIXTURE_MEMORY,
  FIXTURE_NOW,
  FIXTURE_TASKS
} from './feed-fixture-data'

function Log({ narrow }: { narrow: boolean }): React.JSX.Element {
  return (
    <div className="bg-background text-foreground">
      <DecisionsLog
        tasks={FIXTURE_TASKS.filter((task) => task.labels.includes('decision'))}
        goals={FIXTURE_GOALS}
        memory={FIXTURE_MEMORY}
        chats={FIXTURE_CHATS}
        narrow={narrow}
        onOpenTask={() => undefined}
        onOpenChat={() => undefined}
        onAnswer={async () => true}
        now={FIXTURE_NOW}
      />
    </div>
  )
}

export const wide = defineFixture({ width: 1000, render: () => <Log narrow={false} /> })

export const narrow = defineFixture({ width: 500, render: () => <Log narrow /> })
