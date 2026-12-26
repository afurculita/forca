import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { ActivityLog } from './ActivityLog'
import {
  FIXTURE_CHATS,
  FIXTURE_DAYS,
  FIXTURE_GOALS,
  FIXTURE_NOW,
  FIXTURE_TASKS
} from './feed-fixture-data'

function Log({ narrow }: { narrow: boolean }): React.JSX.Element {
  return (
    <div className="bg-background text-foreground">
      <ActivityLog
        days={FIXTURE_DAYS}
        commitsNote={null}
        tasks={FIXTURE_TASKS}
        goals={FIXTURE_GOALS}
        chats={FIXTURE_CHATS}
        narrow={narrow}
        loadingEarlier={false}
        onEarlier={() => undefined}
        onOpenTask={() => undefined}
        onOpenPlan={() => undefined}
        onUndoTidy={async () => undefined}
        now={FIXTURE_NOW}
      />
    </div>
  )
}

export const wide = defineFixture({ width: 1000, render: () => <Log narrow={false} /> })

export const narrow = defineFixture({ width: 500, render: () => <Log narrow /> })
