import type React from 'react'
import { cn } from '@/lib/class-names'
import {
  OrcaArm,
  OrcaBody,
  OrcaDefs,
  OrcaHand,
  SegmentRing,
  useOrcaIds,
  type OrcaIds
} from './orca-mascot-parts'
import './orca-mascot.css'

/**
 * hello: waves. waiting: waves beside a "…" bubble. working: types on a laptop.
 * done: jumps through the four-colour hoop. stuck: tangled in coloured lines.
 */
export type OrcaPose = 'hello' | 'waiting' | 'working' | 'done' | 'stuck'

const ZAP_LINES = (
  <g fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22,56 28,44 34,54 40,42" data-o-stroke="green" />
    <line x1="24" y1="72" x2="40" y2="68" data-o-stroke="yellow" />
    <polyline points="160,42 166,54 172,44 178,56" data-o-stroke="red" />
    <line x1="160" y1="68" x2="176" y2="72" data-o-stroke="blue" />
  </g>
)

function Wave({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <g data-o-move="wave">
      <OrcaArm ids={ids} d="M148 128 Q166 104 168 72" />
      <OrcaHand ids={ids} x={168} y={59} rotate={12} />
      <g fill="none" strokeWidth="4" strokeLinecap="round">
        <path d="M188 46 Q196 58 190 72" data-o-stroke="yellow" />
        <path d="M144 42 Q138 52 142 62" data-o-stroke="red" />
      </g>
    </g>
  )
}

function Hello({ ids, bubble }: { ids: OrcaIds; bubble: boolean }): React.JSX.Element {
  return (
    <>
      {bubble ? (
        <g>
          <path
            d="M14 18 h52 a16 16 0 0 1 0 32 h-30 l-10 10 l1 -10 h-13 a16 16 0 0 1 0 -32 z"
            data-o-fill="paper"
            data-o-stroke="ink"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle data-o-move="dot" cx="26" cy="34" r="4.5" data-o-fill="blue" />
          <circle data-o-move="dot" cx="40" cy="34" r="4.5" data-o-fill="red" />
          <circle data-o-move="dot" cx="54" cy="34" r="4.5" data-o-fill="yellow" />
        </g>
      ) : null}
      <OrcaArm ids={ids} d="M52 132 Q40 156 50 176" />
      <OrcaBody ids={ids} />
      <OrcaHand ids={ids} x={61} y={177} rotate={150} scale={0.88} />
      <Wave ids={ids} />
    </>
  )
}

function Working({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <>
      {ZAP_LINES}
      <OrcaBody ids={ids} />
      <rect x="52" y="136" width="96" height="48" rx="7" data-o-fill="ink" />
      <g data-o-move="spin">
        <SegmentRing cx={100} cy={160} r={9} width={3.5} lengths={[16, 11, 16, 13.5]} />
      </g>
      <rect x="30" y="182" width="140" height="12" rx="5" data-o-fill="desk" />
      <OrcaArm ids={ids} d="M52 128 Q38 160 60 182" />
      <OrcaArm ids={ids} d="M148 128 Q162 160 140 182" />
      <g data-o-move="tap">
        <OrcaHand ids={ids} x={61} y={185} rotate={80} />
      </g>
      <g data-o-move="tap-late">
        <OrcaHand ids={ids} x={139} y={185} rotate={-80} mirror />
      </g>
    </>
  )
}

function Done({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <>
      <SegmentRing cx={100} cy={118} r={92} width={9} lengths={[160, 100, 170, 148]} />
      <g strokeWidth="5" strokeLinecap="round">
        <line x1="36" y1="220" x2="46" y2="210" data-o-stroke="blue" />
        <line x1="56" y1="224" x2="60" y2="212" data-o-stroke="green" />
        <line x1="144" y1="212" x2="148" y2="224" data-o-stroke="yellow" />
        <line x1="156" y1="210" x2="166" y2="220" data-o-stroke="blue" />
      </g>
      <g data-o-move="bob">
        <g transform="rotate(-8 100 120)">
          <OrcaArm ids={ids} d="M56 124 Q44 96 36 66" />
          <OrcaArm ids={ids} d="M144 124 Q156 96 164 66" />
          <OrcaHand ids={ids} x={34} y={53} rotate={-14} />
          <OrcaHand ids={ids} x={166} y={53} rotate={14} />
          <OrcaBody ids={ids} />
        </g>
      </g>
      {/* The front of the hoop crosses over the orca, so it reads as jumping through. */}
      <path
        d="M17.6 159 A92 92 0 0 0 46 192.5"
        fill="none"
        data-o-stroke="yellow"
        strokeWidth="9"
      />
    </>
  )
}

function Stuck({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <>
      <OrcaArm ids={ids} d="M54 128 Q30 120 22 98" />
      <OrcaArm ids={ids} d="M146 128 Q170 120 178 98" />
      <OrcaHand ids={ids} x={20} y={85} rotate={-30} />
      <OrcaHand ids={ids} x={180} y={85} rotate={30} />
      <g transform="rotate(6 100 120)">
        <OrcaBody ids={ids} />
      </g>
      <g fill="none" strokeWidth="5.5" strokeLinecap="round">
        <path d="M20 112 C70 86 120 150 184 118" data-o-stroke="blue" />
        <path d="M26 170 C66 130 130 196 178 150" data-o-stroke="red" />
        <path d="M70 34 C40 100 150 112 126 200" data-o-stroke="green" />
        <path d="M150 40 C178 92 52 120 76 202" data-o-stroke="yellow" />
      </g>
      <path d="M150 54 q5 8 0 12 q-5 -4 0 -12z" data-o-fill="drop" />
    </>
  )
}

function Pose({ pose, ids }: { pose: OrcaPose; ids: OrcaIds }): React.JSX.Element {
  switch (pose) {
    case 'hello':
      return <Hello ids={ids} bubble={false} />
    case 'waiting':
      return <Hello ids={ids} bubble />
    case 'working':
      return <Working ids={ids} />
    case 'done':
      return <Done ids={ids} />
    case 'stuck':
      return <Stuck ids={ids} />
  }
}

/**
 * Forca's mascot: an orca with big pink hands, in the Huecode style. Decorative, so screen
 * readers skip it. Each motion plays a few times and stops, so a visible orca never keeps the
 * window redrawing.
 */
export function OrcaMascot({
  pose,
  size,
  still = false,
  className
}: {
  pose: OrcaPose
  /** Width in px; the height follows. */
  size: number
  /** No motion at all: for tiny orcas next to text. */
  still?: boolean
  className?: string
}): React.JSX.Element {
  const ids = useOrcaIds()
  const height = pose === 'done' ? 230 : 220
  return (
    <svg
      aria-hidden="true"
      data-forca-orca={pose}
      viewBox={`0 0 200 ${height}`}
      width={size}
      height={(size * height) / 200}
      data-orca-still={still ? '' : undefined}
      className={cn('shrink-0', className)}
    >
      <OrcaDefs ids={ids} />
      <Pose pose={pose} ids={ids} />
    </svg>
  )
}

/** A small orca beside a muted line of text: for empty lists. */
export function OrcaNote({
  pose,
  children
}: {
  pose: OrcaPose
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
      <OrcaMascot pose={pose} size={22} still />
      <span className="min-w-0">{children}</span>
    </div>
  )
}
