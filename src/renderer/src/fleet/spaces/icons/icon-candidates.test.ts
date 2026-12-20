import { describe, expect, it } from 'vitest'
import type { RepoIcon } from '../../../../../shared/repository/appearance/repo-icon'
import { MAX_REPO_ICON_DATA_URL_LENGTH } from '../../../../../shared/repository/appearance/repo-icon'
import {
  demoteSharedAvatars,
  findProjectIcons,
  projectsToScan,
  type IconFinderDeps,
  type IconSuggestion
} from './icon-candidates'
import { rankIconFiles } from './icon-file-ranking'
import { projectWebsite, readPackageJson, readTomlManifest, readmeWebsite } from './icon-homepage'
import { ICON_AS_IS_MAX_BYTES, fileRepoIcon, iconAsIs } from './icon-image'

// A real 1x1 PNG.
const PNG_1PX =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

describe('rankIconFiles', () => {
  it('puts a plain logo first, then app icons, and wordmarks or dark variants last', () => {
    expect(
      rankIconFiles([
        'README.md',
        'public/favicon.ico',
        'docs/logo-dark.png',
        'public/logo.svg',
        'resources/build/icon.png',
        'build/icon.icns',
        'assets/logo-wordmark.png',
        'public/apple-touch-icon.png',
        'src/app.tsx'
      ])
    ).toEqual([
      'public/logo.svg',
      'resources/build/icon.png',
      'public/apple-touch-icon.png',
      'public/favicon.ico',
      'assets/logo-wordmark.png',
      'docs/logo-dark.png'
    ])
  })

  it('prefers the bigger of two sized icons and the shallower of two equal ones', () => {
    expect(rankIconFiles(['public/icon-32.png', 'public/icon-512.png'])[0]).toBe(
      'public/icon-512.png'
    )
    expect(rankIconFiles(['static/images/logo.png', 'static/logo.png'])[0]).toBe('static/logo.png')
  })

  it('ranks an Xcode app icon by its folder, not its name, with dark and tinted variants last', () => {
    const set = 'ios/App/Images.xcassets/AppIcon.appiconset'
    expect(
      rankIconFiles([
        `${set}/ios-dark.png`,
        `${set}/ios-tinted.png`,
        `${set}/ios-light.png`,
        `${set}/Contents.json`,
        'web/public/favicon.svg'
      ])
    ).toEqual([
      `${set}/ios-light.png`,
      'web/public/favicon.svg',
      `${set}/ios-dark.png`,
      `${set}/ios-tinted.png`
    ])
    expect(rankIconFiles(['android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'])).toHaveLength(
      1
    )
  })
})

describe('homepage parsing', () => {
  it('reads package.json homepage and description, but not a code host homepage', () => {
    expect(
      readPackageJson('﻿{"homepage":"https://healthos.app/","description":" Health "}')
    ).toEqual({ homepage: 'https://healthos.app/', description: 'Health' })
    expect(readPackageJson('{"homepage":"https://github.com/a/b#readme"}').homepage).toBeNull()
    expect(readPackageJson('not json')).toEqual({ homepage: null, description: '' })
  })

  it('reads Cargo.toml and pyproject homepages from their own sections', () => {
    expect(
      readTomlManifest(
        '[package]\nname = "x"\ndescription = "A crate"\nhomepage = "https://crate.dev"\n[dependencies]\nhomepage = "https://wrong.dev"'
      )
    ).toEqual({ homepage: 'https://crate.dev/', description: 'A crate' })
    expect(
      readTomlManifest(
        '[project]\ndescription = \'Py\'\n[project.urls]\nRepository = "https://github.com/a/b"\nHomepage = "https://py.example.org"'
      ).homepage
    ).toBe('https://py.example.org/')
  })

  it('takes the first README link that is the project site, skipping badges and code hosts', () => {
    const readme =
      '[![npm](https://img.shields.io/npm/v/x.svg)](https://www.npmjs.com/package/x)\nSee https://github.com/a/b and **https://pidpad.fm/**.\nLater https://other.dev'
    expect(readmeWebsite(readme)).toBe('https://pidpad.fm/')
    expect(readmeWebsite('Run on http://localhost:3000 or https://192.168.1.2')).toBeNull()
    expect(projectWebsite('ftp://files.example.net')).toBeNull()
  })
})

