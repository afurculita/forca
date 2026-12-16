import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { ELEMENT_SOURCE_FUNCTIONS, GRAB_ELEMENT_SOURCE_SCRIPT } from './element-source-scripts'

type FakeElement = {
  parentElement: FakeElement | null
  getAttribute: (name: string) => string | null
  [key: string]: unknown
}

function element(
  props: Record<string, unknown> = {},
  attributes: Record<string, string> = {},
  parentElement: FakeElement | null = null
): FakeElement {
  return { ...props, parentElement, getAttribute: (name) => attributes[name] ?? null }
}

function lookup(el: FakeElement): unknown {
  return runInNewContext(`${ELEMENT_SOURCE_FUNCTIONS}; forcaElementSource(el)`, { el })
}

describe('forcaElementSource', () => {
  it('reads Svelte 5 locations (lines from 1, columns from 0)', () => {
    const el = element({
      __svelte_meta: { loc: { file: 'src/Widget.svelte', line: 3, column: 2 } }
    })
    expect(lookup(el)).toEqual({
      source: { file: 'src/Widget.svelte', line: 3, column: 3 },
      component: 'Widget'
    })
  })

  it('reads Svelte 4 locations (lines from 0)', () => {
    const el = element({
      __svelte_meta: { loc: { file: 'src/A.svelte', line: 4, column: 0, char: 50 } }
    })
    expect(lookup(el)).toMatchObject({ source: { file: 'src/A.svelte', line: 5, column: 1 } })
  })

  it('reads a Vue component file from a parent', () => {
    const parent = element({
      __vueParentComponent: { type: { __file: '/w/repo/src/Card.vue', __name: 'Card' } }
    })
    expect(lookup(element({}, {}, parent))).toEqual({
      source: { file: '/w/repo/src/Card.vue', line: 1, column: 1 },
      component: 'Card'
    })
  })

  it('reads inspector attributes', () => {
    const el = element({}, { 'data-v-inspector': 'src/App.vue:12:5' })
    expect(lookup(el)).toMatchObject({ source: { file: 'src/App.vue', line: 12, column: 5 } })
  })

  it('reads React 18 _debugSource and the component name', () => {
    function Button(): null {
      return null
    }
    const fiber = {
      type: 'button',
      _debugSource: { fileName: '/w/repo/src/Button.tsx', lineNumber: 7, columnNumber: 3 },
      return: { type: Button, return: null }
    }
    expect(lookup(element({ __reactFiber$abc: fiber }))).toEqual({
      source: { file: '/w/repo/src/Button.tsx', line: 7, column: 3 },
      component: 'Button'
    })
  })

  it('reads the first app frame of a React 19 _debugStack', () => {
    const stack = [
      'Error: react-stack-top-frame',
      '    at exports.jsxDEV (http://localhost:5173/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=1:250:30)',
      '    at App (http://localhost:5173/src/App.tsx?t=17:23:5)'
    ].join('\n')
    const fiber = { type: 'div', _debugStack: { stack }, return: null }
    expect(lookup(element({ __reactFiber$x: fiber }))).toMatchObject({
      source: { file: 'http://localhost:5173/src/App.tsx?t=17', line: 23, column: 5 }
    })
  })

  it('finds nothing on a plain element', () => {
    expect(lookup(element())).toEqual({ source: null, component: null })
  })
})

describe('forcaGrabSourceFile', () => {
  it('gives the grab payload a path:line:col source', () => {
    const el = element({ __svelte_meta: { loc: { file: 'src/W.svelte', line: 2, column: 0 } } })
    const result: unknown = runInNewContext(
      `${GRAB_ELEMENT_SOURCE_SCRIPT}; forcaGrabSourceFile(el)`,
      {
        el,
        BUDGET: { sourceFileMaxLength: 500 },
        clampStr: (text: string, max: number) => text.slice(0, max),
        containsSecret: () => false
      }
    )
    expect(result).toBe('src/W.svelte:2:1')
  })
})
