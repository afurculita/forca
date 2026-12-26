import { defineFixture } from '../../component-fixtures/component-fixture'
import { SessionPauseBarView } from './ForcaSessionPauseBar'
import { SessionPauseButton } from './use-forca-session-pause-control'
import { ChatPauseMark } from './ChatPauseMark'

const noop = () => undefined
const since = Date.now()

export const states = defineFixture({
  width: 560,
  render: () => (
    <div className="flex flex-col gap-3 bg-background p-2">
      <SessionPauseBarView
        pause={{ sessionId: 's', level: 'hold', since }}
        minutes={0}
        onFreeze={noop}
        onResume={noop}
      />
      <SessionPauseBarView
        pause={{ sessionId: 's', level: 'hold', since }}
        minutes={4}
        onFreeze={noop}
        onResume={noop}
      />
      <SessionPauseBarView
        pause={{ sessionId: 's', level: 'hold', since, freezeRefused: 'no-own-process' }}
        minutes={2}
        onFreeze={noop}
        onResume={noop}
      />
      <SessionPauseBarView
        pause={{ sessionId: 's', level: 'freeze', since, workers: 3 }}
        minutes={12}
        onFreeze={noop}
        onResume={noop}
      />
      <div className="flex items-center gap-2">
        <SessionPauseButton pause={null} onHold={noop} onFreeze={noop} onResume={noop} />
        <SessionPauseButton
          pause={{ sessionId: 's', level: 'hold', since }}
          onHold={noop}
          onFreeze={noop}
          onResume={noop}
        />
        <SessionPauseButton
          pause={{ sessionId: 's', level: 'freeze', since }}
          onHold={noop}
          onFreeze={noop}
          onResume={noop}
        />
        <ChatPauseMark sessionId={null} />
      </div>
    </div>
  )
})