describe('icon size limit', () => {
  it('keeps a small PNG as is and refuses big or non-raster files without redrawing', () => {
    expect(iconAsIs('image/png', PNG_1PX, 'logo.png')).toEqual({
      type: 'image',
      src: `data:image/png;base64,${PNG_1PX}`,
      source: 'file',
      label: 'logo.png'
    })
    const big = 'A'.repeat(Math.ceil((ICON_AS_IS_MAX_BYTES + 3) / 3) * 4)
    expect(iconAsIs('image/png', big, 'logo.png')).toBeNull()
    expect(iconAsIs('image/jpeg', PNG_1PX, 'logo.jpg')).toBeNull()
  })

  it('never returns an icon the app would refuse to save', () => {
    expect(
      fileRepoIcon(`data:image/png;base64,${'A'.repeat(MAX_REPO_ICON_DATA_URL_LENGTH)}`, 'x')
    ).toBeNull()
    expect(fileRepoIcon('data:image/svg+xml;base64,PHN2Zy8+', 'logo.svg')).toBeNull()
  })
})

function fakeProject(
  files: Record<string, string>,
  overrides: Partial<IconFinderDeps> = {}
): IconFinderDeps {
  const paths = Object.keys(files)
  return {
    listDir: async (dir) => {
      const prefix = dir ? `${dir}/` : ''
      const names = new Map<string, boolean>()
      for (const path of paths.filter((p) => p.startsWith(prefix))) {
        const rest = path.slice(prefix.length)
        const slash = rest.indexOf('/')
        names.set(slash === -1 ? rest : rest.slice(0, slash), slash !== -1)
      }
      if (names.size === 0) {
        throw new Error('ENOENT')
      }
      return [...names].map(([name, isDirectory]) => ({ name, isDirectory }))
    },
    readText: async (path) => files[path] ?? null,
    readImage: async (path) =>
      files[path] === 'image'
        ? { type: 'image', src: `data:image/png;base64,${PNG_1PX}`, source: 'file', label: path }
        : null,
    githubAvatar: async () => ({
      type: 'image',
      src: 'https://github.com/owner.png?size=64',
      source: 'github',
      label: 'owner/repo'
    }),
    askAi: async () => ({
      icon: { name: 'Globe', why: 'web app' },
      emoji: { emoji: '🎙️', why: 'podcasts' }
    }),
    ...overrides
  }
}

