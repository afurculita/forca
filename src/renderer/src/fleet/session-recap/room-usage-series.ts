// Forca fork: the samples behind a chat row's small RAM and CPU chart, and the chart's lines.
import type { RoomUsage } from './room-usage'

/** How many readings the chart keeps: two minutes at one reading every five seconds. */
export const ROOM_SAMPLES = 24

export function appendRoomSample(
  samples: readonly RoomUsage[],
  usage: RoomUsage
): readonly RoomUsage[] {
  const next = [...samples, usage]
  return next.length > ROOM_SAMPLES ? next.slice(next.length - ROOM_SAMPLES) : next
}

export type RoomChartPaths = {
  /** Filled shape under the RAM line. */
  memoryArea: string
  /** The CPU line. */
  cpuLine: string
}

/**
 * SVG paths for a `width` × `height` chart. Samples sit at the right edge and grow leftwards, so a
 * new row's short history does not stretch across the whole chart. RAM scales to its own peak;
 * CPU to one full core, or higher when the room passed it.
 */
export function roomChartPaths(
  samples: readonly RoomUsage[],
  width: number,
  height: number
): RoomChartPaths | null {
  if (samples.length === 0) {
    return null
  }
  // One sample still draws: a short flat stroke at the right edge.
  const shown = samples.length === 1 ? [samples[0], samples[0]] : samples
  const step = width / (ROOM_SAMPLES - 1)
  const firstX = width - step * (shown.length - 1)
  const memoryPeak = Math.max(...shown.map((sample) => sample.memory)) * 1.15 || 1
  const cpuPeak = Math.max(100, ...shown.map((sample) => sample.cpu))
  const span = height - 1.5
  const point = (index: number, value: number, peak: number): string =>
    `${(firstX + index * step).toFixed(1)} ${(height - 0.5 - (value / peak) * span).toFixed(1)}`
  const memoryPoints = shown.map((sample, index) => point(index, sample.memory, memoryPeak))
  const cpuPoints = shown.map((sample, index) => point(index, sample.cpu, cpuPeak))
  return {
    memoryArea: `M${firstX.toFixed(1)} ${height}L${memoryPoints.join('L')}L${width} ${height}Z`,
    cpuLine: `M${cpuPoints.join('L')}`
  }
}
