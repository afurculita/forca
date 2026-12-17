import { describe, expect, it } from 'vitest'
import { routeAddress, visitedPaths } from './app-routes-model'

const entry = (url: string, at: number) => ({
  url,
  normalizedUrl: url,
  title: `t ${url}`,
  lastVisitedAt: at,
  visitCount: 1
})

describe('visitedPaths', () => {
  it('keeps paths on the same server, newest first, without the page or listed routes', () => {
    const history = [
      entry('http://localhost:3000/a', 1),
      entry('http://localhost:3000/b?x=1', 3),
      entry('http://localhost:4000/c', 4),
      entry('http://localhost:3000/', 5),
      entry('http://localhost:3000/listed', 6),
      entry('not a url', 7)
    ]
    expect(
      visitedPaths(history, 'http://localhost:3000/', new Set(['/listed'])).map((v) => v.path)
    ).toEqual(['/b?x=1', '/a'])
    expect(visitedPaths(history, 'nope', new Set())).toEqual([])
  })
})

describe('routeAddress', () => {
  it('swaps the path on the page address', () => {
    expect(routeAddress('http://localhost:3000/old?q=1', '/posts/7')).toBe(
      'http://localhost:3000/posts/7'
    )
    expect(routeAddress('bad', '/x')).toBeNull()
  })
})