describe('findProjectIcons', () => {
  it('stops at a logo file: no favicon or avatar, and the model pick still comes after it', async () => {
    let askedGitHub = false
    const found = await findProjectIcons(
      fakeProject(
        {
          'public/logo.svg': 'image',
          'package.json': '{"homepage":"https://site.dev"}',
          'README.md': '# x'
        },
        {
          githubAvatar: async () => {
            askedGitHub = true
            return null
          }
        }
      )
    )
    expect(found.suggestions.map((s) => [s.kind, s.detail])).toEqual([
      ['logo', 'public/logo.svg'],
      ['ai-icon', 'web app'],
      ['ai-emoji', 'podcasts']
    ])
    expect(askedGitHub).toBe(false)
  })

  it('looks inside sub-projects and app icon sets, offering one logo per folder', async () => {
    const appIcons = 'native/ios/App/Images.xcassets/AppIcon.appiconset'
    const found = await findProjectIcons(
      fakeProject({
        'README.md': '# x',
        'web/package.json': '{}',
        'web/public/assets/logo.svg': 'image',
        'web/public/icon-512.png': 'image',
        'web/public/favicon.svg': 'image',
        'native/ios/Pods/Images.xcassets/AppIcon.appiconset/icon.png': 'image',
        'native/ios/App.xcodeproj/project.pbxproj': '',
        [`${appIcons}/ios-light.png`]: 'image',
        [`${appIcons}/ios-dark.png`]: 'image',
        'docs/logos/logo.svg': 'image',
        'node_modules/x/logo.svg': 'image'
      })
    )
    expect(found.suggestions.map((s) => [s.kind, s.detail])).toEqual([
      ['logo', 'web/public/assets/logo.svg'],
      ['logo', `${appIcons}/ios-light.png`],
      ['logo', 'web/public/icon-512.png'],
      ['ai-icon', 'web app']
    ])
  })

  it('falls back to the README website, then the avatar; a failed model call is reported, not thrown', async () => {
    const withSite = await findProjectIcons(
      fakeProject({ 'README.md': 'Live at https://pidpad.fm' }, { askAi: async () => null })
    )
    expect(withSite.suggestions.map((s) => [s.kind, s.detail])).toEqual([['favicon', 'pidpad.fm']])

    const onlyAvatar = await findProjectIcons(
      fakeProject(
        { 'README.md': '# nothing' },
        {
          askAi: async () => {
            throw new Error('Claude is not signed in')
          }
        }
      )
    )
    expect(onlyAvatar.suggestions.map((s) => s.kind)).toEqual(['github'])
    expect(onlyAvatar.aiError).toBe('Claude is not signed in')
  })

  it('gives the model the description and a trimmed README, and never more than four choices', async () => {
    let asked: { description: string; readme: string } | null = null
    const found = await findProjectIcons(
      fakeProject(
        {
          'package.json': '{"description":"Bedtime stories"}',
          'README.md': '![b](https://x/b.svg)\nStories for kids'
        },
        {
          askAi: async (about) => {
            asked = about
            return { icon: { name: 'Globe', why: '' }, emoji: { emoji: '🌙', why: '' } }
          }
        }
      )
    )
    expect(asked).toEqual({ description: 'Bedtime stories', readme: 'Stories for kids' })
    expect(found.suggestions.length).toBeLessThanOrEqual(4)
  })

  it('still asks the model when the project folder cannot be read', async () => {
    const found = await findProjectIcons(fakeProject({}, { githubAvatar: async () => null }))
    expect(found.suggestions.map((s) => s.kind)).toEqual(['ai-icon', 'ai-emoji'])
  })
})

describe('projectsToScan and shared avatars', () => {
  it('skips projects that already have an icon unless asked to include them', () => {
    const icon: RepoIcon = { type: 'emoji', emoji: '🐋' }
    const repos = [
      { id: 'a', repoIcon: icon },
      { id: 'b', repoIcon: null },
      { id: 'c', repoIcon: undefined }
    ]
    expect(projectsToScan(repos, false).map((repo) => repo.id)).toEqual(['b', 'c'])
    expect(projectsToScan(repos, true).map((repo) => repo.id)).toEqual(['a', 'b', 'c'])
  })

  it('moves an avatar shared by three projects behind the model pick', () => {
    const avatar: IconSuggestion = {
      kind: 'github',
      icon: { type: 'image', src: 'https://github.com/me.png?size=64', source: 'github' },
      detail: 'me/x'
    }
    const emoji: IconSuggestion = {
      kind: 'ai-emoji',
      icon: { type: 'emoji', emoji: '🌙' },
      detail: ''
    }
    const three = new Map([
      ['a', [avatar, emoji]],
      ['b', [avatar]],
      ['c', [avatar]]
    ])
    expect(
      demoteSharedAvatars(three)
        .get('a')
        ?.map((s) => s.kind)
    ).toEqual(['ai-emoji', 'github'])
    const two = new Map([...three].slice(0, 2))
    expect(
      demoteSharedAvatars(two)
        .get('a')
        ?.map((s) => s.kind)
    ).toEqual(['github', 'ai-emoji'])
  })
})
