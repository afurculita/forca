import { describe, expect, it } from 'vitest'
import { cleanSourcePath, parseElementSourcePick, sourceFileCandidates } from './element-source'

describe('cleanSourcePath', () => {
  it('takes bundler and server prefixes off', () => {
    expect(cleanSourcePath('http://localhost:5173/src/App.tsx?t=123')).toBe('/src/App.tsx')
    expect(cleanSourcePath('/@fs/Users/me/app/src/App.tsx')).toBe('/Users/me/app/src/App.tsx')
    expect(cleanSourcePath('webpack://my-app/./src/App.js')).toBe('src/App.js')
    expect(cleanSourcePath('webpack-internal:///(app-pages-browser)/./app/page.tsx')).toBe(
      'app/page.tsx'
    )
    expect(cleanSourcePath('turbopack:///[project]/app/page.tsx')).toBe('app/page.tsx')
    expect(cleanSourcePath('file:///Users/me/app/src/My%20File.vue')).toBe(
      '/Users/me/app/src/My File.vue'
    )
    expect(cleanSourcePath('./src/Widget.svelte')).toBe('src/Widget.svelte')
    expect(cleanSourcePath('C:\\work\\app\\src\\App.tsx')).toBe('C:/work/app/src/App.tsx')
  })

  it('refuses empty paths', () => {
    expect(cleanSourcePath('   ')).toBeNull()
    expect(cleanSourcePath('http://localhost:5173/')).toBeNull()
  })
})

describe('sourceFileCandidates', () => {
  it('tries the worktree root first, then app folders', () => {
    expect(sourceFileCandidates('/src/App.tsx', '/w/repo', ['apps/web'])).toEqual([
      '/w/repo/src/App.tsx',
      '/w/repo/apps/web/src/App.tsx',
      '/w/repo/App.tsx'
    ])
  })

  it('keeps an absolute path inside the worktree as it is', () => {
    expect(sourceFileCandidates('/w/repo/src/App.tsx', '/w/repo/', ['web'])).toEqual([
      '/w/repo/src/App.tsx'
    ])
  })

  it('maps a path from another checkout by its tail', () => {
    expect(sourceFileCandidates('/other/clone/src/App.tsx', '/w/repo', [])).toEqual([
      '/w/repo/other/clone/src/App.tsx',
      '/w/repo/clone/src/App.tsx',
      '/w/repo/src/App.tsx',
      '/w/repo/App.tsx'
    ])
  })

  it('never leaves the worktree', () => {
    expect(sourceFileCandidates('../secret.txt', '/w/repo', [])).toEqual([])
    expect(sourceFileCandidates('src/../../x', '/w/repo', [])).toEqual([])
  })
})

describe('parseElementSourcePick', () => {
  it('keeps a well-formed pick and fixes bad numbers', () => {
    expect(
      parseElementSourcePick({
        source: { file: 'src/App.vue', line: 0, column: 'x' },
        component: 'App',
        tagName: 'button',
        text: 'Save'
      })
    ).toEqual({
      source: { file: 'src/App.vue', line: 1, column: 1 },
      component: 'App',
      tagName: 'button',
      text: 'Save'
    })
  })

  it('drops what the page made up', () => {
    expect(parseElementSourcePick('nope')).toBeNull()
    expect(parseElementSourcePick({ source: { file: 42 }, component: {} })).toEqual({
      source: null,
      component: null,
      tagName: '',
      text: ''
    })
  })
})
