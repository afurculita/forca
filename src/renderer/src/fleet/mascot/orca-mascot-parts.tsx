import { useId } from 'react'
import type React from 'react'

/** Gradient ids for one drawing; each orca on screen needs its own, or they would share fills. */
export type OrcaIds = {
  body: string
  fin: string
  belly: string
  skin: string
  tail: string
  gloss: string
}

export function useOrcaIds(): OrcaIds {
  const raw = useId().replace(/[^\w-]/g, '')
  const id = (part: string): string => `forca-orca-${raw}-${part}`
  return {
    body: id('body'),
    fin: id('fin'),
    belly: id('belly'),
    skin: id('skin'),
    tail: id('tail'),
    gloss: id('gloss')
  }
}

export function OrcaDefs({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <defs>
      <linearGradient id={ids.body} x1="0" y1="0" x2=".4" y2="1">
        <stop offset="0" data-o-stop="body-top" />
        <stop offset=".45" data-o-stop="body-mid" />
        <stop offset="1" data-o-stop="body-low" />
      </linearGradient>
      <linearGradient id={ids.fin} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" data-o-stop="yellow" />
        <stop offset=".5" data-o-stop="orange" />
        <stop offset="1" data-o-stop="red" />
      </linearGradient>
      <linearGradient id={ids.belly} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" data-o-stop="cream" />
        <stop offset="1" data-o-stop="blush" />
      </linearGradient>
      <linearGradient id={ids.skin} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" data-o-stop="skin-light" />
        <stop offset="1" data-o-stop="skin-deep" />
      </linearGradient>
      <linearGradient id={ids.tail} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" data-o-stop="red" />
        <stop offset="1" data-o-stop="coral" />
      </linearGradient>
      <radialGradient id={ids.gloss} cx=".35" cy=".3" r=".65">
        <stop offset="0" data-o-stop="white" stopOpacity=".5" />
        <stop offset="1" data-o-stop="white" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** One big pink mitten hand, drawn around its centre. */
export function OrcaHand({
  ids,
  x,
  y,
  rotate = 0,
  scale = 1,
  mirror = false
}: {
  ids: OrcaIds
  x: number
  y: number
  rotate?: number
  scale?: number
  mirror?: boolean
}): React.JSX.Element {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotate}) scale(${mirror ? -scale : scale} ${scale})`}
    >
      <ellipse rx="13" ry="15" fill={`url(#${ids.skin})`} />
      <ellipse cx="-12" cy="5" rx="5" ry="8" data-o-fill="thumb" transform="rotate(-20 -12 5)" />
      <path d="M-4 -14v9M4 -14v9" data-o-stroke="finger" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
}

/** A pink arm from the shoulder, as one curved stroke. */
export function OrcaArm({ ids, d }: { ids: OrcaIds; d: string }): React.JSX.Element {
  return (
    <path d={d} stroke={`url(#${ids.skin})`} strokeWidth="11" strokeLinecap="round" fill="none" />
  )
}

/** The orca without arms, in a 200 × 220 box: fin, body, belly, eye patches, smile and tail. */
export function OrcaBody({ ids }: { ids: OrcaIds }): React.JSX.Element {
  return (
    <g>
      <path
        d="M60 206 C70 196 86 190 98 188 L100 196 C92 206 76 212 62 212 Z"
        fill={`url(#${ids.tail})`}
      />
      <path
        d="M140 206 C130 196 114 190 102 188 L100 196 C108 206 124 212 138 212 Z"
        fill={`url(#${ids.tail})`}
      />
      <path
        d="M62 212 C76 212 92 206 100 196 C108 206 124 212 138 212"
        fill="none"
        data-o-stroke="ink"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M90 52 C94 28 106 12 124 4 C120 22 118 38 116 56 Z" fill={`url(#${ids.fin})`} />
      <path
        d="M100 40 C138 40 152 88 152 132 C152 176 130 198 100 198 C70 198 48 176 48 132 C48 88 62 40 100 40 Z"
        fill={`url(#${ids.body})`}
      />
      <ellipse
        cx="78"
        cy="82"
        rx="15"
        ry="30"
        fill={`url(#${ids.gloss})`}
        transform="rotate(14 78 82)"
      />
      <path
        d="M100 94 C126 94 138 124 138 154 C138 182 122 196 100 196 C78 196 62 182 62 154 C62 124 74 94 100 94 Z"
        fill={`url(#${ids.belly})`}
      />
      <ellipse cx="78" cy="78" rx="12" ry="7" data-o-fill="cream" transform="rotate(-18 78 78)" />
      <ellipse cx="122" cy="78" rx="12" ry="7" data-o-fill="cream" transform="rotate(18 122 78)" />
      <circle cx="81" cy="80" r="3.6" data-o-fill="ink" />
      <circle cx="119" cy="80" r="3.6" data-o-fill="ink" />
      <circle cx="82.3" cy="78.7" r="1.1" data-o-fill="white" />
      <circle cx="120.3" cy="78.7" r="1.1" data-o-fill="white" />
      <path
        d="M92 105 Q100 112 108 105"
        fill="none"
        data-o-stroke="ink"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="82" cy="110" r="5" data-o-fill="cheek" opacity=".75" />
      <circle cx="118" cy="110" r="5" data-o-fill="cheek" opacity=".75" />
    </g>
  )
}

/** Blue, red, yellow, green arcs around a circle, like the Huecode rings. */
export function SegmentRing({
  cx,
  cy,
  r,
  width,
  lengths
}: {
  cx: number
  cy: number
  r: number
  width: number
  /** Arc lengths in blue, red, yellow, green order; together the circle's circumference. */
  lengths: readonly [number, number, number, number]
}): React.JSX.Element {
  const colors = ['blue', 'red', 'yellow', 'green']
  const total = lengths.reduce((sum, length) => sum + length, 0)
  // Each arc starts where the ones before it end.
  const starts = lengths.map((_, index) =>
    lengths.slice(0, index).reduce((sum, length) => sum + length, 0)
  )
  return (
    <g fill="none" strokeWidth={width} transform={`rotate(-90 ${cx} ${cy})`}>
      {lengths.map((length, index) => (
        <circle
          key={colors[index]}
          cx={cx}
          cy={cy}
          r={r}
          data-o-stroke={colors[index]}
          strokeDasharray={`${length} ${total - length}`}
          strokeDashoffset={-starts[index]}
        />
      ))}
    </g>
  )
}
