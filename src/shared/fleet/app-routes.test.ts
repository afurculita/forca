import { describe, expect, it } from 'vitest'
import {
  appRouteSources,
  fillRoute,
  routeForFile,
  routeTemplate,
  sortRoutes,
  type AppRouteSource
} from './app-routes'

const pkg = (deps: Record<string, string>): string => JSON.stringify({ dependencies: deps })

function template(source: AppRouteSource, file: string): string | null {
  const segments = routeForFile(source, file)
  return segments ? routeTemplate(segments) : null
}

describe('appRouteSources', () => {
  it('picks the folders of the framework the app depends on', () => {
    expect(appRouteSources(pkg({ next: '15' })).framework).toBe('next')
    expect(appRouteSources(pkg({ '@sveltejs/kit': '2' })).sources[0]?.dir).toBe('src/routes')
    expect(appRouteSources(pkg({ nuxt: '3' })).framework).toBe('nuxt')
    expect(appRouteSources(pkg({ astro: '4' })).sources[0]?.dir).toBe('src/pages')
    expect(appRouteSources(pkg({ '@react-router/dev': '7' })).framework).toBe('remix')
    expect(appRouteSources(pkg({ express: '4' })).framework).toBeNull()
    expect(appRouteSources('not json').sources).toEqual([])
    expect(appRouteSources(null).framework).toBeNull()
  })
})

describe('routeForFile', () => {
  const next = appRouteSources(pkg({ next: '15' })).sources
  const nextApp = next[0]!
  const nextPages = next[2]!

  it('reads Next app router folders', () => {
    expect(template(nextApp, 'page.tsx')).toBe('/')
    expect(template(nextApp, 'blog/[slug]/page.tsx')).toBe('/blog/[slug]')
    expect(template(nextApp, '(marketing)/about/page.mdx')).toBe('/about')
    expect(template(nextApp, 'docs/[[...rest]]/page.js')).toBe('/docs/[[...rest]]')
    expect(template(nextApp, 'blog/layout.tsx')).toBeNull()
    expect(template(nextApp, '_lib/page.tsx')).toBeNull()
    expect(template(nextApp, '@modal/(.)photo/page.tsx')).toBeNull()
  })

  it('reads pages folders without special files or API routes', () => {
    expect(template(nextPages, 'index.tsx')).toBe('/')
    expect(template(nextPages, 'posts/[id].tsx')).toBe('/posts/[id]')
    expect(template(nextPages, 'docs/[...slug].js')).toBe('/docs/[...slug]')
    expect(template(nextPages, '_app.tsx')).toBeNull()
    expect(template(nextPages, 'api/hello.ts')).toBeNull()
    expect(template(nextPages, 'styles.css')).toBeNull()
    const astro = appRouteSources(pkg({ astro: '4' })).sources[0]!
    expect(template(astro, 'blog/index.astro')).toBe('/blog')
    expect(template(astro, 'about.md')).toBe('/about')
    const nuxt = appRouteSources(pkg({ nuxt: '3' })).sources[0]!
    expect(template(nuxt, 'users/[id].vue')).toBe('/users/[id]')
  })

  it('reads SvelteKit routes', () => {
    const kit = appRouteSources(pkg({ '@sveltejs/kit': '2' })).sources[0]!
    expect(template(kit, '+page.svelte')).toBe('/')
    expect(template(kit, '(app)/items/[id=integer]/+page.svelte')).toBe('/items/[id]')
    expect(template(kit, '[[lang]]/about/+page.svelte')).toBe('/[[lang]]/about')
    expect(template(kit, 'items/+layout.svelte')).toBeNull()
  })

  it('reads Remix and React Router file routes', () => {
    const remix = appRouteSources(pkg({ '@remix-run/react': '2' })).sources[0]!
    expect(template(remix, '_index.tsx')).toBe('/')
    expect(template(remix, 'posts.$id.tsx')).toBe('/posts/[id]')
    expect(template(remix, 'posts._index.tsx')).toBe('/posts')
    expect(template(remix, '_auth.login.tsx')).toBe('/login')
    expect(template(remix, 'posts_.$id.edit/route.tsx')).toBe('/posts/[id]/edit')
    expect(template(remix, 'files.$.tsx')).toBe('/files/[...splat]')
    expect(template(remix, '($lang).about.tsx')).toBe('/[[lang]]/about')
    expect(template(remix, 'sitemap[.]xml.tsx')).toBe('/sitemap.xml')
    expect(template(remix, 'posts.$id/styles.css')).toBeNull()
  })
})

describe('fillRoute and sortRoutes', () => {
  const remix = appRouteSources(pkg({ '@remix-run/react': '2' })).sources[0]!

  it('fills values, encoding each part', () => {
    const post = routeForFile(remix, 'posts.$id.tsx')!
    expect(fillRoute(post, { id: 'a b' })).toBe('/posts/a%20b')
    expect(fillRoute(post, { id: ' ' })).toBeNull()
    const files = routeForFile(remix, 'files.$.tsx')!
    expect(fillRoute(files, { splat: 'x/y z' })).toBe('/files/x/y%20z')
    const lang = routeForFile(remix, '($lang).about.tsx')!
    expect(fillRoute(lang, {})).toBe('/about')
  })

  it('puts plain pages first and keeps one entry per path', () => {
    const route = (file: string) => ({ segments: routeForFile(remix, file)!, file })
    const sorted = sortRoutes([
      route('posts.$id.tsx'),
      route('posts.tsx'),
      route('posts._index.tsx'),
      route('_index.tsx')
    ])
    expect(sorted.map((entry) => routeTemplate(entry.segments))).toEqual([
      '/',
      '/posts',
      '/posts/[id]'
    ])
  })
})
