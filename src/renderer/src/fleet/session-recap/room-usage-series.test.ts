import { describe, expect, it } from 'vitest'
import { appendRoomSample, roomChartPaths, ROOM_SAMPLES } from './room-usage-series'

const sample = (memory: number, cpu: number) => ({ memory, cpu, counted: 1 })

describe('appendRoomSample', () => {
  it('keeps only the last readings', () => {
    let samples: ReturnType<typeof appendRoomSample> = []
    for (let i = 0; i < ROOM_SAMPLES + 5; i++) {
      samples = appendRoomSample(samples, sample(i, 0))
    }
    expect(samples).toHaveLength(ROOM_SAMPLES)
    expect(samples[0].memory).toBe(5)
  })
})

describe('roomChartPaths', () => {
  it('draws nothing without samples', () => {
    expect(roomChartPaths([], 24, 10)).toBeNull()
  })

  it('draws one sample as a short flat stroke at the right edge', () => {
    const paths = roomChartPaths([sample(100, 50)], 23, 10)
    expect(paths?.cpuLine).toBe('M22.0 5.3L23.0 5.3')
  })

  it('ends every line at the right edge and keeps CPU on a one-core scale', () => {
    const paths = roomChartPaths([sample(100, 0), sample(200, 100)], 23, 10)
    expect(paths?.cpuLine).toBe('M22.0 9.5L23.0 1.0')
    expect(paths?.memoryArea.startsWith('M22.0 10L')).toBe(true)
    expect(paths?.memoryArea.endsWith('L23 10Z')).toBe(true)
  })

  it('stretches the CPU scale past one core when the room goes above it', () => {
    const paths = roomChartPaths([sample(1, 200), sample(1, 100)], 23, 10)
    expect(paths?.cpuLine).toBe('M22.0 1.0L23.0 5.3')
  })
})
